import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from './entities/company.entity';
import { SavedCandidate } from './entities/saved-candidate.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { CompaniesService } from './companies.service';
import { CompaniesController } from './companies.controller';
import { JuniorsModule } from '../juniors/juniors.module';

@Module({
  imports: [TypeOrmModule.forFeature([Company, SavedCandidate, JuniorProfile, Contact]), JuniorsModule],
  controllers: [CompaniesController],
  providers: [CompaniesService],
  exports: [CompaniesService, TypeOrmModule],
})
export class CompaniesModule {}
