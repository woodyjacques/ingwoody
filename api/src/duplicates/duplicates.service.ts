import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { createHash } from 'crypto';
import { User, UserRole } from '../users/entities/user.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';

/** Quita acentos, símbolos y espacios repetidos para comparar nombres. */
export function normalizeName(s: string | null | undefined): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Correo "canónico": sin la parte +alias y, en Gmail, sin puntos (juan.perez+x@gmail.com = juanperez@gmail.com). */
export function canonicalEmail(email: string): string {
  const [rawLocal, rawDomain] = email.toLowerCase().trim().split('@');
  if (!rawDomain) return email.toLowerCase().trim();
  const domain = rawDomain === 'googlemail.com' ? 'gmail.com' : rawDomain;
  let local = rawLocal.split('+')[0];
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return `${local}@${domain}`;
}

/** Dominio de un sitio web sin www ni ruta. */
export function siteHost(url: string | null | undefined): string | null {
  if (!url) return null;
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase() || null; } catch { return null; }
}

/** Huella de la IP: no guardamos la IP en claro. Local (::1, 127.0.0.1) no cuenta. */
export function hashIp(ip: string | undefined | null): string | null {
  const clean = (ip || '').replace(/^::ffff:/, '').trim();
  if (!clean || clean === '::1' || clean === '127.0.0.1') return null;
  return createHash('sha256').update(`${process.env.JWT_SECRET || 'talento'}|${clean}`).digest('hex');
}

const trimUrl = (u: string | null) => (u || '').toLowerCase().replace(/\/+$/, '');

/**
 * Detecta personas con varias cuentas: mismo GitHub o LinkedIn, mismo nombre y fecha de nacimiento,
 * mismo correo con alias (+algo o puntos en Gmail), misma web o nombre de empresa, misma IP de registro.
 * Devuelve señales legibles para el admin; vacío = nada sospechoso.
 */
@Injectable()
export class DuplicatesService {
  private readonly logger = new Logger(DuplicatesService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(JuniorProfile) private readonly juniors: Repository<JuniorProfile>,
    @InjectRepository(Company) private readonly companies: Repository<Company>,
  ) {}

  async check(userId: number): Promise<string[]> {
    const user = await this.users.createQueryBuilder('u').addSelect('u.signupIpHash').where('u.id = :id', { id: userId }).getOne();
    if (!user || user.role === UserRole.ADMIN) return [];
    const flags = new Set<string>();
    const label = (u: { email: string; id: number }) => `${u.email} (#${u.id})`;

    const canon = canonicalEmail(user.email);
    const others = await this.users.find({ where: { id: Not(user.id), role: Not(UserRole.ADMIN) }, select: { id: true, email: true } });
    for (const o of others) if (canonicalEmail(o.email) === canon) flags.add(`Mismo correo con alias que ${label(o)}`);

    if (user.signupIpHash) {
      const sameIp = await this.users.createQueryBuilder('u').select(['u.id', 'u.email']).where('u.signupIpHash = :h AND u.id != :id', { h: user.signupIpHash, id: user.id }).take(5).getMany();
      for (const o of sameIp) flags.add(`Misma IP de registro que ${label(o)}`);
    }

    if (user.role === UserRole.JUNIOR) {
      const p = await this.juniors.findOne({ where: { userId: user.id } });
      if (p) {
        const all = await this.juniors.find({ where: { id: Not(p.id) }, relations: { user: true } });
        const gh = trimUrl(p.githubUrl);
        const li = trimUrl(p.linkedinUrl);
        const name = normalizeName(p.fullName);
        for (const o of all) {
          if (gh && trimUrl(o.githubUrl) === gh) flags.add(`Mismo GitHub que ${label(o.user)}`);
          if (li && trimUrl(o.linkedinUrl) === li) flags.add(`Mismo LinkedIn que ${label(o.user)}`);
          if (name && normalizeName(o.fullName) === name && String(o.birthDate) === String(p.birthDate)) flags.add(`Mismo nombre y fecha de nacimiento que ${label(o.user)}`);
        }
      }
    } else {
      const c = await this.companies.findOne({ where: { userId: user.id } });
      if (c) {
        const all = await this.companies.find({ where: { id: Not(c.id) }, relations: { user: true } });
        const host = siteHost(c.website);
        const name = normalizeName(c.name);
        for (const o of all) {
          if (host && siteHost(o.website) === host) flags.add(`Misma web (${host}) que ${label(o.user)}`);
          if (name && normalizeName(o.name) === name) flags.add(`Mismo nombre de empresa que ${label(o.user)}`);
        }
      }
    }
    const list = [...flags].slice(0, 6);
    if (list.length) this.logger.warn(`Posible cuenta duplicada #${user.id}: ${list.join(' · ')}`);
    return list;
  }

  /** Vuelve a comprobar y guarda las señales (a menos que el admin ya las haya descartado). Devuelve las señales vigentes. */
  async refresh(userId: number): Promise<string[]> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user || user.duplicateClearedAt) return [];
    const flags = await this.check(userId);
    await this.users.update({ id: userId }, { duplicateFlags: flags.length ? flags : null });
    return flags;
  }

  /** Señales pendientes de revisar por el admin (vacío si no hay o ya las descartó). */
  pending(user: Pick<User, 'duplicateFlags' | 'duplicateClearedAt'>): string[] {
    return !user.duplicateClearedAt && user.duplicateFlags?.length ? user.duplicateFlags : [];
  }
}
