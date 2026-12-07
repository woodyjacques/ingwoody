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
import { ExamsModule } from '../exams/exams.module';
import { CreditsModule } from '../credits/credits.module';
import { ContactsModule } from '../contacts/contacts.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, JuniorProfile, ProfileView, Company, Exam, Contact, CreditOrder]), ExamsModule, CreditsModule, ContactsModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
