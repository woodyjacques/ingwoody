// UTC siempre: igual en local que en Clever Cloud para que las fechas (exámenes cada 30 días,
// devolución de créditos a las 48 h) no se desfasen según la zona horaria de la máquina.
process.env.TZ = 'UTC';

import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { CORS_ORIGINS, URL_BACKEND, URL_FRONTEND, isProduction } from './url';

async function bootstrap() {
  // rawBody: los webhooks de PayPal se verifican sobre el cuerpo crudo.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  const logger = new Logger('Bootstrap');

  // Detrás del proxy de Clever Cloud: la IP real viene en X-Forwarded-For (la usa el rate limit).
  app.set('trust proxy', true);

  app.enableCors({
    origin: (origin, cb) => {
      // Sin cabecera Origin (curl, webhooks) o un origen permitido.
      if (!origin || CORS_ORIGINS.includes(origin)) return cb(null, true);
      return cb(new Error(`Origen no permitido por CORS: ${origin}`), false);
    },
    credentials: true,
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  if (!isProduction) {
    const config = new DocumentBuilder()
      .setTitle('Talento API')
      .setDescription('API de talento.ingwoody.com')
      .setVersion('0.1')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  }

  const port = Number(process.env.PORT) || 4010;
  await app.listen(port);
  logger.log(`API escuchando en ${URL_BACKEND} (puerto ${port}) · frontend: ${URL_FRONTEND}`);
}

bootstrap();
