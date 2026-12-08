import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Contact, ContactStatus } from './entities/contact.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { CompaniesService } from '../companies/companies.service';
import { JuniorsService } from '../juniors/juniors.service';
import { CreditsService } from '../credits/credits.service';
import { ReviewStatus } from '../reviews/review.types';
import { CreditReason } from '../credits/entities/credit-transaction.entity';
import { EmailService } from '../email/email.service';
import { SettingsService } from '../settings/settings.service';
import { UserStatus } from '../users/entities/user.entity';
import { addHours, randomToken } from '../common/utils/text';

@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);
  readonly responseHours = Number(process.env.CONTACT_RESPONSE_HOURS) || 48;
  readonly reminderHours = Number(process.env.CONTACT_REMINDER_HOURS) || 24;

  constructor(
    @InjectRepository(Contact) private readonly repo: Repository<Contact>,
    @InjectRepository(JuniorProfile) private readonly juniorsRepo: Repository<JuniorProfile>,
    @InjectRepository(Company) private readonly companiesRepo: Repository<Company>,
    private readonly companies: CompaniesService,
    private readonly juniors: JuniorsService,
    private readonly credits: CreditsService,
    private readonly email: EmailService,
    private readonly settings: SettingsService,
  ) {}

  // ───────────── Empresa → junior ─────────────

  async create(userId: number, juniorId: number, message: string) {
    const company = await this.companies.byUserId(userId);
    this.companies.assertApproved(company);
    const junior = await this.juniorsRepo.findOne({ where: { id: juniorId }, relations: { user: true } });
    if (!junior || !junior.isPublic || junior.user.status !== UserStatus.ACTIVE || junior.reviewStatus !== ReviewStatus.APPROVED) throw new NotFoundException('Este candidato no está disponible');
    if (junior.score === null) throw new BadRequestException('Este candidato todavía no presentó el examen');
    const open = await this.repo.findOne({ where: { companyId: company.id, juniorId, status: ContactStatus.SENT } });
    if (open) throw new BadRequestException('Ya tienes un contacto pendiente con este candidato. Espera su respuesta.');
    if (company.credits < 1) throw new ForbiddenException('No tienes créditos suficientes. Compra un paquete para contactar.');

    const contact = this.repo.create({
      companyId: company.id,
      juniorId,
      message: message.trim(),
      status: ContactStatus.SENT,
      token: randomToken(),
      expiresAt: addHours(new Date(), this.responseHours),
    });
    await this.repo.save(contact);
    const balance = await this.credits.adjust({ companyId: company.id }, -1, CreditReason.CONTACT, contact.id, `Contacto a ${junior.fullName}`);

    this.email.sendContactToJunior(junior.user.email, junior.fullName, company.name, contact.message, contact.token).catch(() => undefined);

    if (balance === 0) this.zeroCredits(company).catch((e) => this.logger.warn(`Correo 0 créditos: ${e?.message}`));

    return { contact: await this.viewForCompany(contact), credits: balance, message: await this.settings.get('contact.autoreply') };
  }

  /**
   * Contacto que nace aceptado: la empresa acepta la postulación de un junior a una vacante.
   * No cuesta crédito a la empresa (el junior ya pagó el suyo al postularse); ambos reciben el correo del otro.
   */
  async createAccepted(company: Company, junior: JuniorProfile, message: string) {
    if (!junior.user) throw new NotFoundException('Este candidato no está disponible');
    const now = new Date();
    const contact = await this.repo.save(this.repo.create({ companyId: company.id, juniorId: junior.id, message: message.trim(), status: ContactStatus.ACCEPTED, token: randomToken(), expiresAt: now, respondedAt: now }));
    const companyEmail = company.user?.email;
    if (companyEmail) this.email.sendContactAccepted(companyEmail, company.contactName, junior.user.email, junior.fullName, junior.slug, contact.message).catch(() => undefined);
    return { contact, balance: company.credits };
  }

  private async zeroCredits(company: Company) {
    const fresh = await this.companies.byId(company.id);
    if (fresh.zeroCreditsEmailAt && Date.now() - fresh.zeroCreditsEmailAt.getTime() < 7 * 86_400_000) return;
    const candidates = await this.companies.suggestionsFor(fresh, 3);
    if (!candidates.length) return;
    await this.email.sendZeroCredits(fresh.user.email, fresh.contactName, candidates.map((c) => ({ fullName: c.fullName, slug: c.slug, country: c.country, stack: c.stackLabels, score: c.score, level: c.level as any })));
    await this.companiesRepo.update({ id: fresh.id }, { zeroCreditsEmailAt: new Date() });
  }

  async listForCompany(userId: number) {
    const company = await this.companies.byUserId(userId);
    const list = await this.repo.find({ where: { companyId: company.id }, relations: { junior: { user: true } }, order: { createdAt: 'DESC' } });
    return Promise.all(list.map((c) => this.viewForCompany(c)));
  }

  private async viewForCompany(c: Contact) {
    const junior = c.junior || (await this.juniorsRepo.findOne({ where: { id: c.juniorId }, relations: { user: true } }));
    const pub = junior ? await this.juniors.toPublic(junior) : null;
    return {
      id: c.id,
      status: c.status,
      message: c.message,
      createdAt: c.createdAt,
      expiresAt: c.expiresAt,
      respondedAt: c.respondedAt,
      refunded: c.refunded,
      junior: pub ? { id: pub.id, fullName: pub.fullName, slug: pub.slug, photoUrl: pub.photoUrl, country: pub.country, score: pub.score, levelLabel: pub.levelLabel, stackLabels: pub.stackLabels } : null,
      // El correo del junior solo se comparte si aceptó.
      juniorEmail: c.status === ContactStatus.ACCEPTED ? junior?.user?.email ?? null : null,
    };
  }

  // ───────────── Junior ─────────────

  async listForJunior(userId: number) {
    const base = await this.listForJuniorRaw(userId);
    return Promise.all(base.map(async (v) => ({ ...v, company: { ...v.company, logoUrl: await this.companies.logoUrl({ logoKey: v.company.logoKey }) } })));
  }

  private async listForJuniorRaw(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const list = await this.repo.find({ where: { juniorId: p.id }, relations: { company: { user: true } }, order: { createdAt: 'DESC' } });
    return list.map((c) => this.viewForJunior(c));
  }

  private viewForJunior(c: Contact) {
    return {
      id: c.id,
      token: c.status === ContactStatus.SENT ? c.token : undefined,
      status: c.status,
      message: c.message,
      createdAt: c.createdAt,
      expiresAt: c.expiresAt,
      respondedAt: c.respondedAt,
      company: { id: c.company.id, name: c.company.name, country: c.company.country, website: c.company.website, size: c.company.size, contactName: c.company.contactName, about: c.company.about, logoKey: c.company.logoKey },
      companyEmail: c.status === ContactStatus.ACCEPTED ? c.company.user?.email ?? null : null,
    };
  }

  /** Vista pública por token (los botones del correo llegan sin sesión). */
  async byToken(token: string) {
    const c = await this.repo.findOne({ where: { token }, relations: { company: { user: true }, junior: true } });
    if (!c) throw new NotFoundException('Este enlace no es válido');
    return { ...this.viewForJunior(c), juniorName: c.junior.fullName, expired: c.status === ContactStatus.SENT && c.expiresAt < new Date() };
  }

  async respond(token: string, action: 'aceptar' | 'rechazar') {
    const c = await this.repo.findOne({ where: { token }, relations: { company: { user: true }, junior: { user: true } } });
    if (!c) throw new NotFoundException('Este enlace no es válido');
    if (c.status !== ContactStatus.SENT) return { status: c.status, already: true };
    if (c.expiresAt < new Date()) {
      await this.expire(c);
      throw new BadRequestException('Este contacto ya se cerró porque pasaron 48 horas sin respuesta.');
    }
    c.status = action === 'aceptar' ? ContactStatus.ACCEPTED : ContactStatus.REJECTED;
    c.respondedAt = new Date();
    await this.repo.save(c);
    const companyEmail = c.company.user.email;
    if (c.status === ContactStatus.ACCEPTED) {
      await this.email.sendContactAccepted(companyEmail, c.company.contactName, c.junior.user.email, c.junior.fullName, c.junior.slug, c.message);
    } else {
      await this.email.sendContactRejected(companyEmail, c.company.contactName, c.junior.fullName);
    }
    return { status: c.status, already: false, companyEmail: c.status === ContactStatus.ACCEPTED ? companyEmail : null };
  }

  // ───────────── Tareas automáticas ─────────────

  private async expire(c: Contact) {
    c.status = ContactStatus.NO_RESPONSE;
    c.respondedAt = null;
    if (!c.refunded) {
      const balance = await this.credits.adjust({ companyId: c.companyId }, 1, CreditReason.REFUND, c.id, 'Sin respuesta en 48 h');
      c.refunded = true;
      await this.repo.save(c);
      const company = c.company?.user ? c.company : await this.companies.byId(c.companyId);
      const junior = c.junior || (await this.juniorsRepo.findOneBy({ id: c.juniorId }));
      await this.email.sendContactNoResponse(company.user.email, company.contactName, junior?.fullName || 'El candidato', balance);
    } else {
      await this.repo.save(c);
    }
  }

  /** Cada 15 minutos: recordatorio a las 24 h y cierre con devolución a las 48 h. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async tick() {
    const now = new Date();
    const expired = await this.repo.find({ where: { status: ContactStatus.SENT, expiresAt: LessThan(now) }, relations: { company: { user: true }, junior: true }, take: 50 });
    for (const c of expired) {
      try {
        await this.expire(c);
        this.logger.log(`Contacto ${c.id} cerrado sin respuesta; crédito devuelto a la empresa ${c.companyId}`);
      } catch (e: any) {
        this.logger.error(`Cierre de contacto ${c.id} falló: ${e?.message}`);
      }
    }
    const remindBefore = addHours(now, -this.reminderHours);
    const toRemind = await this.repo.find({ where: { status: ContactStatus.SENT, reminderSentAt: IsNull(), createdAt: LessThan(remindBefore) }, relations: { company: true, junior: { user: true } }, take: 50 });
    for (const c of toRemind) {
      const hoursLeft = Math.max(1, Math.round((c.expiresAt.getTime() - now.getTime()) / 3_600_000));
      await this.email.sendContactReminder(c.junior.user.email, c.junior.fullName, c.company.name, c.token, hoursLeft);
      c.reminderSentAt = now;
      await this.repo.save(c);
    }
  }

  // ───────────── Admin ─────────────

  async all(status?: string) {
    const where = status ? { status: status as ContactStatus } : {};
    const list = await this.repo.find({ where, relations: { company: true, junior: true }, order: { createdAt: 'DESC' }, take: 200 });
    return list.map((c) => ({ id: c.id, status: c.status, createdAt: c.createdAt, expiresAt: c.expiresAt, respondedAt: c.respondedAt, refunded: c.refunded, company: { id: c.company.id, name: c.company.name }, junior: { id: c.junior.id, fullName: c.junior.fullName, slug: c.junior.slug } }));
  }
}
