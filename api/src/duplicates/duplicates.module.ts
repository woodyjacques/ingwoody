import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { DuplicatesService } from './duplicates.service';

/** Global: lo usan el registro, la revisión de perfiles y el admin. */
@Global()
@Module({ imports: [TypeOrmModule.forFeature([User, JuniorProfile, Company])], providers: [DuplicatesService], exports: [DuplicatesService] })
export class DuplicatesModule {}
