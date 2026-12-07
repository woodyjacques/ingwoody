import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Exam } from './entities/exam.entity';
import { ExamAnswer } from './entities/exam-answer.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { ExamsService } from './exams.service';
import { ExamsController } from './exams.controller';
import { JuniorsModule } from '../juniors/juniors.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([Exam, ExamAnswer, JuniorProfile]), JuniorsModule, UsersModule],
  controllers: [ExamsController],
  providers: [ExamsService],
  exports: [ExamsService, TypeOrmModule],
})
export class ExamsModule {}
