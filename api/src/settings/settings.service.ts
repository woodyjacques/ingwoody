import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Setting } from './entities/setting.entity';

/** Valores por defecto. Todo lo que está aquí puede cambiarse desde el panel admin. */
export const SETTING_DEFAULTS: Record<string, { label: string; value: string; multiline?: boolean; number?: boolean }> = {
  'exam.cooldownDays': { label: 'Días de espera para repetir el examen (valor general; cada junior puede tener uno propio)', value: String(Number(process.env.EXAM_COOLDOWN_DAYS) || 30), number: true },
  'exam.retakePriceUsd': { label: 'Precio en US$ para repetir el examen sin esperar (0 = no se ofrece)', value: '5', number: true },
  'site.announcement': { label: 'Aviso en la portada (vacío = ninguno)', value: '' },
  'email.signature': { label: 'Firma de los correos', value: 'Ing. Woody · Talento' },
  'email.verification.subject': { label: 'Asunto · verificación de correo', value: 'Confirma tu correo en Talento' },
  'email.verification.intro': { label: 'Texto · verificación de correo', value: 'Gracias por unirte a Talento. Confirma tu correo para activar tu cuenta.', multiline: true },
  'email.welcome.subject': { label: 'Asunto · bienvenida', value: '¡Bienvenido a Talento!' },
  'email.welcome.junior': { label: 'Texto · bienvenida junior', value: 'Tu cuenta está activa. Completa tu perfil, sube tu CV y presenta el examen técnico para que las empresas te encuentren.', multiline: true },
  'email.welcome.company': { label: 'Texto · bienvenida empresa', value: 'Tu cuenta está activa. Ya puedes buscar desarrolladores junior evaluados y contactarlos con créditos.', multiline: true },
  'email.contact.subject': { label: 'Asunto · una empresa te contactó', value: '{company} quiere hablar contigo' },
  'email.contact.intro': { label: 'Texto · una empresa te contactó', value: 'Una empresa vio tu perfil en Talento y quiere contactarte. Este es su mensaje:', multiline: true },
  'email.reminder.subject': { label: 'Asunto · recordatorio al junior', value: 'Recordatorio: {company} espera tu respuesta' },
  'email.accepted.subject': { label: 'Asunto · contacto aceptado', value: '¡{name} aceptó tu contacto!' },
  'email.rejected.subject': { label: 'Asunto · contacto rechazado', value: '{name} no está disponible por ahora' },
  'email.noresponse.subject': { label: 'Asunto · sin respuesta (crédito devuelto)', value: 'Sin respuesta de {name}: te devolvimos el crédito' },
  'email.zerocredits.subject': { label: 'Asunto · 0 créditos', value: 'Te quedaste sin créditos: 3 candidatos nuevos para ti' },
  'email.order.paid.subject': { label: 'Asunto · créditos activados', value: 'Créditos activados: {credits} contactos disponibles' },
  'email.exam.subject': { label: 'Asunto · resultado del examen', value: 'Tu resultado en Talento: {score}/100' },
  'email.review.approved.subject': { label: 'Asunto · perfil aprobado', value: 'Tu perfil en Talento fue aprobado' },
  'email.review.rejected.subject': { label: 'Asunto · perfil con ajustes pendientes', value: 'Tu perfil en Talento necesita ajustes' },
  'credits.welcomePackage': { label: 'Créditos de bienvenida: número del paquete que se regala al verificar el correo (1-3; 0 = no regalar)', value: '3', number: true },
  'jobs.responseDays': { label: 'Vacantes · días que tiene la empresa para responder una postulación antes de devolver el crédito', value: '7', number: true },
  'email.application.expired.subject': { label: 'Asunto · postulación sin respuesta', value: '{company} no respondió a tu postulación: te devolvimos el crédito' },
  'email.job.approved.subject': { label: 'Asunto · vacante aprobada', value: 'Tu vacante «{title}» ya está publicada' },
  'email.job.rejected.subject': { label: 'Asunto · vacante con ajustes pendientes', value: 'Tu vacante «{title}» necesita ajustes' },
  'email.application.subject': { label: 'Asunto · nueva postulación (a la empresa)', value: '{name} se postuló a «{title}»' },
  'email.application.accepted.subject': { label: 'Asunto · postulación aceptada (al junior)', value: '¡{company} aceptó tu postulación!' },
  'email.application.rejected.subject': { label: 'Asunto · postulación no seleccionada (al junior)', value: '{company} cerró tu postulación' },
  'contact.autoreply': { label: 'Texto que ve la empresa al enviar un contacto', value: 'Enviamos tu mensaje. Si el junior no responde en 48 horas, te devolvemos el crédito automáticamente.', multiline: true },
};

@Injectable()
export class SettingsService {
  private cache = new Map<string, { value: string; at: number }>();
  private readonly ttl = 60_000;

  constructor(@InjectRepository(Setting) private readonly repo: Repository<Setting>) {}

  async get(key: string): Promise<string> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < this.ttl) return hit.value;
    const row = await this.repo.findOne({ where: { key } });
    const value = row?.value ?? SETTING_DEFAULTS[key]?.value ?? '';
    this.cache.set(key, { value, at: Date.now() });
    return value;
  }

  /** Reemplaza {variables} en un texto de configuración. */
  async render(key: string, vars: Record<string, string | number> = {}): Promise<string> {
    const tpl = await this.get(key);
    return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
  }

  /** Valor numérico de una configuración, con respaldo si está vacío o no es un número. */
  async getNumber(key: string, fallback: number): Promise<number> {
    const n = Number(await this.get(key));
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  async set(key: string, value: string): Promise<void> {
    await this.repo.save({ key, value });
    this.cache.delete(key);
  }

  async all(): Promise<Array<{ key: string; label: string; value: string; defaultValue: string; multiline: boolean; number: boolean }>> {
    const rows = await this.repo.find();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return Object.entries(SETTING_DEFAULTS).map(([key, def]) => ({
      key,
      label: def.label,
      value: map.get(key) ?? def.value,
      defaultValue: def.value,
      multiline: Boolean(def.multiline),
      number: Boolean(def.number),
    }));
  }
}
