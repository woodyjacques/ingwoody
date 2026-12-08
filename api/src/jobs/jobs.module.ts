import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Job } from './entities/job.entity';
import { JobApplication } from './entities/job-application.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { CompaniesModule } from '../companies/companies.module';
import { JuniorsModule } from '../juniors/juniors.module';
import { ContactsModule } from '../contacts/contacts.module';

@Module({
  imports: [TypeOrmModule.forFeature([Job, JobApplication, JuniorProfile, Contact]), CompaniesModule, JuniorsModule, ContactsModule],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService, TypeOrmModule],
})
export class JobsModule {}
