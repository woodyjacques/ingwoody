import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Company, SearchFilters } from './entities/company.entity';
import { SavedCandidate } from './entities/saved-candidate.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { JuniorsService, PublicJunior } from '../juniors/juniors.service';
import { UpdateCompanyDto, SearchQueryDto } from './dto/company.dto';
import { Contact, ContactStatus } from '../contacts/entities/contact.entity';
import { StorageService } from '../storage/storage.service';
import { sniffImage } from '../common/utils/files';
import { ProfileReviewService } from '../reviews/profile-review.service';
import { ReviewStatus } from '../reviews/review.types';

const LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const LOGO_MAX = 2 * 1024 * 1024;

const PAGE_SIZE = 12;

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company) private readonly repo: Repository<Company>,
    @InjectRepository(SavedCandidate) private readonly saved: Repository<SavedCandidate>,
    @InjectRepository(JuniorProfile) private readonly juniorsRepo: Repository<JuniorProfile>,
    @InjectRepository(Contact) private readonly contacts: Repository<Contact>,
    private readonly juniors: JuniorsService,
    private readonly storage: StorageService,
    private readonly reviews: ProfileReviewService,
  ) {}

  async byUserId(userId: number): Promise<Company> {
    const c = await this.repo.findOne({ where: { userId } });
    if (!c) throw new NotFoundException('Empresa no encontrada');
    return c;
  }

  async byId(id: number): Promise<Company> {
    const c = await this.repo.findOne({ where: { id }, relations: { user: true } });
    if (!c) throw new NotFoundException('Empresa no encontrada');
    return c;
  }

  async me(userId: number) {
    const c = await this.byUserId(userId);
    const [contacts, accepted, pending, savedCount] = await Promise.all([
      this.contacts.count({ where: { companyId: c.id } }),
      this.contacts.count({ where: { companyId: c.id, status: ContactStatus.ACCEPTED } }),
      this.contacts.count({ where: { companyId: c.id, status: ContactStatus.SENT } }),
      this.saved.count({ where: { companyId: c.id } }),
    ]);
    return { ...c, logoUrl: await this.storage.urlFor(c.logoKey), storageReady: this.storage.isConfigured(), review: this.reviews.view(c), stats: { contacts, accepted, pending, saved: savedCount } };
  }

  /** Lanza si la empresa aún no fue aprobada (buscar, contactar y comprar créditos requieren aprobación). */
  assertApproved(c: Company) {
    if (c.reviewStatus === ReviewStatus.APPROVED) return;
    const v = this.reviews.view(c);
    throw new ForbiddenException(c.reviewStatus === ReviewStatus.REJECTED ? `Tu empresa no fue aprobada todavía. ${v.note || ''}`.trim() : `Tu empresa está en revisión. ${v.note || ''}`.trim());
  }

  /** Logo público de una empresa (null si no subió). */
  logoUrl(c: Pick<Company, 'logoKey'>): Promise<string | null> {
    return this.storage.urlFor(c.logoKey);
  }

  async uploadLogo(userId: number, file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('Adjunta una imagen');
    const real = sniffImage(file.buffer);
    if (!LOGO_TYPES.includes(file.mimetype) || !real) throw new BadRequestException('El logo debe ser JPG, PNG o WebP');
    if (file.size > LOGO_MAX) throw new BadRequestException('El logo no puede pesar más de 2 MB');
    const c = await this.byUserId(userId);
    const ext = real === 'image/png' ? 'png' : real === 'image/webp' ? 'webp' : 'jpg';
    const key = await this.storage.upload(this.storage.key('logos', userId, ext), file.buffer, real);
    await this.storage.delete(c.logoKey);
    c.logoKey = key;
    await this.repo.save(c);
    this.reviews.queueCompany(c.id);
    return { logoKey: key, logoUrl: await this.storage.urlFor(key) };
  }

  async removeLogo(userId: number) {
    const c = await this.byUserId(userId);
    await this.storage.delete(c.logoKey);
    c.logoKey = null;
    await this.repo.save(c);
    this.reviews.queueCompany(c.id);
    return { logoKey: null, logoUrl: null };
  }

  async update(userId: number, dto: UpdateCompanyDto) {
    const c = await this.byUserId(userId);
    if (dto.name !== undefined) c.name = dto.name.trim();
    if (dto.country !== undefined) c.country = dto.country.trim();
    if (dto.website !== undefined) c.website = dto.website?.trim() || null;
    if (dto.size !== undefined) c.size = dto.size;
    if (dto.contactName !== undefined) c.contactName = dto.contactName.trim();
    if (dto.about !== undefined) c.about = dto.about?.trim() || null;
    await this.repo.save(c);
    this.reviews.queueCompany(c.id);
    return this.me(userId);
  }

  // ───────────── Búsqueda ─────────────

  parseFilters(q: SearchQueryDto): SearchFilters {
    const stack = (q.stack || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 10);
    return { stack: stack.length ? stack : undefined, level: q.level || undefined, country: q.country?.trim() || undefined };
  }

  /** Juniors públicos, activos, evaluados y aprobados por la revisión, ordenados por puntaje. Nunca expone correo. */
  async search(filters: SearchFilters & { q?: string }, page = 1, limit = PAGE_SIZE, excludeIds: number[] = []) {
    const qb = this.juniorsRepo
      .createQueryBuilder('p')
      .innerJoin('p.user', 'u')
      .where('p.isPublic = 1 AND u.status = :st AND u.isVerified = 1 AND p.score IS NOT NULL AND p.reviewStatus = :rv', { st: 'active', rv: ReviewStatus.APPROVED });
    if (filters.level) qb.andWhere('p.level = :level', { level: filters.level });
    if (filters.country) qb.andWhere('p.country = :country', { country: filters.country });
    if (filters.q) qb.andWhere('p.fullName LIKE :q', { q: `%${filters.q}%` });
    if (filters.stack?.length) {
      // stack es JSON ["react","nestjs"]: coincide si tiene CUALQUIERA de las tecnologías pedidas.
      qb.andWhere(
        new Brackets((w) => {
          filters.stack!.forEach((s, i) => w.orWhere(`p.stack LIKE :s${i}`, { [`s${i}`]: `%"${s.replace(/[%_"]/g, '')}"%` }));
        }),
      );
    }
    if (excludeIds.length) qb.andWhere('p.id NOT IN (:...ex)', { ex: excludeIds });
    const total = await qb.getCount();
    const rows = await qb.orderBy('p.score', 'DESC').addOrderBy('p.lastExamAt', 'DESC').skip((page - 1) * limit).take(limit).getMany();
    const items: PublicJunior[] = await Promise.all(rows.map((r) => this.juniors.toPublic(r)));
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async searchFor(userId: number, q: SearchQueryDto) {
    const c = await this.byUserId(userId);
    this.assertApproved(c);
    const filters = this.parseFilters(q);
    const page = Math.max(1, Number(q.page) || 1);
    const res = await this.search({ ...filters, q: q.q?.trim() }, page);
    if (filters.stack || filters.level || filters.country) {
      c.lastSearch = filters;
      await this.repo.update({ id: c.id }, { lastSearch: filters });
    }
    const savedIds = new Set((await this.saved.find({ where: { companyId: c.id } })).map((s) => s.juniorId));
    const contacted = await this.contacts.find({ where: { companyId: c.id }, select: { juniorId: true, status: true } });
    const contactMap = new Map(contacted.map((x) => [x.juniorId, x.status]));
    return { ...res, items: res.items.map((j) => ({ ...j, saved: savedIds.has(j.id), contactStatus: contactMap.get(j.id) ?? null })) };
  }

  /** Para el correo de "0 créditos": candidatos que encajan con la última búsqueda, sin los ya contactados. */
  async suggestionsFor(company: Company, n = 3) {
    const contacted = (await this.contacts.find({ where: { companyId: company.id }, select: { juniorId: true } })).map((c) => c.juniorId);
    const base = company.lastSearch || {};
    let res = await this.search(base, 1, n, contacted);
    if (!res.items.length && (base.stack || base.level || base.country)) res = await this.search({}, 1, n, contacted);
    return res.items;
  }

  // ───────────── Guardados ─────────────

  async listSaved(userId: number) {
    const c = await this.byUserId(userId);
    const rows = await this.saved.find({ where: { companyId: c.id }, order: { createdAt: 'DESC' } });
    if (!rows.length) return [];
    const profiles = await this.juniorsRepo.find({ where: rows.map((r) => ({ id: r.juniorId })) });
    const byId = new Map(profiles.map((p) => [p.id, p]));
    const items = await Promise.all(rows.filter((r) => byId.has(r.juniorId)).map((r) => this.juniors.toPublic(byId.get(r.juniorId)!)));
    return items.map((j) => ({ ...j, saved: true }));
  }

  async save(userId: number, juniorId: number) {
    const c = await this.byUserId(userId);
    const exists = await this.juniorsRepo.exists({ where: { id: juniorId } });
    if (!exists) throw new NotFoundException('Candidato no encontrado');
    await this.saved.upsert({ companyId: c.id, juniorId }, ['companyId', 'juniorId']);
    return { saved: true };
  }

  async unsave(userId: number, juniorId: number) {
    const c = await this.byUserId(userId);
    await this.saved.delete({ companyId: c.id, juniorId });
    return { saved: false };
  }

  countries(): Promise<string[]> {
    return this.juniorsRepo
      .createQueryBuilder('p')
      .select('DISTINCT p.country', 'country')
      .where('p.isPublic = 1 AND p.score IS NOT NULL AND p.reviewStatus = :rv', { rv: ReviewStatus.APPROVED })
      .orderBy('p.country', 'ASC')
      .getRawMany<{ country: string }>()
      .then((r) => r.map((x) => x.country));
  }
}
