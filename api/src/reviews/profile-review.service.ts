import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { IsNull, Repository } from 'typeorm';
import { createHash } from 'crypto';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { Job } from '../jobs/entities/job.entity';
import { AiService } from '../ai/ai.service';
import { EmailService } from '../email/email.service';
import { DuplicatesService } from '../duplicates/duplicates.service';
import { ReviewStatus, ReviewVerdict, ReviewView, ReviewedBy } from './review.types';
import { COMPANY_SYSTEM, JOB_SYSTEM, JUNIOR_SYSTEM, REVIEW_SCHEMA, companyUser, jobUser, juniorUser } from './review-prompts';

const NOTE_MAX = 500;
const ISSUES_MAX = 3;
/** Cuántos perfiles pendientes se revisan por pasada del cron (para no gastar de golpe). */
const TICK_BATCH = 10;

const NOTE_INCOMPLETE_JUNIOR = 'Completa tu perfil (foto, stack y GitHub) para enviarlo a revisión.';
const NOTE_INCOMPLETE_COMPANY = 'Confirma tu correo para enviar la empresa a revisión.';
const NOTE_QUEUED = 'Tu perfil está en cola de revisión. Suele tardar unos minutos.';
const NOTE_DUPLICATE = 'Tu cuenta coincide con otra ya registrada, así que la revisará una persona del equipo. Te avisamos por correo.';

type Reviewable = JuniorProfile | Company | Job;
type Kind = 'junior' | 'company' | 'job';
/** A quién avisar del resultado. */
interface Recipient { email: string | null; name: string; label: string; title?: string }

/**
 * Revisión automática de perfiles con IA, para juniors y empresas.
 *
 * - Cada cambio relevante del perfil lo encola (queueJunior / queueCompany): se revisa en segundo plano,
 *   sin que el usuario espere. Si el contenido no cambió desde la última revisión (misma huella), no se gasta IA.
 * - Si la IA no está disponible o falla, el perfil queda "pendiente" sin huella y el cron lo reintenta.
 * - El admin puede aprobar o rechazar a mano; esa decisión vale hasta que el contenido cambie.
 * - Solo los aprobados son visibles (juniors) o pueden buscar, contactar y comprar (empresas).
 */
@Injectable()
export class ProfileReviewService {
  private readonly logger = new Logger(ProfileReviewService.name);
  private aiWarned = false;

  constructor(
    @InjectRepository(JuniorProfile) private readonly juniors: Repository<JuniorProfile>,
    @InjectRepository(Company) private readonly companies: Repository<Company>,
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly ai: AiService,
    private readonly email: EmailService,
    private readonly duplicates: DuplicatesService,
  ) {}

  // ───────────── Vista ─────────────

  view(p: Reviewable): ReviewView {
    const ready = p instanceof JuniorProfile ? this.juniorReady(p) : p instanceof Company ? this.companyReady(p) : true;
    return {
      status: p.reviewStatus,
      note: p.reviewNote ?? (ready ? (p.reviewStatus === ReviewStatus.PENDING ? NOTE_QUEUED : null) : p instanceof JuniorProfile ? NOTE_INCOMPLETE_JUNIOR : NOTE_INCOMPLETE_COMPANY),
      issues: p.reviewIssues || [],
      reviewedBy: p.reviewedBy,
      reviewedAt: p.reviewedAt,
      ready,
    };
  }

  // ───────────── Qué se revisa y cuándo ─────────────

  /** El junior tiene lo mínimo para que valga la pena revisarlo. */
  juniorReady(p: JuniorProfile): boolean {
    return p.isComplete();
  }

  /** La empresa se revisa cuando confirmó el correo (los datos mínimos vienen del registro). */
  companyReady(c: Company): boolean {
    return Boolean(c.name && c.country && c.contactName && (c.user ? c.user.isVerified : true));
  }

  juniorHash(p: JuniorProfile): string {
    return this.hash([p.fullName, p.country, p.city, p.stack, p.stackOther, p.githubUrl, p.linkedinUrl, p.bio, p.cvSummary?.summary ?? null, Boolean(p.photoKey)]);
  }

  companyHash(c: Company): string {
    return this.hash([c.name, c.country, c.website, c.size, c.contactName, c.about, Boolean(c.logoKey)]);
  }

  jobHash(j: Job): string {
    return this.hash([j.title, j.description, j.stack, j.modality, j.type, j.country, j.city, j.salaryMin, j.salaryMax, j.salaryCurrency]);
  }

  private hash(parts: unknown[]): string {
    return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
  }

  // ───────────── Encolar (sin bloquear la petición) ─────────────

  queueJunior(profileId: number) {
    void this.reviewJuniorById(profileId).catch((e) => this.logger.warn(`Revisión de junior ${profileId} falló: ${e?.message || e}`));
  }

  queueCompany(companyId: number) {
    void this.reviewCompanyById(companyId).catch((e) => this.logger.warn(`Revisión de empresa ${companyId} falló: ${e?.message || e}`));
  }

  queueJob(jobId: number) {
    void this.reviewJobById(jobId).catch((e) => this.logger.warn(`Revisión de vacante ${jobId} falló: ${e?.message || e}`));
  }

  async reviewJobById(id: number, force = false) {
    const j = await this.jobs.findOne({ where: { id }, relations: { company: { user: true } } });
    if (!j) throw new NotFoundException('Vacante no encontrada');
    return this.reviewJob(j, force);
  }

  async reviewJuniorById(id: number, force = false) {
    const p = await this.juniors.findOne({ where: { id }, relations: { user: true } });
    if (!p) throw new NotFoundException('Junior no encontrado');
    return this.reviewJunior(p, force);
  }

  async reviewCompanyById(id: number, force = false) {
    const c = await this.companies.findOne({ where: { id }, relations: { user: true } });
    if (!c) throw new NotFoundException('Empresa no encontrada');
    return this.reviewCompany(c, force);
  }

  // ───────────── Revisión ─────────────

  /** Revisa al junior si hace falta. Devuelve la vista actualizada. */
  async reviewJunior(p: JuniorProfile, force = false): Promise<ReviewView> {
    if (!this.juniorReady(p)) return this.markIncomplete(p, this.juniors);
    const hash = this.juniorHash(p);
    if (!force && p.reviewHash === hash) return this.view(p);
    if (await this.heldAsDuplicate(p, this.juniors, hash, p.fullName)) return this.view(p);
    const verdict = await this.ask(p.userId, JUNIOR_SYSTEM, juniorUser(p));
    return this.apply(p, this.juniors, hash, verdict, { email: p.user?.email ?? null, name: p.fullName, label: p.fullName }, 'junior');
  }

  /** Revisa a la empresa si hace falta. Devuelve la vista actualizada. */
  async reviewCompany(c: Company, force = false): Promise<ReviewView> {
    if (!this.companyReady(c)) return this.markIncomplete(c, this.companies);
    const hash = this.companyHash(c);
    if (!force && c.reviewHash === hash) return this.view(c);
    if (await this.heldAsDuplicate(c, this.companies, hash, c.name)) return this.view(c);
    const verdict = await this.ask(c.userId, COMPANY_SYSTEM, companyUser(c));
    return this.apply(c, this.companies, hash, verdict, { email: c.user?.email ?? null, name: c.contactName, label: c.name }, 'company');
  }

  /** Revisa la vacante si hace falta (necesita la empresa cargada). */
  async reviewJob(j: Job, force = false): Promise<ReviewView> {
    const hash = this.jobHash(j);
    if (!force && j.reviewHash === hash) return this.view(j);
    const verdict = await this.ask(j.company?.userId ?? null, JOB_SYSTEM, jobUser(j));
    return this.apply(j, this.jobs, hash, verdict, { email: j.company?.user?.email ?? null, name: j.company?.contactName || '', label: j.title, title: j.title }, 'job');
  }

  /** Pide el veredicto a la IA. null = no disponible o falló (se reintenta después). */
  private async ask(userId: number | null, system: string, user: string): Promise<ReviewVerdict | null> {
    if (!this.ai.isConfigured()) {
      if (!this.aiWarned) { this.logger.warn('IA no configurada: los perfiles quedan pendientes hasta que un admin los apruebe'); this.aiWarned = true; }
      return null;
    }
    try {
      const v = await this.ai.run<ReviewVerdict>('review', userId, { system, user, schema: REVIEW_SCHEMA, maxTokens: 600, thinking: 'disabled' });
      return {
        approved: Boolean(v?.approved),
        reason: String(v?.reason || '').trim().slice(0, NOTE_MAX),
        issues: v?.approved ? [] : (Array.isArray(v?.issues) ? v.issues : []).map((s) => String(s).trim()).filter(Boolean).slice(0, ISSUES_MAX),
      };
    } catch (e: any) {
      this.logger.warn(`La IA no pudo revisar el perfil: ${e?.message || e}`);
      return null;
    }
  }

  /**
   * Si la cuenta tiene señales de duplicado sin descartar, no se gasta IA: queda pendiente para revisión manual
   * (con la huella guardada para que el cron no la repita). El admin la aprueba, rechaza o descarta el duplicado.
   */
  private async heldAsDuplicate<T extends JuniorProfile | Company>(p: T, repo: Repository<T>, hash: string, label: string): Promise<boolean> {
    const flags = await this.duplicates.refresh(p.userId);
    if (!flags.length) return false;
    if (p.reviewStatus === ReviewStatus.APPROVED && p.reviewedBy === 'admin') return false;
    const changed = p.reviewNote !== NOTE_DUPLICATE || p.reviewHash !== hash;
    Object.assign(p, { reviewStatus: ReviewStatus.PENDING, reviewNote: NOTE_DUPLICATE, reviewIssues: null, reviewedBy: null, reviewedAt: null, reviewHash: hash });
    await repo.save(p as any);
    if (changed) this.email.notifyAdmin(`Perfil en espera por posible duplicado: ${label}`, ['El perfil está listo para revisarse, pero la cuenta coincide con otra. Revísalo en el admin.', ...flags.map((f) => `• ${f}`)]).catch(() => undefined);
    return true;
  }

  private async markIncomplete<T extends Reviewable>(p: T, repo: Repository<T>): Promise<ReviewView> {
    // Un perfil aprobado que deja de estar completo (p. ej. quitó el GitHub) vuelve a pendiente.
    if (p.reviewStatus !== ReviewStatus.PENDING || p.reviewHash !== null || p.reviewNote !== null) {
      await repo.update({ id: p.id } as any, { reviewStatus: ReviewStatus.PENDING, reviewNote: null, reviewIssues: null, reviewedBy: null, reviewedAt: null, reviewHash: null } as any);
      Object.assign(p, { reviewStatus: ReviewStatus.PENDING, reviewNote: null, reviewIssues: null, reviewedBy: null, reviewedAt: null, reviewHash: null });
    }
    return this.view(p);
  }

  private async apply<T extends Reviewable>(p: T, repo: Repository<T>, hash: string, verdict: ReviewVerdict | null, to: Recipient, kind: Kind): Promise<ReviewView> {
    const before = p.reviewStatus;
    if (!verdict) {
      // Sin veredicto: queda pendiente y sin huella para que el cron lo reintente. Un perfil ya aprobado no se baja por un fallo técnico.
      if (before !== ReviewStatus.APPROVED) {
        Object.assign(p, { reviewStatus: ReviewStatus.PENDING, reviewNote: NOTE_QUEUED, reviewIssues: null, reviewedBy: null, reviewedAt: null, reviewHash: null });
        await repo.save(p as any);
      }
      return this.view(p);
    }
    const status = verdict.approved ? ReviewStatus.APPROVED : ReviewStatus.REJECTED;
    Object.assign(p, { reviewStatus: status, reviewNote: verdict.reason || null, reviewIssues: verdict.issues.length ? verdict.issues : null, reviewedBy: 'ai' as ReviewedBy, reviewedAt: new Date(), reviewHash: hash });
    await repo.save(p as any);
    this.logger.log(`Revisión IA · ${kind} #${p.id} · ${status}${verdict.issues.length ? ` · ${verdict.issues.length} correcciones` : ''}`);

    // Avisos: siempre si se rechaza; si se aprueba, solo cuando cambia de estado (no por cada edición menor).
    if (to.email && (status === ReviewStatus.REJECTED || before !== ReviewStatus.APPROVED)) {
      this.notify(to, kind, status === ReviewStatus.APPROVED, verdict.reason, verdict.issues);
    }
    if (status === ReviewStatus.REJECTED) {
      this.email.notifyAdmin(`${kind === 'junior' ? 'Junior rechazado' : kind === 'company' ? 'Empresa rechazada' : 'Vacante rechazada'} por la IA: ${to.label}`, [verdict.reason, ...verdict.issues.map((i) => `• ${i}`)]).catch(() => undefined);
    }
    return this.view(p);
  }

  // ───────────── Decisión manual del admin ─────────────

  async setJunior(id: number, status: ReviewStatus.APPROVED | ReviewStatus.REJECTED, note?: string): Promise<ReviewView> {
    const p = await this.juniors.findOne({ where: { id }, relations: { user: true } });
    if (!p) throw new NotFoundException('Junior no encontrado');
    return this.setManual(p, this.juniors, this.juniorHash(p), status, note, { email: p.user?.email ?? null, name: p.fullName, label: p.fullName }, 'junior');
  }

  async setCompany(id: number, status: ReviewStatus.APPROVED | ReviewStatus.REJECTED, note?: string): Promise<ReviewView> {
    const c = await this.companies.findOne({ where: { id }, relations: { user: true } });
    if (!c) throw new NotFoundException('Empresa no encontrada');
    return this.setManual(c, this.companies, this.companyHash(c), status, note, { email: c.user?.email ?? null, name: c.contactName, label: c.name }, 'company');
  }

  async setJob(id: number, status: ReviewStatus.APPROVED | ReviewStatus.REJECTED, note?: string): Promise<ReviewView> {
    const j = await this.jobs.findOne({ where: { id }, relations: { company: { user: true } } });
    if (!j) throw new NotFoundException('Vacante no encontrada');
    return this.setManual(j, this.jobs, this.jobHash(j), status, note, { email: j.company?.user?.email ?? null, name: j.company?.contactName || '', label: j.title, title: j.title }, 'job');
  }

  private async setManual<T extends Reviewable>(p: T, repo: Repository<T>, hash: string, status: ReviewStatus, note: string | undefined, to: Recipient, kind: Kind): Promise<ReviewView> {
    const before = p.reviewStatus;
    const clean = (note || '').trim().slice(0, NOTE_MAX) || null;
    Object.assign(p, { reviewStatus: status, reviewNote: clean, reviewIssues: null, reviewedBy: 'admin' as ReviewedBy, reviewedAt: new Date(), reviewHash: hash });
    await repo.save(p as any);
    if (to.email && before !== status) this.notify(to, kind, status === ReviewStatus.APPROVED, clean || '', []);
    return this.view(p);
  }

  private notify(to: Recipient, kind: Kind, approved: boolean, reason: string, issues: string[]) {
    if (!to.email) return;
    const p = kind === 'job' ? this.email.sendJobReviewResult(to.email, to.name, to.title || to.label, approved, reason, issues) : this.email.sendReviewResult(to.email, to.name, kind, approved, reason, issues);
    p.catch(() => undefined);
  }

  // ───────────── Reintentos ─────────────

  /** Revisa de a pocos los perfiles que quedaron sin huella (IA caída, perfiles de antes de esta función). */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async tick() {
    if (!this.ai.isConfigured()) return;
    const juniors = await this.juniors.createQueryBuilder('p')
      .innerJoinAndSelect('p.user', 'u')
      .where('p.reviewHash IS NULL AND p.reviewStatus = :st AND u.isVerified = 1 AND p.photoKey IS NOT NULL AND p.githubUrl IS NOT NULL', { st: ReviewStatus.PENDING })
      .orderBy('p.updatedAt', 'ASC').take(TICK_BATCH).getMany();
    for (const p of juniors) await this.reviewJunior(p).catch((e) => this.logger.warn(`Reintento junior ${p.id}: ${e?.message || e}`));

    const companies = await this.companies.find({ where: { reviewHash: IsNull(), reviewStatus: ReviewStatus.PENDING, user: { isVerified: true } }, relations: { user: true }, order: { updatedAt: 'ASC' }, take: TICK_BATCH });
    for (const c of companies) await this.reviewCompany(c).catch((e) => this.logger.warn(`Reintento empresa ${c.id}: ${e?.message || e}`));

    const jobs = await this.jobs.find({ where: { reviewHash: IsNull(), reviewStatus: ReviewStatus.PENDING }, relations: { company: { user: true } }, order: { updatedAt: 'ASC' }, take: TICK_BATCH });
    for (const j of jobs) await this.reviewJob(j).catch((e) => this.logger.warn(`Reintento vacante ${j.id}: ${e?.message || e}`));
  }
}
