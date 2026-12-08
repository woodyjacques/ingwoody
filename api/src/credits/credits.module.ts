import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreditPackage } from './entities/credit-package.entity';
import { CreditOrder } from './entities/credit-order.entity';
import { CreditTransaction } from './entities/credit-transaction.entity';
import { Company } from '../companies/entities/company.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { JuniorsModule } from '../juniors/juniors.module';
import { CreditsService } from './credits.service';
import { CreditsController } from './credits.controller';
import { CompaniesModule } from '../companies/companies.module';
import { ExamsModule } from '../exams/exams.module';

@Module({
  imports: [TypeOrmModule.forFeature([CreditPackage, CreditOrder, CreditTransaction, Company, JuniorProfile]), CompaniesModule, JuniorsModule, ExamsModule],
  controllers: [CreditsController],
  providers: [CreditsService],
  exports: [CreditsService, TypeOrmModule],
})
export class CreditsModule {}
