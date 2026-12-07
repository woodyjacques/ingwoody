import { Controller, Get, Ip, Param, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Throttle } from '@nestjs/throttler';
import { JuniorsService } from '../juniors/juniors.service';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { Contact, ContactStatus } from '../contacts/entities/contact.entity';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt.guard';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User } from '../users/entities/user.entity';
import { SettingsService } from '../settings/settings.service';

@ApiTags('public')
@Controller('public')
export class PublicController {
  constructor(
    private readonly juniors: JuniorsService,
    private readonly settings: SettingsService,
    @InjectRepository(JuniorProfile) private readonly profiles: Repository<JuniorProfile>,
    @InjectRepository(Company) private readonly companies: Repository<Company>,
    @InjectRepository(Contact) private readonly contacts: Repository<Contact>,
  ) {}

  /** Contadores de la portada. */
  @Get('stats')
  async stats() {
    const [juniorsEvaluated, companies, contactsAccepted] = await Promise.all([
      this.profiles.createQueryBuilder('p').where('p.score IS NOT NULL').getCount(),
      this.companies.createQueryBuilder('c').innerJoin('c.user', 'u').where('u.isVerified = 1').getCount(),
      this.contacts.count({ where: { status: ContactStatus.ACCEPTED } }),
    ]);
    return { juniorsEvaluated, companies, contactsAccepted, announcement: await this.settings.get('site.announcement') };
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  @Get('juniors/:slug')
  profile(@Param('slug') slug: string, @GetUser() viewer: User | null, @Ip() ip: string) {
    return this.juniors.publicProfile(slug, viewer, ip);
  }
}
