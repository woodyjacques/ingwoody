import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreditPackage } from './entities/credit-package.entity';
import { CreditOrder } from './entities/credit-order.entity';
import { CreditTransaction } from './entities/credit-transaction.entity';
import { Company } from '../companies/entities/company.entity';
import { CreditsService } from './credits.service';
import { CreditsController } from './credits.controller';
import { PaypalService } from './paypal.service';
import { CompaniesModule } from '../companies/companies.module';

@Module({
  imports: [TypeOrmModule.forFeature([CreditPackage, CreditOrder, CreditTransaction, Company]), CompaniesModule],
  controllers: [CreditsController],
  providers: [CreditsService, PaypalService],
  exports: [CreditsService, PaypalService, TypeOrmModule],
})
export class CreditsModule {}
