import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PublicController } from './public.controller';
import { JuniorsModule } from '../juniors/juniors.module';
import { JobsModule } from '../jobs/jobs.module';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { Contact } from '../contacts/entities/contact.entity';

@Module({
  imports: [TypeOrmModule.forFeature([JuniorProfile, Company, Contact]), JuniorsModule, JobsModule],
  controllers: [PublicController],
})
export class PublicModule {}
