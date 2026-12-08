import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { escapeHtml } from '../common/utils/text';
import { layout, Button } from './templates';
import { SettingsService } from '../settings/settings.service';
import { URL_FRONTEND } from '../url';
import { User, UserRole } from '../users/entities/user.entity';
import { LEVEL_LABEL, JuniorLevel } from '../juniors/entities/junior-profile.entity';

export interface CandidateCard {
  fullName: string;
  slug: string;
  country: string;
  stack: string[];
  score: number | null;
  level: JuniorLevel | null;
}

type MailProvider = 'gmail' | 'resend';

/** Estado de un proveedor: cuántos correos lleva hoy/este mes y hasta cuándo está agotado. */
interface ProviderState {
  from: string;
  dailyLimit: number;
  monthlyLimit: number;
  day: string; sentToday: number;
  month: string; sentMonth: number;
  blockedUntil: number; // epoch ms; 0 = disponible
}

const DAY_MS = 24 * 60 * 60_000;
const num = (v: string | undefined, fallback: number) => {
  const n = Number((v ?? '').trim());
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
const utcDay = () => new Date().toISOString().slice(0, 10);
const utcMonth = () => utcDay().slice(0, 7);
const nextUtcDay = () => { const d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1); };
const nextUtcMonth = () => { const d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };

/**
 * Correos transaccionales. Dos proveedores gratuitos con límites, y se usan los dos:
 *  - Resend (RESEND_API_KEY, dominio verificado): 100/día y 3.000/mes en el plan gratis.
 *  - Gmail por SMTP (GMAIL_USER + GMAIL_PASS, contraseña de aplicación): ~500/día.
 * Se envía por el principal (MAIL_PROVIDER; si no se indica, Resend cuando existe) y, si está agotado
 * o falla, por el otro. Los contadores viven en memoria y se reinician a medianoche UTC; si el proceso
 * se reinicia y el proveedor ya no acepta más, su error lo marca como agotado y se pasa al otro.
 * Límites ajustables: RESEND_DAILY_LIMIT, RESEND_MONTHLY_LIMIT, GMAIL_DAILY_LIMIT, GMAIL_MONTHLY_LIMIT (0 = sin tope).
 * Sin ningún proveedor, los correos se registran en el log (con el enlace) para probar el flujo en local.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend | null;
  private readonly smtp: Transporter | null;
  /** Orden de intento: principal primero. */
  private readonly order: MailProvider[];
  private readonly state = new Map<MailProvider, ProviderState>();
  private readonly adminCopy: string | null;

  constructor(private readonly settings: SettingsService) {
    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    const gmailUser = (process.env.GMAIL_USER || '').trim();
    const gmailPass = (process.env.GMAIL_PASS || '').replace(/\s+/g, ''); // Google muestra la clave con espacios
    const wanted = (process.env.MAIL_PROVIDER || '').trim().toLowerCase();
    const name = process.env.RESEND_FROM_NAME || 'Talento · Ing. Woody';

    this.resend = resendKey ? new Resend(resendKey) : null;
    this.smtp = gmailUser && gmailPass
      ? nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: gmailUser, pass: gmailPass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 })
      : null;

    const fresh = (from: string, daily: number, monthly: number): ProviderState =>
      ({ from, dailyLimit: daily, monthlyLimit: monthly, day: utcDay(), sentToday: 0, month: utcMonth(), sentMonth: 0, blockedUntil: 0 });
    if (this.resend) this.state.set('resend', fresh(`${name} <${process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'}>`, num(process.env.RESEND_DAILY_LIMIT, 100), num(process.env.RESEND_MONTHLY_LIMIT, 3000)));
    // Gmail solo permite enviar desde la propia cuenta: el remitente es GMAIL_USER.
    if (this.smtp) this.state.set('gmail', fresh(`${name} <${gmailUser}>`, num(process.env.GMAIL_DAILY_LIMIT, 500), num(process.env.GMAIL_MONTHLY_LIMIT, 0)));

    const available = (['resend', 'gmail'] as MailProvider[]).filter((p) => this.state.has(p));
    const primary = (wanted === 'gmail' || wanted === 'resend') && this.state.has(wanted) ? wanted : available[0];
    this.order = primary ? [primary, ...available.filter((p) => p !== primary)] : [];
    if (wanted && wanted !== primary) this.logger.warn(`MAIL_PROVIDER=${wanted} pero faltan sus credenciales; se usa "${primary ?? 'ninguno'}"`);
    this.adminCopy = (process.env.ADMIN_NOTIFY_EMAIL || '').trim() || null;

    if (!this.order.length) this.logger.warn('Sin GMAIL_USER/GMAIL_PASS ni RESEND_API_KEY: los correos solo se escriben en el log');
    else this.logger.log(`Correo por ${this.order.join(' → ')} (${this.order.map((p) => this.state.get(p)!.from).join(' / ')})`);
  }

  isConfigured(): boolean {
    return this.order.length > 0;
  }

  /** Proveedor principal (para el panel de admin). */
  get provider(): MailProvider | 'none' {
    return this.order[0] ?? 'none';
  }

  /** Contadores y disponibilidad de cada proveedor (para el panel de admin). */
  usage(): Array<{ provider: MailProvider; from: string; sentToday: number; dailyLimit: number; sentMonth: number; monthlyLimit: number; available: boolean }> {
    return this.order.map((p) => {
      const st = this.rolled(p);
      return { provider: p, from: st.from, sentToday: st.sentToday, dailyLimit: st.dailyLimit, sentMonth: st.sentMonth, monthlyLimit: st.monthlyLimit, available: this.canSend(st) };
    });
  }

  /** Estado del proveedor con los contadores del día/mes vigentes. */
  private rolled(p: MailProvider): ProviderState {
    const st = this.state.get(p)!;
    const day = utcDay();
    if (st.day !== day) { st.day = day; st.sentToday = 0; }
    const month = day.slice(0, 7);
    if (st.month !== month) { st.month = month; st.sentMonth = 0; }
    if (st.blockedUntil && st.blockedUntil <= Date.now()) st.blockedUntil = 0;
    return st;
  }

  private canSend(st: ProviderState): boolean {
    if (st.blockedUntil > Date.now()) return false;
    if (st.dailyLimit && st.sentToday >= st.dailyLimit) return false;
    if (st.monthlyLimit && st.sentMonth >= st.monthlyLimit) return false;
    return true;
  }

  /** Si el error del proveedor dice que se acabó la cuota, lo marca agotado hasta que se renueve. */
  private noteFailure(p: MailProvider, st: ProviderState, message: string) {
    const m = message.toLowerCase();
    if (/monthly.?quota|monthly limit/.test(m)) st.blockedUntil = nextUtcMonth();
    else if (/daily.?quota|daily (user )?sending limit|sending limit exceeded|quota exceeded|5\.4\.5/.test(m)) st.blockedUntil = nextUtcDay();
    else if (/rate.?limit|too many requests|429|4\.7\.0|temporarily/.test(m)) st.blockedUntil = Date.now() + 5 * 60_000;
    else if (/invalid.*api.?key|unauthorized|authentication|invalid login|535/.test(m)) st.blockedUntil = Date.now() + DAY_MS; // credenciales mal: no insistir
    const until = st.blockedUntil ? ` · ${p} en pausa hasta ${new Date(st.blockedUntil).toISOString()}` : '';
    this.logger.error(`${p} no pudo enviar: ${message}${until}`);
  }

  private async deliver(p: MailProvider, from: string, to: string, bcc: string[] | undefined, subject: string, html: string): Promise<void> {
    if (p === 'gmail') {
      await this.smtp!.sendMail({ from, to, bcc, subject, html });
      return;
    }
    const { error } = await this.resend!.emails.send({ from, to, bcc, subject, html });
    if (error) throw new Error(`${error.name}: ${error.message}`);
  }

  /** Envío centralizado. Nunca lanza: devuelve ok/false y lo deja en el log. */
  async send(to: string, subject: string, html: string, opts: { copyAdmin?: boolean } = {}): Promise<boolean> {
    const links = Array.from(html.matchAll(/href="([^"]+)"/g)).map((m) => m[1]).filter((u) => u.includes('token=') || u.includes('/contactos/'));
    if (!this.order.length) {
      this.logger.log(`[correo simulado] para: ${to} · asunto: ${subject}${links.length ? `\n  enlaces: ${links.join('\n  ')}` : ''}`);
      return true;
    }
    const bcc = opts.copyAdmin && this.adminCopy ? [this.adminCopy] : undefined;
    let skipped = 0;
    for (const p of this.order) {
      const st = this.rolled(p);
      if (!this.canSend(st)) { skipped++; continue; }
      try {
        await this.deliver(p, st.from, to, bcc, subject, html);
        st.sentToday++; st.sentMonth++;
        if (p !== this.order[0]) this.logger.warn(`Correo a ${to} enviado por ${p} (respaldo)`);
        return true;
      } catch (e: any) {
        this.noteFailure(p, st, e?.message || String(e));
      }
    }
    this.logger.error(`No se pudo enviar el correo a ${to} (${subject}): ${skipped === this.order.length ? 'todos los proveedores agotados' : 'todos los proveedores fallaron'}${links.length ? `\n  enlaces: ${links.join('\n  ')}` : ''}`);
    return false;
  }

  private async base(title: string, paragraphs: string[], extra: Partial<Parameters<typeof layout>[0]> = {}): Promise<string> {
    return layout({
      title,
      paragraphs,
      frontendUrl: URL_FRONTEND,
      signature: await this.settings.get('email.signature'),
      ...extra,
    });
  }

  // ───────────── Cuenta ─────────────

  async sendVerification(to: string, name: string, token: string) {
    const url = `${URL_FRONTEND}/verificar?token=${token}`;
    const subject = await this.settings.get('email.verification.subject');
    const html = await this.base(subject, [await this.settings.get('email.verification.intro'), 'El enlace es válido por 48 horas.'], {
      greeting: `Hola, ${name}:`,
      buttons: [{ label: 'Confirmar mi correo', url }],
      footerNote: `Si el botón no funciona, copia este enlace en tu navegador: ${url}`,
    });
    return this.send(to, subject, html);
  }

  async sendWelcome(user: User, welcomeCredits = 0) {
    const subject = await this.settings.get('email.welcome.subject');
    const isJunior = user.role === UserRole.JUNIOR;
    const text = await this.settings.get(isJunior ? 'email.welcome.junior' : 'email.welcome.company');
    const lines = [text];
    if (welcomeCredits > 0) lines.push(`Te regalamos ${welcomeCredits} crédito${welcomeCredits === 1 ? '' : 's'} de bienvenida para ${isJunior ? 'postularte a vacantes' : 'contactar candidatos'}. No vencen.`);
    const html = await this.base(subject, lines, {
      buttons: [{ label: isJunior ? 'Completar mi perfil' : 'Buscar talento', url: `${URL_FRONTEND}/${isJunior ? 'junior' : 'empresa'}` }],
    });
    return this.send(user.email, subject, html);
  }

  async sendPasswordReset(to: string, name: string, token: string) {
    const url = `${URL_FRONTEND}/restablecer?token=${token}`;
    const subject = 'Cambia tu contraseña de Talento';
    const html = await this.base(subject, ['Recibimos una solicitud para cambiar tu contraseña. El enlace vence en 2 horas.', 'Si no fuiste tú, ignora este correo: tu contraseña no cambia.'], {
      greeting: `Hola, ${name}:`,
      buttons: [{ label: 'Cambiar contraseña', url }],
      footerNote: `Enlace directo: ${url}`,
    });
    return this.send(to, subject, html);
  }

  // ───────────── Examen ─────────────

  async sendExamResult(to: string, name: string, score: number, level: JuniorLevel, feedback: string, slug: string) {
    const subject = await this.settings.render('email.exam.subject', { score });
    const html = await this.base(`Tu resultado: ${score}/100 · ${LEVEL_LABEL[level]}`, [
      'Ya calificamos tu examen técnico. Este es el resumen:',
      `<html><em>${feedback.replace(/</g, '&lt;')}</em>`,
      'Tu perfil público ya muestra tu puntaje y tu nivel. Puedes repetir el examen dentro de 30 días.',
    ], {
      greeting: `Hola, ${name}:`,
      buttons: [
        { label: 'Ver mi perfil público', url: `${URL_FRONTEND}/u/${slug}` },
        { label: 'Ver detalle por pregunta', url: `${URL_FRONTEND}/junior/examen`, variant: 'ghost' },
      ],
    });
    return this.send(to, subject, html);
  }

  // ───────────── Revisión de perfil ─────────────

  /** Resultado de la revisión (IA o admin) para un junior o una empresa. */
  async sendReviewResult(to: string, name: string, kind: 'junior' | 'company', approved: boolean, reason: string, issues: string[]) {
    const subject = await this.settings.get(approved ? 'email.review.approved.subject' : 'email.review.rejected.subject');
    const panel = `${URL_FRONTEND}/${kind === 'junior' ? 'junior' : 'empresa'}`;
    const paragraphs = approved
      ? [kind === 'junior' ? 'Revisamos tu perfil y ya está publicado: las empresas pueden encontrarte y contactarte.' : 'Revisamos los datos de tu empresa y ya está aprobada: puedes buscar candidatos y contactarlos.', ...(reason ? [reason] : [])]
      : ['Revisamos tu perfil y todavía no podemos publicarlo.', ...(reason ? [reason] : []), ...(issues.length ? [`<html><strong>Qué cambiar:</strong><ul style="margin:8px 0 0;padding-left:20px">${issues.map((i) => `<li>${i.replace(/</g, '&lt;')}</li>`).join('')}</ul>`] : []), 'Corrige esos puntos y guarda: lo revisamos de nuevo en unos minutos.'];
    const html = await this.base(approved ? 'Perfil aprobado' : 'Tu perfil necesita ajustes', paragraphs, {
      greeting: `Hola, ${name}:`,
      buttons: [{ label: approved ? 'Ir a mi panel' : 'Corregir mi perfil', url: approved ? panel : `${panel}/perfil` }],
    });
    return this.send(to, subject, html);
  }

  /** Resultado de la revisión de una vacante (va a la persona de contacto de la empresa). */
  async sendJobReviewResult(to: string, name: string, title: string, approved: boolean, reason: string, issues: string[]) {
    const subject = await this.settings.render(approved ? 'email.job.approved.subject' : 'email.job.rejected.subject', { title });
    const paragraphs = approved
      ? [`Revisamos la vacante «${title}» y ya está publicada: los juniors pueden verla y postularse.`, ...(reason ? [reason] : [])]
      : [`Revisamos la vacante «${title}» y todavía no podemos publicarla.`, ...(reason ? [reason] : []), ...(issues.length ? [`<html><strong>Qué cambiar:</strong><ul style="margin:8px 0 0;padding-left:20px">${issues.map((i) => `<li>${i.replace(/</g, '&lt;')}</li>`).join('')}</ul>`] : []), 'Edita la vacante y guarda: la revisamos de nuevo en unos minutos.'];
    const html = await this.base(approved ? 'Vacante publicada' : 'Tu vacante necesita ajustes', paragraphs, { greeting: `Hola, ${name}:`, buttons: [{ label: 'Ver mis vacantes', url: `${URL_FRONTEND}/empresa/vacantes` }] });
    return this.send(to, subject, html);
  }

  // ───────────── Postulaciones ─────────────

  async sendApplicationReceived(to: string, contactName: string, juniorName: string, jobTitle: string, message: string, jobId: number) {
    const subject = await this.settings.render('email.application.subject', { name: juniorName, title: jobTitle });
    const html = await this.base(subject, [`${juniorName} se postuló a tu vacante «${jobTitle}». Este es su mensaje:`, 'Si te interesa, acepta la postulación (cuesta 1 crédito) y recibirás su correo para coordinar una entrevista.'], {
      greeting: `Hola, ${contactName}:`,
      quote: message,
      buttons: [{ label: 'Ver postulaciones', url: `${URL_FRONTEND}/empresa/vacantes/${jobId}` }],
    });
    return this.send(to, subject, html);
  }

  async sendApplicationAccepted(to: string, juniorName: string, companyName: string, jobTitle: string, companyEmail: string) {
    const subject = await this.settings.render('email.application.accepted.subject', { company: companyName });
    const html = await this.base(subject, [`${companyName} aceptó tu postulación a «${jobTitle}» y recibió tu correo para escribirte.`, `<html>Si quieres adelantarte, su correo de contacto es <a href="mailto:${escapeHtml(companyEmail)}">${escapeHtml(companyEmail)}</a>.`], {
      greeting: `Hola, ${juniorName}:`,
      buttons: [{ label: 'Ver mis postulaciones', url: `${URL_FRONTEND}/junior/postulaciones` }],
    });
    return this.send(to, subject, html);
  }

  async sendApplicationExpired(to: string, juniorName: string, companyName: string, jobTitle: string, balance: number) {
    const subject = await this.settings.render('email.application.expired.subject', { company: companyName });
    const html = await this.base(subject, [
      `${companyName} no respondió a tu postulación a «${jobTitle}» en el plazo, así que la cerramos y te devolvimos el crédito. Ahora tienes ${balance} crédito${balance === 1 ? '' : 's'}.`,
    ], { greeting: `Hola, ${juniorName}:`, buttons: [{ label: 'Ver más vacantes', url: `${URL_FRONTEND}/vacantes` }] });
    return this.send(to, subject, html);
  }

  async sendApplicationRejected(to: string, juniorName: string, companyName: string, jobTitle: string) {
    const subject = await this.settings.render('email.application.rejected.subject', { company: companyName });
    const html = await this.base(subject, [`${companyName} cerró tu postulación a «${jobTitle}» por esta vez. Gracias por postularte: sigue atento a nuevas vacantes en Talento.`], {
      greeting: `Hola, ${juniorName}:`,
      buttons: [{ label: 'Ver vacantes', url: `${URL_FRONTEND}/vacantes` }],
    });
    return this.send(to, subject, html);
  }

  // ───────────── Contactos ─────────────

  async sendContactToJunior(to: string, juniorName: string, companyName: string, message: string, token: string) {
    const subject = await this.settings.render('email.contact.subject', { company: companyName });
    const base = `${URL_FRONTEND}/contactos/${token}`;
    const html = await this.base(`${companyName} quiere hablar contigo`, [
      await this.settings.get('email.contact.intro'),
      'Si te interesa, compartiremos tu correo con la empresa y el suyo contigo. Si no, nadie recibe tus datos. Tienes 48 horas para responder.',
    ], {
      greeting: `Hola, ${juniorName}:`,
      quote: message,
      buttons: [
        { label: 'Me interesa', url: `${base}?r=aceptar` },
        { label: 'No, gracias', url: `${base}?r=rechazar`, variant: 'ghost' },
      ],
    });
    return this.send(to, subject, html);
  }

  async sendContactReminder(to: string, juniorName: string, companyName: string, token: string, hoursLeft: number) {
    const subject = await this.settings.render('email.reminder.subject', { company: companyName });
    const base = `${URL_FRONTEND}/contactos/${token}`;
    const html = await this.base(subject, [
      `${companyName} te escribió por Talento y todavía no respondiste. Te quedan unas ${hoursLeft} horas antes de que el contacto se cierre.`,
    ], {
      greeting: `Hola, ${juniorName}:`,
      buttons: [
        { label: 'Me interesa', url: `${base}?r=aceptar` },
        { label: 'No, gracias', url: `${base}?r=rechazar`, variant: 'ghost' },
      ],
    });
    return this.send(to, subject, html);
  }

  async sendContactAccepted(companyEmail: string, companyContact: string, juniorEmail: string, juniorName: string, slug: string, message: string) {
    const subject = await this.settings.render('email.accepted.subject', { name: juniorName });
    const toCompany = await this.base(subject, [
      `${juniorName} aceptó tu contacto. Ya puedes escribirle directamente a este correo:`,
      `<html><strong style="font-size:18px">${juniorEmail}</strong>`,
      'Te recomendamos responder en las próximas horas mientras la conversación está fresca.',
    ], { greeting: `Hola, ${companyContact}:`, buttons: [{ label: 'Ver su perfil', url: `${URL_FRONTEND}/u/${slug}`, variant: 'ghost' }] });
    const toJunior = await this.base(`Compartimos tu correo con ${companyContact}`, [
      `Aceptaste el contacto. La empresa ya tiene tu correo y tú el suyo:`,
      `<html><strong style="font-size:18px">${companyEmail}</strong>`,
      'Este fue su mensaje original:',
    ], { greeting: `Hola, ${juniorName}:`, quote: message, buttons: [{ label: 'Escribir a la empresa', url: `mailto:${companyEmail}` }] });
    await Promise.all([this.send(companyEmail, subject, toCompany), this.send(juniorEmail, `Compartimos tu correo con ${companyContact}`, toJunior)]);
  }

  async sendContactRejected(companyEmail: string, companyContact: string, juniorName: string) {
    const subject = await this.settings.render('email.rejected.subject', { name: juniorName });
    const html = await this.base(subject, [
      `${juniorName} indicó que no está disponible por ahora. El crédito usado no se devuelve en este caso, porque la persona sí respondió.`,
      'Puedes buscar otros candidatos con el mismo perfil.',
    ], { greeting: `Hola, ${companyContact}:`, buttons: [{ label: 'Buscar más talento', url: `${URL_FRONTEND}/empresa/buscar` }] });
    return this.send(companyEmail, subject, html);
  }

  async sendContactNoResponse(companyEmail: string, companyContact: string, juniorName: string, credits: number) {
    const subject = await this.settings.render('email.noresponse.subject', { name: juniorName });
    const html = await this.base(subject, [
      `${juniorName} no respondió en 48 horas, así que devolvimos el crédito a tu cuenta. Ahora tienes ${credits} crédito${credits === 1 ? '' : 's'}.`,
    ], { greeting: `Hola, ${companyContact}:`, buttons: [{ label: 'Buscar otro candidato', url: `${URL_FRONTEND}/empresa/buscar` }] });
    return this.send(companyEmail, subject, html);
  }

  async sendZeroCredits(companyEmail: string, companyContact: string, candidates: CandidateCard[]) {
    const subject = await this.settings.get('email.zerocredits.subject');
    const cards = candidates.map((c) =>
      `<html><a href="${URL_FRONTEND}/u/${c.slug}" style="color:#1e5a46;font-weight:700;text-decoration:none">${c.fullName}</a> · ${c.country} · ${c.stack.slice(0, 4).join(', ')}${c.score !== null ? ` · <strong>${c.score}/100</strong> ${c.level ? LEVEL_LABEL[c.level] : ''}` : ''}`,
    );
    const html = await this.base('Te quedaste sin créditos', [
      'Usaste tu último crédito de contacto. Estos candidatos nuevos encajan con tu última búsqueda:',
      ...cards,
    ], { greeting: `Hola, ${companyContact}:`, buttons: [{ label: 'Comprar créditos', url: `${URL_FRONTEND}/empresa/creditos` }] });
    return this.send(companyEmail, subject, html);
  }

  // ───────────── Créditos ─────────────

  async sendOrderPaid(to: string, name: string, credits: number, balance: number, path = '/empresa/buscar') {
    const subject = await this.settings.render('email.order.paid.subject', { credits });
    const html = await this.base('Créditos activados', [
      `Confirmamos tu pago. Agregamos ${credits} crédito${credits === 1 ? '' : 's'} a tu cuenta; ahora tienes ${balance} en total. Los créditos no vencen.`,
    ], { greeting: `Hola, ${name}:`, buttons: [{ label: path.startsWith('/empresa') ? 'Buscar talento' : 'Ver vacantes', url: `${URL_FRONTEND}${path}` }] });
    return this.send(to, subject, html);
  }

  async notifyAdmin(subject: string, lines: string[], buttons: Button[] = []) {
    if (!this.adminCopy) return false;
    const html = await this.base(subject, lines, { buttons });
    return this.send(this.adminCopy, `[Talento admin] ${subject}`, html);
  }
}
