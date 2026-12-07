import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { Exam, ExamStatus } from '../exams/entities/exam.entity';
import { Contact, ContactStatus } from '../contacts/entities/contact.entity';
import { CreditOrder, OrderStatus } from '../credits/entities/credit-order.entity';
import { ProfileView } from '../juniors/entities/profile-view.entity';
import { ExamsService } from '../exams/exams.service';
import { StorageService } from '../storage/storage.service';
import { AiService } from '../ai/ai.service';
import { EmailService } from '../email/email.service';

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
    private readonly examsService: ExamsService,
    private readonly storage: StorageService,
    private readonly ai: AiService,
    private readonly email: EmailService,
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
    const responded = contactsAccepted + contactsRejected;
    const avgScore = await this.juniors.createQueryBuilder('p').select('AVG(p.score)', 'avg').where('p.score IS NOT NULL').getRawOne<{ avg: string }>();
    return {
      juniors: { total: juniors, verified: juniorsVerified, profilesComplete, evaluated: juniorsEvaluated, avgScore: Math.round(Number(avgScore?.avg || 0)) },
      companies: { total: companies, verified: companiesVerified },
      exams: { total: examsDone, last30d: exams30 },
      views,
      contacts: { sent: contactsSent, accepted: contactsAccepted, rejected: contactsRejected, noResponse: contactsNoResponse, acceptanceRate: responded ? Math.round((contactsAccepted / responded) * 100) : 0 },
      credits: { ordersPaid, sold: creditsSold, revenueUsd: revenue, pendingOrders },
      services: { email: this.email.isConfigured(), storage: this.storage.isConfigured(), ai: this.ai.isConfigured(), aiModel: this.ai.model },
    };
  }

  async listJuniors(q?: string, page = 1) {
    const qb = this.juniors.createQueryBuilder('p').innerJoinAndSelect('p.user', 'u').orderBy('p.createdAt', 'DESC');
    if (q) qb.where('p.fullName LIKE :q OR u.email LIKE :q OR p.slug LIKE :q', { q: `%${q}%` });
    const [rows, total] = await qb.skip((page - 1) * PAGE).take(PAGE).getManyAndCount();
    return {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
      items: rows.map((p) => ({ id: p.id, userId: p.userId, fullName: p.fullName, slug: p.slug, email: p.user.email, country: p.country, stack: p.stack, score: p.score, level: p.level, isPublic: p.isPublic, viewsCount: p.viewsCount, lastExamAt: p.lastExamAt, status: p.user.status, isVerified: p.user.isVerified, createdAt: p.createdAt, hasPhoto: Boolean(p.photoKey), hasCv: Boolean(p.cvKey) })),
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
      clipUrl: await this.storage.urlFor(p.highlightClipKey),
      exams: exams.map((e) => ({ id: e.id, status: e.status, score: e.score, level: e.level, tabSwitches: e.tabSwitches, flags: e.flags, createdAt: e.createdAt, submittedAt: e.submittedAt })),
      contacts: contacts.map((c) => ({ id: c.id, status: c.status, company: c.company.name, createdAt: c.createdAt })),
    };
  }

  async listCompanies(q?: string, page = 1) {
    const qb = this.companies.createQueryBuilder('c').innerJoinAndSelect('c.user', 'u').orderBy('c.createdAt', 'DESC');
    if (q) qb.where('c.name LIKE :q OR u.email LIKE :q OR c.contactName LIKE :q', { q: `%${q}%` });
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
      items: rows.map((c) => ({ id: c.id, userId: c.userId, name: c.name, email: c.user.email, contactName: c.contactName, country: c.country, size: c.size, website: c.website, credits: c.credits, contacts: byId.get(c.id) || 0, status: c.user.status, isVerified: c.user.isVerified, createdAt: c.createdAt, lastSearch: c.lastSearch })),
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
    const detail = await this.examsService.detail(exam, true);
    return { ...detail, junior: { id: exam.junior.id, fullName: exam.junior.fullName, slug: exam.junior.slug, email: exam.junior.user.email, stack: exam.junior.stack } };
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
  async allowRetake(juniorId: number) {
    const p = await this.juniors.findOneBy({ id: juniorId });
    if (!p) throw new NotFoundException('Junior no encontrado');
    await this.exams.update({ juniorId, status: ExamStatus.IN_PROGRESS }, { status: ExamStatus.EXPIRED });
    p.lastExamAt = null;
    await this.juniors.save(p);
    return { ok: true, message: `${p.fullName} ya puede presentar el examen de nuevo` };
  }

  async verifyUser(userId: number) {
    await this.users.update({ id: userId }, { isVerified: true, verificationToken: null, verificationExpires: null });
    return { ok: true };
  }
}
