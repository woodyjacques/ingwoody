import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JuniorProfile } from './entities/junior-profile.entity';
import { ProfileView } from './entities/profile-view.entity';
import { JuniorsService } from './juniors.service';
import { JuniorsController } from './juniors.controller';
import { Contact } from '../contacts/entities/contact.entity';
import { ExamAnswer } from '../exams/entities/exam-answer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([JuniorProfile, ProfileView, Contact, ExamAnswer])],
  controllers: [JuniorsController],
  providers: [JuniorsService],
  exports: [JuniorsService, TypeOrmModule],
})
export class JuniorsModule {}
