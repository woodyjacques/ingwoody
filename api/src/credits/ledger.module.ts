import { Global, Module } from '@nestjs/common';
import { LedgerService } from './ledger.service';

/** Global: el libro mayor de créditos lo usan contactos, vacantes, revisión y compras. */
@Global()
@Module({ providers: [LedgerService], exports: [LedgerService] })
export class LedgerModule {}
