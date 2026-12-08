import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { Exam, ExamStatus } from '../exams/entities/exam.entity';
import { Contact, ContactStatus } from '../contacts/entities/contact.entity';
import { CreditOrder, OrderStatus } from '../credits/entities/credit-order.entity';
import { ProfileView } from '../juniors/entities/profile-view.entity';
import { CreditTransaction } from '../credits/entities/credit-transaction.entity';
import { SavedCandidate } from '../companies/entities/saved-candidate.entity';
import { AiUsage } from '../ai/entities/ai-usage.entity';
import { Job, JobStatus } from '../jobs/entities/job.entity';
import { ApplicationStatus, JobApplication } from '../jobs/entities/job-application.entity';
import { ExamsService } from '../exams/exams.service';
import { StorageService } from '../storage/storage.service';
import { AiService } from '../ai/ai.service';
import { EmailService } from '../email/email.service';
import { ProfileReviewService } from '../reviews/profile-review.service';
import { DuplicatesService } from '../duplicates/duplicates.service';
import { LedgerService } from '../credits/ledger.service';
import { ReviewStatus } from '../reviews/review.types';

const PAGE = 25;

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(JuniorProfile) private readonly juniors: Repository<JuniorProfile>,
    @InjectRepository(Company) private readonly companies: Repository<Company>,
    @InjectRepository(Exam) private readonly exams: Repository<Exam>,
    @InjectRepository(Contact) private readonly contacts: Repository<Contact>,
    @InjectRepository(CreditOrder) private readonly orders: Repository<CreditOrder>,
    @InjectRepository(ProfileView) private readonly views: Repository<ProfileView>,
    @InjectRepository(CreditTransaction) private readonly ledger: Repository<CreditTransaction>,
    @InjectRepository(SavedCandidate) private readonly saved: Repository<SavedCandidate>,
    @InjectRepository(AiUsage) private readonly aiUsage: Repository<AiUsage>,
    @InjectRepository(Job) private readonly jobsRepo: Repository<Job>,
    @InjectRepository(JobApplication) private readonly applications: Repository<JobApplication>,
    private readonly dataSource: DataSource,
    private readonly examsService: ExamsService,
    private readonly storage: StorageService,
    private readonly ai: AiService,
    private readonly email: EmailService,
    private readonly reviews: ProfileReviewService,
    private readonly duplicates: DuplicatesService,
    private readonly ledgerService: LedgerService,
  ) {}

  async metrics() {
    const since30 = new Date(Date.now() - 30 * 86_400_000);
    const [juniors, juniorsVerified, profilesComplete, juniorsEvaluated, companies, companiesVerified, examsDone, exams30, views, contactsSent, contactsAccepted, contactsRejected, contactsNoResponse, ordersPaid, creditsSold, revenue, pendingOrders] = await Promise.all([
      this.users.count({ where: { role: UserRole.JUNIOR } }),
      this.users.count({ where: { role: UserRole.JUNIOR, isVerified: true } }),
      this.juniors.createQueryBuilder('p').where('p.photoKey IS NOT NULL AND p.githubUrl IS NOT NULL AND p.stack <> :e', { e: '[]' }).getCount(),
      this.juniors.createQueryBuilder('p').where('p.score IS NOT NULL').getCount(),
      this.users.count({ where: { role: UserRole.COMPANY } }),
      this.users.count({ where: { role: UserRole.COMPANY, isVerified: true } }),
      this.exams.count({ where: { status: ExamStatus.GRADED } }),
      this.exams.createQueryBuilder('e').where('e.status = :s AND e.createdAt > :d', { s: ExamStatus.GRADED, d: since30 }).getCount(),
      this.views.count(),
      this.contacts.count(),
      this.contacts.count({ where: { status: ContactStatus.ACCEPTED } }),
      this.contacts.count({ where: { status: ContactStatus.REJECTED } }),
      this.contacts.count({ where: { status: ContactStatus.NO_RESPONSE } }),
      this.orders.count({ where: { status: OrderStatus.PAID } }),
      this.orders.createQueryBuilder('o').select('COALESCE(SUM(o.credits),0)', 'n').where('o.status = :s', { s: OrderStatus.PAID }).getRawOne<{ n: string }>().then((r) => Number(r?.n || 0)),
      this.orders.createQueryBuilder('o').select('COALESCE(SUM(o.amountUsd),0)', 'n').where('o.status = :s', { s: OrderStatus.PAID }).getRawOne<{ n: string }>().then((r) => Number(r?.n || 0)),
      this.orders.count({ where: { status: OrderStatus.PENDING } }),
    ]);
    const [jobsOpen, jobsPending, jobsRejected, applicationsTotal, applicationsAccepted] = await Promise.all([
      this.jobsRepo.count({ where: { status: JobStatus.OPEN, reviewStatus: ReviewStatus.APPROVED } }),
      this.jobsRepo.count({ where: { reviewStatus: ReviewStatus.PENDING } }),
      this.jobsRepo.count({ where: { reviewStatus: ReviewStatus.REJECTED } }),
      this.applications.count(),
      this.applications.count({ where: { status: ApplicationStatus.ACCEPTED } }),
    ]);
    const duplicatesPending = await this.users.createQueryBuilder('u').where('u.duplicateFlags IS NOT NULL AND u.duplicateClearedAt IS NULL').getCount();
    const [juniorsPending, juniorsRejected, companiesPending, companiesRejected] = await Promise.all([
      this.juniors.createQueryBuilder('p').where('p.reviewStatus = :s AND p.photoKey IS NOT NULL AND p.githubUrl IS NOT NULL', { s: ReviewStatus.PENDING }).getCount(),
      this.juniors.count({ where: { reviewStatus: ReviewStatus.REJECTED } }),
      this.companies.createQueryBuilder('c').innerJoin('c.user', 'u').where('c.reviewStatus = :s AND u.isVerified = 1', { s: ReviewStatus.PENDING }).getCount(),
      this.companies.count({ where: { reviewStatus: ReviewStatus.REJECTED } }),
    ]);
    const responded = contactsAccepted + contactsRejected;
    const avgScore = await this.juniors.createQueryBuilder('p').select('AVG(p.score)', 'avg').where('p.score IS NOT NULL').getRawOne<{ avg: string }>();
    return {
      juniors: { total: juniors, verified: juniorsVerified, profilesComplete, evaluated: juniorsEvaluated, avgScore: Math.round(Number(avgScore?.avg || 0)) },
      companies: { total: companies, verified: companiesVerified },
      exams: { total: examsDone, last30d: exams30 },
      views,
      contacts: { sent: contactsSent, accepted: contactsAccepted, rejected: contactsRejected, noResponse: contactsNoResponse, acceptanceRate: responded ? Math.round((contactsAccepted / responded) * 100) : 0 },
      credits: { ordersPaid, sold: creditsSold, revenueUsd: revenue, pendingOrders },
      review: { juniorsPending, juniorsRejected, companiesPending, companiesRejected, jobsPending, jobsRejected, duplicatesPending },
      jobs: { open: jobsOpen, applications: applicationsTotal, accepted: applicationsAccepted },
      services: { email: this.email.isConfigured(), emailProvider: this.email.provider, emailUsage: this.email.usage(), storage: this.storage.isConfigured(), ai: this.ai.isConfigured(), aiModel: this.ai.model },
    };
  }

  async listJuniors(q?: string, page = 1, review?: string) {
    const qb = this.juniors.createQueryBuilder('p').innerJoinAndSelect('p.user', 'u').orderBy('p.createdAt', 'DESC');
    if (q) qb.where('(p.fullName LIKE :q OR u.email LIKE :q OR p.slug LIKE :q)', { q: `%${q}%` });
    if (review && Object.values(ReviewStatus).includes(review as ReviewStatus)) qb.andWhere('p.reviewStatus = :rv', { rv: review });
    const [rows, total] = await qb.skip((page - 1) * PAGE).take(PAGE).getManyAndCount();
    return {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
      items: rows.map((p) => ({ id: p.id, userId: p.userId, fullName: p.fullName, slug: p.slug, email: p.user.email, country: p.country, stack: p.stack, score: p.score, level: p.level, isPublic: p.isPublic, viewsCount: p.viewsCount, lastExamAt: p.lastExamAt, status: p.user.status, isVerified: p.user.isVerified, createdAt: p.createdAt, hasPhoto: Boolean(p.photoKey), hasCv: Boolean(p.cvKey), credits: p.credits, review: this.reviews.view(p), duplicates: this.duplicates.pending(p.user), welcomeCreditsAt: p.user.welcomeCreditsAt })),
    };
  }

  async juniorDetail(id: number) {
    const p = await this.juniors.findOne({ where: { id }, relations: { user: true } });
    if (!p) throw new NotFoundException('Junior no encontrado');
    const exams = await this.exams.find({ where: { juniorId: p.id }, order: { createdAt: 'DESC' } });
    const contacts = await this.contacts.find({ where: { juniorId: p.id }, relations: { company: true }, order: { createdAt: 'DESC' } });
    return {
      ...p,
      email: p.user.email,
      status: p.user.status,
      suspendedReason: p.user.suspendedReason,
      isVerified: p.user.isVerified,
      photoUrl: await this.storage.urlFor(p.photoKey),
      cvUrl: await this.storage.urlFor(p.cvKey),
      review: this.reviews.view(p),
      duplicates: this.duplicates.pending(p.user),
      examPolicy: {
        cooldownDays: p.examCooldownDays,
        generalCooldownDays: await this.examsService.settings.getNumber('exam.cooldownDays', this.examsService.defaultCooldownDays),
        effectiveCooldownDays: await this.examsService.cooldownDaysFor(p),
        retakeAt: p.examRetakeAt,
        nextAllowedAt: await this.examsService.nextAllowedFor(p),
      },
      exams: exams.map((e) => ({ id: e.id, status: e.status, score: e.score, level: e.level, tabSwitches: e.tabSwitches, flags: e.flags, createdAt: e.createdAt, submittedAt: e.submittedAt })),
      contacts: contacts.map((c) => ({ id: c.id, status: c.status, company: c.company.name, createdAt: c.createdAt })),
    };
  }

  async listCompanies(q?: string, page = 1, review?: string) {
    const qb = this.companies.createQueryBuilder('c').innerJoinAndSelect('c.user', 'u').orderBy('c.createdAt', 'DESC');
    if (q) qb.where('(c.name LIKE :q OR u.email LIKE :q OR c.contactName LIKE :q)', { q: `%${q}%` });
    if (review && Object.values(ReviewStatus).includes(review as ReviewStatus)) qb.andWhere('c.reviewStatus = :rv', { rv: review });
    const [rows, total] = await qb.skip((page - 1) * PAGE).take(PAGE).getManyAndCount();
    const ids = rows.map((r) => r.id);
    const counts = ids.length
      ? await this.contacts.createQueryBuilder('k').select('k.companyId', 'companyId').addSelect('COUNT(*)', 'n').where('k.companyId IN (:...ids)', { ids }).groupBy('k.companyId').getRawMany<{ companyId: number; n: string }>()
      : [];
    const byId = new Map(counts.map((c) => [Number(c.companyId), Number(c.n)]));
    return {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
      items: await Promise.all(rows.map(async (c) => ({ id: c.id, userId: c.userId, name: c.name, logoUrl: await this.storage.urlFor(c.logoKey), about: c.about, email: c.user.email, contactName: c.contactName, country: c.country, size: c.size, website: c.website, credits: c.credits, contacts: byId.get(c.id) || 0, status: c.user.status, isVerified: c.user.isVerified, createdAt: c.createdAt, lastSearch: c.lastSearch, review: this.reviews.view(c), duplicates: this.duplicates.pending(c.user), welcomeCreditsAt: c.user.welcomeCreditsAt }))),
    };
  }

  async listExams(status?: string, page = 1) {
    const qb = this.exams.createQueryBuilder('e').innerJoinAndSelect('e.junior', 'p').orderBy('e.createdAt', 'DESC');
    if (status) qb.where('e.status = :status', { status });
    const [rows, total] = await qb.skip((page - 1) * PAGE).take(PAGE).getManyAndCount();
    return {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
      items: rows.map((e) => ({ id: e.id, status: e.status, score: e.score, level: e.level, tabSwitches: e.tabSwitches, flags: e.flags, createdAt: e.createdAt, submittedAt: e.submittedAt, error: e.error, junior: { id: e.junior.id, fullName: e.junior.fullName, slug: e.junior.slug } })),
    };
  }

  async examDetail(id: number) {
    const exam = await this.exams.findOne({ where: { id }, relations: { answers: true, junior: { user: true } } });
    if (!exam) throw new NotFoundException('Examen no encontrado');
    exam.answers.sort((a, b) => a.idx - b.idx);
    const detail = this.examsService.detail(exam);
    return { ...detail, junior: { id: exam.junior.id, fullName: exam.junior.fullName, slug: exam.junior.slug, email: exam.junior.user.email, stack: exam.junior.stack } };
  }

  // ───────────── Cuentas repetidas ─────────────

  async checkDuplicates(userId: number) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (user.duplicateClearedAt) await this.users.update({ id: userId }, { duplicateClearedAt: null });
    const flags = await this.duplicates.refresh(userId);
    return { duplicates: flags };
  }

  /** El admin confirma que no es una cuenta repetida: se regala la bienvenida (si no la tuvo) y el perfil vuelve a la cola de la IA. */
  async clearDuplicates(userId: number) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    await this.users.update({ id: userId }, { duplicateClearedAt: new Date() });
    const welcome = user.isVerified ? await this.ledgerService.grantWelcome(user) : 0;
    if (user.role === UserRole.JUNIOR) {
      const p = await this.juniors.findOne({ where: { userId } });
      if (p) await this.reviews.queueJunior(p.id);
    } else if (user.role === UserRole.COMPANY) {
      const c = await this.companies.findOne({ where: { userId } });
      if (c) await this.reviews.queueCompany(c.id);
    }
    return { ok: true, welcomeCredits: welcome };
  }

  async setSuspended(userId: number, suspended: boolean, reason?: string) {
    const user = await this.users.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (user.role === UserRole.ADMIN) throw new NotFoundException('No puedes suspender a un administrador');
    user.status = suspended ? UserStatus.SUSPENDED : UserStatus.ACTIVE;
    user.suspendedReason = suspended ? reason?.trim() || null : null;
    await this.users.save(user);
    return { id: user.id, status: user.status, suspendedReason: user.suspendedReason };
  }

  /** Permite repetir el examen antes de los 30 días (borra la fecha del último examen). */
  examRetakes(status?: string) {
    return this.examsService.allRetakeOrders(status);
  }

  /** Permite repetir ahora mismo: cierra un examen en curso y fija la excepción a este momento. */
  async allowRetake(juniorId: number) {
    const p = await this.juniors.findOneBy({ id: juniorId });
    if (!p) throw new NotFoundException('Junior no encontrado');
    await this.exams.update({ juniorId, status: ExamStatus.IN_PROGRESS }, { status: ExamStatus.EXPIRED });
    p.examRetakeAt = new Date();
    await this.juniors.save(p);
    return { ok: true, message: `${p.fullName} ya puede presentar el examen de nuevo` };
  }

  /** Espera propia del junior (días) y/o fecha puntual desde la que puede repetir. */
  async setExamPolicy(juniorId: number, dto: { cooldownDays?: number | null; retakeAt?: string | null }) {
    const p = await this.juniors.findOneBy({ id: juniorId });
    if (!p) throw new NotFoundException('Junior no encontrado');
    if (dto.cooldownDays !== undefined) p.examCooldownDays = dto.cooldownDays;
    if (dto.retakeAt !== undefined) p.examRetakeAt = dto.retakeAt ? new Date(dto.retakeAt) : null;
    await this.juniors.save(p);
    const next = await this.examsService.nextAllowedFor(p);
    return { ok: true, message: next && next > new Date() ? `Podrá repetir a partir del ${next.toLocaleDateString('es')}` : 'Ya puede repetir el examen', nextAllowedAt: next };
  }

  async verifyUser(userId: number) {
    await this.users.update({ id: userId }, { isVerified: true, verificationToken: null, verificationExpires: null });
    return { ok: true };
  }

  /**
   * Elimina por completo una cuenta (junior o empresa) con todo lo asociado:
   * perfil, exámenes y respuestas, contactos, pedidos, movimientos de créditos, guardados, vistas
   * y los archivos (foto, CV). No se puede eliminar a un administrador.
   */
  async deleteUser(userId: number, actingAdminId: number) {
    const user = await this.users.findOne({ where: { id: userId }, relations: { junior: true, company: true } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (user.role === UserRole.ADMIN || user.id === actingAdminId) throw new ForbiddenException('No se puede eliminar una cuenta de administrador');

    const keys: (string | null)[] = [];
    const label = user.junior?.fullName || user.company?.name || user.email;

    await this.dataSource.transaction(async (m) => {
      if (user.junior) {
        const j = user.junior;
        keys.push(j.photoKey, j.cvKey);
        await m.delete(SavedCandidate, { juniorId: j.id });
        await m.delete(ProfileView, { profileId: j.id });
      }
      if (user.company) {
        const c = user.company;
        keys.push(c.logoKey);
        await m.delete(SavedCandidate, { companyId: c.id });
        await m.delete(ProfileView, { companyId: c.id });
        await m.delete(CreditTransaction, { companyId: c.id });
      }
      await m.update(AiUsage, { userId: user.id }, { userId: null });
      // users → junior_profiles / companies → exams, exam_answers, contacts, credit_orders se borran en cascada.
      await m.delete(User, { id: user.id });
    });

    // Archivos: fuera de la transacción y sin bloquear si alguno falla.
    await Promise.all(keys.filter(Boolean).map((k) => this.storage.delete(k)));
    return { ok: true, message: `Cuenta de ${label} eliminada` };
  }
}
