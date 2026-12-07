import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contact } from './entities/contact.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { CompaniesModule } from '../companies/companies.module';
import { JuniorsModule } from '../juniors/juniors.module';
import { CreditsModule } from '../credits/credits.module';

@Module({
  imports: [TypeOrmModule.forFeature([Contact, JuniorProfile, Company]), CompaniesModule, JuniorsModule, CreditsModule],
  controllers: [ContactsController],
  providers: [ContactsService],
  exports: [ContactsService],
})
export class ContactsModule {}
