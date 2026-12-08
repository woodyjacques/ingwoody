import { Global, Module } from '@nestjs/common';
import { PaypalService } from './paypal.service';

/** PayPal se usa desde créditos (empresas) y desde el examen (repetir sin esperar). */
@Global()
@Module({ providers: [PaypalService], exports: [PaypalService] })
export class PaypalModule {}
