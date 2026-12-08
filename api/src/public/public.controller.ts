import { Controller, Get, Ip, Param, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Throttle } from '@nestjs/throttler';
import { JuniorsService } from '../juniors/juniors.service';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { ReviewStatus } from '../reviews/review.types';
import { JobsService } from '../jobs/jobs.service';
import { Contact, ContactStatus } from '../contacts/entities/contact.entity';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt.guard';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User } from '../users/entities/user.entity';
import { SettingsService } from '../settings/settings.service';
import { StorageService } from '../storage/storage.service';
import { LEVEL_LABEL } from '../juniors/entities/junior-profile.entity';
import { stackLabel } from '../common/constants/stack';

const SHOWCASE_TTL_MS = 60_000;
const SHOWCASE_MAX = 16;

@ApiTags('public')
@Controller('public')
export class PublicController {
  constructor(
    private readonly juniors: JuniorsService,
    private readonly settings: SettingsService,
    @InjectRepository(JuniorProfile) private readonly profiles: Repository<JuniorProfile>,
    @InjectRepository(Company) private readonly companies: Repository<Company>,
    @InjectRepository(Contact) private readonly contacts: Repository<Contact>,
    private readonly storage: StorageService,
    private readonly jobs: JobsService,
  ) {}

  private showcaseCache: { at: number; data: unknown } | null = null;

  /** Portada: juniors evaluados con perfil público y empresas verificadas, para los carruseles. */
  @Get('showcase')
  async showcase() {
    if (this.showcaseCache && Date.now() - this.showcaseCache.at < SHOWCASE_TTL_MS) return this.showcaseCache.data;
    const [juniors, companies] = await Promise.all([
      this.profiles
        .createQueryBuilder('p')
        .innerJoin('p.user', 'u')
        .addSelect('CASE WHEN p.photoKey IS NULL THEN 1 ELSE 0 END', 'nophoto')
        .where('p.isPublic = 1 AND p.score IS NOT NULL AND u.isVerified = 1 AND u.status = :st AND p.reviewStatus = :rv', { st: 'active', rv: ReviewStatus.APPROVED })
        .orderBy('nophoto', 'ASC')
        .addOrderBy('p.score', 'DESC')
        .addOrderBy('p.lastExamAt', 'DESC')
        .take(SHOWCASE_MAX)
        .getMany(),
      this.companies
        .createQueryBuilder('c')
        .innerJoin('c.user', 'u')
        .addSelect('CASE WHEN c.logoKey IS NULL THEN 1 ELSE 0 END', 'nologo')
        .where('u.isVerified = 1 AND u.status = :st AND c.reviewStatus = :rv', { st: 'active', rv: ReviewStatus.APPROVED })
        .orderBy('nologo', 'ASC')
        .addOrderBy('c.createdAt', 'DESC')
        .take(SHOWCASE_MAX)
        .getMany(),
    ]);
    const data = {
      juniors: await Promise.all(juniors.map(async (p) => ({
        slug: p.slug,
        fullName: p.fullName,
        photoUrl: await this.storage.urlFor(p.photoKey),
        country: p.country,
        score: p.score,
        level: p.level,
        levelLabel: p.level ? LEVEL_LABEL[p.level] : null,
        stackLabels: (p.stack || []).slice(0, 3).map(stackLabel),
      }))),
      companies: await Promise.all(companies.map(async (c) => ({
        name: c.name,
        logoUrl: await this.storage.urlFor(c.logoKey),
        country: c.country,
        website: c.website,
      }))),
    };
    this.showcaseCache = { at: Date.now(), data };
    return data;
  }

  /** Contadores de la portada. */
  @Get('stats')
  async stats() {
    const [juniorsEvaluated, companies, contactsAccepted, jobsOpen] = await Promise.all([
      this.profiles.createQueryBuilder('p').where('p.score IS NOT NULL').getCount(),
      this.companies.createQueryBuilder('c').innerJoin('c.user', 'u').where('u.isVerified = 1').getCount(),
      this.contacts.count({ where: { status: ContactStatus.ACCEPTED } }),
      this.jobs.countOpen(),
    ]);
    return { juniorsEvaluated, companies, contactsAccepted, jobsOpen, announcement: await this.settings.get('site.announcement') };
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  @Get('juniors/:slug')
  profile(@Param('slug') slug: string, @GetUser() viewer: User | null, @Ip() ip: string) {
    return this.juniors.publicProfile(slug, viewer, ip);
  }
}
