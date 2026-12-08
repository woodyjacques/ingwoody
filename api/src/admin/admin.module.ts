import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User } from '../users/entities/user.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { ProfileView } from '../juniors/entities/profile-view.entity';
import { Company } from '../companies/entities/company.entity';
import { Exam } from '../exams/entities/exam.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { CreditOrder } from '../credits/entities/credit-order.entity';
import { CreditTransaction } from '../credits/entities/credit-transaction.entity';
import { SavedCandidate } from '../companies/entities/saved-candidate.entity';
import { AiUsage } from '../ai/entities/ai-usage.entity';
import { ExamAnswer } from '../exams/entities/exam-answer.entity';
import { Job } from '../jobs/entities/job.entity';
import { JobApplication } from '../jobs/entities/job-application.entity';
import { ExamsModule } from '../exams/exams.module';
import { CreditsModule } from '../credits/credits.module';
import { ContactsModule } from '../contacts/contacts.module';
import { JobsModule } from '../jobs/jobs.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, JuniorProfile, ProfileView, Company, Exam, ExamAnswer, Contact, CreditOrder, CreditTransaction, SavedCandidate, AiUsage, Job, JobApplication]), ExamsModule, CreditsModule, ContactsModule, JobsModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
