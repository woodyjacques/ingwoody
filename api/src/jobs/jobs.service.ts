import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, LessThan, Repository } from 'typeorm';
import { Job, JobStatus, JobModality, JobType, MODALITY_LABEL, JOB_TYPE_LABEL } from './entities/job.entity';
import { ApplicationStatus, JobApplication } from './entities/job-application.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { Company } from '../companies/entities/company.entity';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { CompaniesService } from '../companies/companies.service';
import { JuniorsService } from '../juniors/juniors.service';
import { ContactsService } from '../contacts/contacts.service';
import { StorageService } from '../storage/storage.service';
import { EmailService } from '../email/email.service';
import { ProfileReviewService } from '../reviews/profile-review.service';
import { LedgerService } from '../credits/ledger.service';
import { SettingsService } from '../settings/settings.service';
import { CreditReason } from '../credits/entities/credit-transaction.entity';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ReviewStatus } from '../reviews/review.types';
import { JobDto, JobsQueryDto } from './dto/job.dto';
import { STACK_OPTIONS, stackLabel } from '../common/constants/stack';
import { randomSuffix, slugify } from '../common/utils/text';

const PAGE_SIZE = 12;
/** Vacantes abiertas que puede tener una empresa a la vez. */
const MAX_OPEN_PER_COMPANY = 10;
const EXCERPT = 180;

/** Lo que ve cualquiera de una vacante (lista y detalle). */
export interface PublicJob {
  id: number; slug: string; title: string; description: string; excerpt: string;
  stack: string[]; stackLabels: string[];
  modality: JobModality; modalityLabel: string; type: JobType; typeLabel: string;
  country: string | null; city: string | null;
  salaryMin: number | null; salaryMax: number | null; salaryCurrency: string;
  status: JobStatus; createdAt: Date;
  company: { id: number; name: string; logoUrl: string | null; country: string; website: string | null; about: string | null; size: string };
}

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    @InjectRepository(Job) private readonly repo: Repository<Job>,
    @InjectRepository(JobApplication) private readonly apps: Repository<JobApplication>,
    @InjectRepository(JuniorProfile) private readonly juniorsRepo: Repository<JuniorProfile>,
    @InjectRepository(Contact) private readonly contactsRepo: Repository<Contact>,
    private readonly companies: CompaniesService,
    private readonly juniors: JuniorsService,
    private readonly contacts: ContactsService,
    private readonly storage: StorageService,
    private readonly email: EmailService,
    private readonly reviews: ProfileReviewService,
    private readonly ledger: LedgerService,
    private readonly settings: SettingsService,
  ) {}

  // ───────────── Vistas ─────────────

  async toPublic(j: Job): Promise<PublicJob> {
    const c = j.company;
    const text = j.description.replace(/\s+/g, ' ').trim();
    return {
      id: j.id, slug: j.slug, title: j.title, description: j.description,
      excerpt: text.length > EXCERPT ? `${text.slice(0, EXCERPT).trim()}…` : text,
      stack: j.stack || [], stackLabels: (j.stack || []).map(stackLabel),
      modality: j.modality, modalityLabel: MODALITY_LABEL[j.modality], type: j.type, typeLabel: JOB_TYPE_LABEL[j.type],
      country: j.country, city: j.city, salaryMin: j.salaryMin, salaryMax: j.salaryMax, salaryCurrency: j.salaryCurrency,
      status: j.status, createdAt: j.createdAt,
      company: { id: c.id, name: c.name, logoUrl: await this.storage.urlFor(c.logoKey), country: c.country, website: c.website, about: c.about, size: c.size },
    };
  }

  /** Vista para la empresa dueña: lo público más la revisión y el conteo de postulaciones. */
  private async toOwner(j: Job, counts: Map<number, { total: number; pending: number }>) {
    return { ...(await this.toPublic(j)), review: this.reviews.view(j), applications: counts.get(j.id) || { total: 0, pending: 0 }, updatedAt: j.updatedAt, closedAt: j.closedAt };
  }

  private async countsFor(jobIds: number[]) {
    const map = new Map<number, { total: number; pending: number }>();
    if (!jobIds.length) return map;
    const rows = await this.apps.createQueryBuilder('a').select('a.jobId', 'jobId').addSelect('COUNT(*)', 'total').addSelect("SUM(CASE WHEN a.status = 'sent' THEN 1 ELSE 0 END)", 'pending').where('a.jobId IN (:...ids)', { ids: jobIds }).groupBy('a.jobId').getRawMany<{ jobId: number; total: string; pending: string }>();
    for (const r of rows) map.set(Number(r.jobId), { total: Number(r.total), pending: Number(r.pending) });
    return map;
  }

  // ───────────── Empresa: mis vacantes ─────────────

  async mine(userId: number) {
    const c = await this.companies.byUserId(userId);
    const jobs = await this.repo.find({ where: { companyId: c.id }, relations: { company: true }, order: { createdAt: 'DESC' } });
    const counts = await this.countsFor(jobs.map((j) => j.id));
    return { items: await Promise.all(jobs.map((j) => this.toOwner(j, counts))), maxOpen: MAX_OPEN_PER_COMPANY, review: this.reviews.view(c) };
  }

  private async own(userId: number, id: number): Promise<{ company: Company; job: Job }> {
    const company = await this.companies.byUserId(userId);
    const job = await this.repo.findOne({ where: { id, companyId: company.id }, relations: { company: true } });
    if (!job) throw new NotFoundException('Vacante no encontrada');
    return { company, job };
  }

  private fill(job: Job, dto: JobDto) {
    job.title = dto.title.trim();
    job.description = dto.description.trim();
    job.stack = Array.from(new Set(dto.stack.map((s) => s.trim().toLowerCase()).filter((s) => (STACK_OPTIONS as readonly string[]).includes(s))));
    job.modality = dto.modality as JobModality;
    job.type = dto.type as JobType;
    job.country = dto.country?.trim() || null;
    job.city = dto.city?.trim() || null;
    job.salaryMin = dto.salaryMin ?? null;
    job.salaryMax = dto.salaryMax ?? null;
    job.salaryCurrency = dto.salaryCurrency || 'USD';
    if (job.salaryMin !== null && job.salaryMax !== null && job.salaryMax < job.salaryMin) throw new BadRequestException('El salario máximo no puede ser menor que el mínimo');
    if (job.modality !== JobModality.REMOTE && !job.country) throw new BadRequestException('Indica el país para una vacante presencial o híbrida');
  }

  async create(userId: number, dto: JobDto) {
    const company = await this.companies.byUserId(userId);
    this.companies.assertApproved(company);
    const open = await this.repo.count({ where: { companyId: company.id, status: JobStatus.OPEN } });
    if (open >= MAX_OPEN_PER_COMPANY) throw new BadRequestException(`Puedes tener hasta ${MAX_OPEN_PER_COMPANY} vacantes abiertas. Cierra alguna para publicar otra.`);
    const job = this.repo.create({ companyId: company.id, status: JobStatus.OPEN });
    this.fill(job, dto);
    job.slug = `${slugify(job.title).slice(0, 80)}-${randomSuffix(5)}`;
    await this.repo.save(job);
    this.reviews.queueJob(job.id);
    job.company = company;
    return this.toOwner(job, new Map());
  }

  async update(userId: number, id: number, dto: JobDto) {
    const { job } = await this.own(userId, id);
    this.fill(job, dto);
    await this.repo.save(job);
    this.reviews.queueJob(job.id);
    return this.toOwner(job, await this.countsFor([job.id]));
  }

  async setStatus(userId: number, id: number, status: 'open' | 'closed') {
    const { company, job } = await this.own(userId, id);
    if (status === 'open') {
      this.companies.assertApproved(company);
      const open = await this.repo.count({ where: { companyId: company.id, status: JobStatus.OPEN } });
      if (job.status !== JobStatus.OPEN && open >= MAX_OPEN_PER_COMPANY) throw new BadRequestException(`Puedes tener hasta ${MAX_OPEN_PER_COMPANY} vacantes abiertas.`);
    }
    job.status = status === 'open' ? JobStatus.OPEN : JobStatus.CLOSED;
    job.closedAt = status === 'closed' ? new Date() : null;
    if (status === 'closed') await this.refundPending(job, `Vacante «${job.title}» cerrada sin respuesta`);
    await this.repo.save(job);
    return this.toOwner(job, await this.countsFor([job.id]));
  }

  async remove(userId: number, id: number) {
    const { job } = await this.own(userId, id);
    await this.refundPending(job, `Vacante «${job.title}» eliminada`);
    await this.repo.delete({ id: job.id }); // las postulaciones se borran en cascada
    return { ok: true };
  }

  /** Postulaciones a una vacante mía, con el perfil público del junior y si ya lo contacté. */
  async applicationsFor(userId: number, jobId: number) {
    const { company, job } = await this.own(userId, jobId);
    const rows = await this.apps.find({ where: { jobId: job.id }, relations: { junior: { user: true } }, order: { createdAt: 'DESC' } });
    const contacted = await this.contactsRepo.find({ where: { companyId: company.id, juniorId: In(rows.map((r) => r.juniorId)) }, select: { juniorId: true, status: true } });
    const contactMap = new Map(contacted.map((x) => [x.juniorId, x.status]));
    const items = await Promise.all(rows.map(async (a) => ({
      id: a.id, status: a.status, message: a.message, createdAt: a.createdAt, respondedAt: a.respondedAt,
      junior: a.junior ? { ...(await this.juniors.toPublic(a.junior)), contactStatus: contactMap.get(a.juniorId) ?? null } : null,
      // El correo solo se comparte cuando la empresa aceptó.
      juniorEmail: a.status === ApplicationStatus.ACCEPTED ? a.junior?.user?.email ?? null : null,
    })));
    return { job: await this.toOwner(job, await this.countsFor([job.id])), items, credits: company.credits };
  }

  /** Aceptar crea un contacto aceptado (sin costo: el junior pagó al postularse); rechazar avisa al junior. */
  async respond(userId: number, jobId: number, applicationId: number, action: 'accept' | 'reject') {
    const { company, job } = await this.own(userId, jobId);
    const a = await this.apps.findOne({ where: { id: applicationId, jobId: job.id }, relations: { junior: { user: true } } });
    if (!a) throw new NotFoundException('Postulación no encontrada');
    if (a.status !== ApplicationStatus.SENT) throw new BadRequestException('Esta postulación ya fue respondida');
    const junior = a.junior;
    if (action === 'accept') {
      if (!junior?.user || junior.user.status !== UserStatus.ACTIVE) throw new NotFoundException('Este candidato ya no está disponible');
      company.user = company.user || (await this.companies.byId(company.id)).user;
      const { contact, balance } = await this.contacts.createAccepted(company, junior, a.message);
      a.status = ApplicationStatus.ACCEPTED;
      a.contactId = contact.id;
      a.respondedAt = new Date();
      await this.apps.save(a);
      this.email.sendApplicationAccepted(junior.user.email, junior.fullName, company.name, job.title, company.user.email).catch(() => undefined);
      return { status: a.status, credits: balance, juniorEmail: junior.user.email };
    }
    a.status = ApplicationStatus.REJECTED;
    a.respondedAt = new Date();
    await this.apps.save(a);
    if (junior?.user?.email) this.email.sendApplicationRejected(junior.user.email, junior.fullName, company.name, job.title).catch(() => undefined);
    return { status: a.status, credits: company.credits, juniorEmail: null };
  }

  // ───────────── Público ─────────────

  private visibleQb() {
    return this.repo
      .createQueryBuilder('j')
      .innerJoinAndSelect('j.company', 'c')
      .innerJoin('c.user', 'u')
      .where('j.status = :open AND j.reviewStatus = :rv AND c.reviewStatus = :rv AND u.status = :st AND u.isVerified = 1', { open: JobStatus.OPEN, rv: ReviewStatus.APPROVED, st: UserStatus.ACTIVE });
  }

  async list(q: JobsQueryDto) {
    const page = Math.max(1, Number(q.page) || 1);
    const qb = this.visibleQb();
    if (q.modality) qb.andWhere('j.modality = :m', { m: q.modality });
    if (q.type) qb.andWhere('j.type = :t', { t: q.type });
    if (q.country?.trim()) qb.andWhere('(j.country = :country OR j.country IS NULL)', { country: q.country.trim() });
    if (q.q?.trim()) qb.andWhere('(j.title LIKE :q OR c.name LIKE :q)', { q: `%${q.q.trim()}%` });
    const stack = (q.stack || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 10);
    if (stack.length) {
      qb.andWhere(new Brackets((w) => { stack.forEach((s, i) => w.orWhere(`j.stack LIKE :s${i}`, { [`s${i}`]: `%"${s.replace(/[%_"]/g, '')}"%` })); }));
    }
    const total = await qb.getCount();
    const rows = await qb.orderBy('j.createdAt', 'DESC').skip((page - 1) * PAGE_SIZE).take(PAGE_SIZE).getMany();
    return { items: await Promise.all(rows.map((j) => this.toPublic(j))), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  }

  /** Últimas vacantes para la portada. */
  async latest(n = 6) {
    const rows = await this.visibleQb().orderBy('j.createdAt', 'DESC').take(n).getMany();
    return Promise.all(rows.map((j) => this.toPublic(j)));
  }

  countOpen(): Promise<number> {
    return this.visibleQb().getCount();
  }

  /** Detalle público. La empresa dueña lo ve aunque no esté aprobada (vista previa). */
  async detail(slug: string, viewer: User | null) {
    const job = await this.repo.findOne({ where: { slug }, relations: { company: { user: true } } });
    if (!job) throw new NotFoundException('Esta vacante no está disponible');
    const isOwner = viewer?.role === UserRole.COMPANY && viewer.id === job.company.userId;
    const visible = job.status === JobStatus.OPEN && job.reviewStatus === ReviewStatus.APPROVED && job.company.reviewStatus === ReviewStatus.APPROVED && job.company.user?.status === UserStatus.ACTIVE;
    if (!visible && !isOwner) throw new NotFoundException('Esta vacante no está disponible');
    const pub = await this.toPublic(job);
    let applied: { status: ApplicationStatus; createdAt: Date } | null = null;
    let canApply: { ok: boolean; reason: string | null; needCredits?: boolean } = { ok: false, reason: null };
    let credits: number | null = null;
    if (viewer?.role === UserRole.JUNIOR) {
      const p = await this.juniorsRepo.findOne({ where: { userId: viewer.id } });
      if (p) {
        const a = await this.apps.findOne({ where: { jobId: job.id, juniorId: p.id } });
        applied = a ? { status: a.status, createdAt: a.createdAt } : null;
        canApply = this.canApply(p, visible);
        credits = p.credits;
      }
    } else if (!viewer) {
      canApply = { ok: false, reason: 'Entra con tu cuenta de junior para postularte.' };
    }
    return { ...pub, isOwner, applied, canApply, credits };
  }

  private canApply(p: JuniorProfile, visible: boolean): { ok: boolean; reason: string | null; needCredits?: boolean } {
    if (!visible) return { ok: false, reason: 'Esta vacante ya no recibe postulaciones.' };
    if (p.reviewStatus !== ReviewStatus.APPROVED) return { ok: false, reason: 'Tu perfil debe estar completo y aprobado para postularte.' };
    if (!p.isPublic) return { ok: false, reason: 'Tu perfil está oculto: hazlo visible para postularte.' };
    if (p.score === null) return { ok: false, reason: 'Presenta el examen técnico para postularte: las empresas ven tu puntaje.' };
    if (p.credits < 1) return { ok: false, reason: 'Postularte cuesta 1 crédito y no tienes saldo. Compra créditos en tu panel.', needCredits: true };
    return { ok: true, reason: null };
  }

  // ───────────── Junior: postularme ─────────────

  async apply(userId: number, jobId: number, message: string) {
    const p = await this.juniors.byUserId(userId);
    const job = await this.repo.findOne({ where: { id: jobId }, relations: { company: { user: true } } });
    const visible = Boolean(job && job.status === JobStatus.OPEN && job.reviewStatus === ReviewStatus.APPROVED && job.company.reviewStatus === ReviewStatus.APPROVED && job.company.user?.status === UserStatus.ACTIVE);
    if (!job || !visible) throw new NotFoundException('Esta vacante no está disponible');
    const can = this.canApply(p, visible);
    if (!can.ok) throw new ForbiddenException(can.reason!);
    if (await this.apps.exists({ where: { jobId: job.id, juniorId: p.id } })) throw new BadRequestException('Ya te postulaste a esta vacante');
    const days = Math.max(1, await this.settings.getNumber('jobs.responseDays', 7));
    const a = await this.apps.save(this.apps.create({ jobId: job.id, juniorId: p.id, message: message.trim(), status: ApplicationStatus.SENT, expiresAt: new Date(Date.now() + days * 86_400_000) }));
    let credits: number;
    try {
      credits = await this.ledger.adjust({ juniorId: p.id }, -1, CreditReason.APPLICATION, a.id, `Postulación a «${job.title}» (${job.company.name})`);
    } catch (e) {
      await this.apps.delete({ id: a.id });
      throw e;
    }
    const companyEmail = job.company.user?.email;
    if (companyEmail) this.email.sendApplicationReceived(companyEmail, job.company.contactName, p.fullName, job.title, a.message, job.id).catch((e) => this.logger.warn(`Correo de postulación no enviado: ${e?.message}`));
    return { ok: true, credits, applied: { status: a.status, createdAt: a.createdAt } };
  }

  async myApplications(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const rows = await this.apps.find({ where: { juniorId: p.id }, relations: { job: { company: { user: true } } }, order: { createdAt: 'DESC' } });
    return Promise.all(rows.map(async (a) => ({
      id: a.id, status: a.status, message: a.message, createdAt: a.createdAt, respondedAt: a.respondedAt,
      job: await this.toPublic(a.job),
      // Al aceptar, la empresa queda en contacto: el junior ve su correo para escribirle.
      companyEmail: a.status === ApplicationStatus.ACCEPTED ? a.job.company.user?.email ?? null : null,
    })));
  }

  // ───────────── Devolución del crédito ─────────────

  /** Cierra una postulación sin respuesta y devuelve el crédito al junior (una sola vez). */
  private async expireApplication(a: JobApplication, note: string, notify: boolean) {
    a.status = ApplicationStatus.NO_RESPONSE;
    a.respondedAt = null;
    let balance: number | null = null;
    if (!a.refunded) {
      balance = await this.ledger.adjust({ juniorId: a.juniorId }, 1, CreditReason.REFUND, a.id, note);
      a.refunded = true;
    }
    await this.apps.save(a);
    const junior = a.junior?.user ? a.junior : await this.juniorsRepo.findOne({ where: { id: a.juniorId }, relations: { user: true } });
    if (notify && balance !== null && junior?.user?.email && a.job) {
      this.email.sendApplicationExpired(junior.user.email, junior.fullName, a.job.company?.name || 'La empresa', a.job.title, balance).catch(() => undefined);
    }
  }

  /** Al cerrar o borrar una vacante, las postulaciones sin responder devuelven su crédito. */
  private async refundPending(job: Job, note: string) {
    const pending = await this.apps.find({ where: { jobId: job.id, status: ApplicationStatus.SENT }, relations: { junior: { user: true } } });
    for (const a of pending) {
      a.job = job;
      try { await this.expireApplication(a, note, true); } catch (e: any) { this.logger.error(`Devolución de la postulación ${a.id} falló: ${e?.message}`); }
    }
  }

  /** Cada 10 minutos: postulaciones que la empresa no respondió a tiempo → crédito devuelto al junior. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async tick() {
    const expired = await this.apps.find({ where: { status: ApplicationStatus.SENT, expiresAt: LessThan(new Date()) }, relations: { junior: { user: true }, job: { company: true } }, take: 50 });
    for (const a of expired) {
      try {
        await this.expireApplication(a, 'La empresa no respondió a tiempo', true);
        this.logger.log(`Postulación ${a.id} cerrada sin respuesta; crédito devuelto al junior ${a.juniorId}`);
      } catch (e: any) {
        this.logger.error(`Cierre de la postulación ${a.id} falló: ${e?.message}`);
      }
    }
  }

  // ───────────── Admin ─────────────

  async adminList(review?: string, page = 1) {
    const qb = this.repo.createQueryBuilder('j').innerJoinAndSelect('j.company', 'c').orderBy('j.createdAt', 'DESC');
    if (review && Object.values(ReviewStatus).includes(review as ReviewStatus)) qb.where('j.reviewStatus = :rv', { rv: review });
    const [rows, total] = await qb.skip((page - 1) * 25).take(25).getManyAndCount();
    const counts = await this.countsFor(rows.map((r) => r.id));
    return { total, page, pages: Math.max(1, Math.ceil(total / 25)), items: await Promise.all(rows.map((j) => this.toOwner(j, counts))) };
  }

  async adminRemove(id: number) {
    const job = await this.repo.findOne({ where: { id }, relations: { company: true } });
    if (job) await this.refundPending(job, `Vacante «${job.title}» eliminada`);
    const r = await this.repo.delete({ id });
    if (!r.affected) throw new NotFoundException('Vacante no encontrada');
    return { ok: true };
  }
}
