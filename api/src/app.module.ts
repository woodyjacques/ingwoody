import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { typeOrmOptions } from './database/data-source';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './email/email.module';
import { StorageModule } from './storage/storage.module';
import { AiModule } from './ai/ai.module';
import { SettingsModule } from './settings/settings.module';
import { JuniorsModule } from './juniors/juniors.module';
import { ExamsModule } from './exams/exams.module';
import { CompaniesModule } from './companies/companies.module';
import { CreditsModule } from './credits/credits.module';
import { ContactsModule } from './contacts/contacts.module';
import { PublicModule } from './public/public.module';
import { AdminModule } from './admin/admin.module';
import { ReviewsModule } from './reviews/reviews.module';
import { LedgerModule } from './credits/ledger.module';
import { DuplicatesModule } from './duplicates/duplicates.module';
import { JobsModule } from './jobs/jobs.module';
import { PaypalModule } from './credits/paypal.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    // Rate limit global: 120 peticiones por minuto por IP. Registro, login y examen tienen límites propios.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    TypeOrmModule.forRoot(typeOrmOptions),
    UsersModule,
    AuthModule,
    EmailModule,
    StorageModule,
    AiModule,
    SettingsModule,
    LedgerModule,
    DuplicatesModule,
    ReviewsModule,
    JobsModule,
    PaypalModule,
    JuniorsModule,
    ExamsModule,
    CompaniesModule,
    CreditsModule,
    ContactsModule,
    PublicModule,
    AdminModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
