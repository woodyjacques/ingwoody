# Talento · API (NestJS)

Backend de **talento.ingwoody.com**. NestJS 11 + TypeORM + MySQL. Correos con Resend, archivos en Cloudflare R2, IA con Anthropic (Haiku), pagos con PayPal o transferencia.

## Desarrollo local

```bash
cd api
npm install
cp .env.example .env     # completa DB_*, JWT_SECRET, ADMIN_PASSWORD
npm run seed             # corre migraciones y crea el admin + paquetes
npm run dev              # http://localhost:4010 · Swagger en /docs
npm test                 # pruebas unitarias (jest)
```

Sin `RESEND_API_KEY` los correos se imprimen en la consola **con el enlace** (verificación, restablecer, contactos), así se puede probar todo el flujo sin enviar nada. Sin `ANTHROPIC_API_KEY` el examen y el análisis de CV avisan que la IA no está disponible. Sin `R2_*` no se pueden subir foto, CV ni audio.

## Credenciales que faltan por completar en `.env`

| Variable | Dónde se obtiene |
|---|---|
| `RESEND_API_KEY` | resend.com → API Keys. Verifica el dominio `talento.ingwoody.com` (ver DNS abajo). |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Cloudflare → R2 → crea el bucket `talento` → "Manage R2 API Tokens" (permiso Object Read & Write). |
| `R2_PUBLIC_URL` | Opcional. R2 → bucket → Settings → Public access (r2.dev o dominio propio). Vacío = URLs firmadas 1 h. |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys. |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | developer.paypal.com → Apps & Credentials. Primero **Sandbox** para probar, luego **Live** y `PAYPAL_MODE=live`. |
| `PAYPAL_WEBHOOK_ID` | Misma app → Webhooks → URL `https://api.talento.ingwoody.com/webhooks/paypal`, eventos `CHECKOUT.ORDER.APPROVED` y `PAYMENT.CAPTURE.COMPLETED`. |
| `MANUAL_PAYMENT_INSTRUCTIONS` | Tu cuenta bancaria real para pagos por transferencia. |

## Despliegue en Clever Cloud

Aplicación **Node** en la misma organización que el add-on MySQL `talento-db`. Variables de entorno de la app:

```
APP_FOLDER=api
CC_POST_BUILD_HOOK=cd api && npm run build
CC_RUN_COMMAND=cd api && npm start
CC_NODE_DEV_DEPENDENCIES=install   # necesario para que exista `nest build` en producción
NODE_ENV=production
PORT=8080
DB_HOST=<MYSQL_ADDON_HOST>   DB_PORT=<MYSQL_ADDON_PORT>   DB_DATABASE=<MYSQL_ADDON_DB>
DB_USERNAME=<MYSQL_ADDON_USER>   DB_PASSWORD=<MYSQL_ADDON_PASSWORD>   DB_POOL_SIZE=3
JWT_SECRET=...   ADMIN_EMAIL=...   ADMIN_PASSWORD=...
+ el resto de .env.example (RESEND_*, R2_*, ANTHROPIC_API_KEY, PAYPAL_*, MANUAL_PAYMENT_INSTRUCTIONS)
```

Las migraciones corren solas al arrancar. El admin se crea con `clever ssh` → `cd $APP_HOME && npm run seed` (o desde local apuntando `.env` a la base de producción).

Despliegue: `clever deploy` desde la raíz del repo (la app está enlazada en `.clever.json`) o conectando GitHub en el panel.

Dominio: en el panel de la app → Domain names → `api.talento.ingwoody.com`. En Netlify DNS (zona ingwoody.com) crea `api.talento` **CNAME** → `domain.par.clever-cloud.com` (si la app está en Montreal: `domain.mtl.clever-cloud.com`).

### Límites del plan DEV de MySQL
El add-on `talento-db` es **DEV** (gratis): 10 MB y 5 conexiones. Sirve para probar; antes del lanzamiento súbelo a **XXS Small Space** (~€5/mes) desde el panel del add-on. `DB_POOL_SIZE` debe ser ≤ 3 mientras sea DEV.

## DNS para correos (Resend)

En Resend → Domains → Add `talento.ingwoody.com` y copia los registros a Netlify DNS:

- `resend._domainkey.talento` **TXT** → (DKIM que te da Resend)
- `send.talento` **MX** 10 → `feedback-smtp.us-east-1.amazonses.com` y **TXT** → `v=spf1 include:amazonses.com ~all` (SPF)
- `_dmarc.talento` **TXT** → `v=DMARC1; p=none; rua=mailto:woodyjacques2@gmail.com`

Remitente: `hola@talento.ingwoody.com` (configurable con `RESEND_FROM_EMAIL`).

## Rutas principales

- `POST /auth/register/junior|company`, `/auth/login`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password`, `GET /auth/me`
- `GET/PUT /juniors/me`, `POST /juniors/me/photo|cv`, `PATCH /juniors/me/visibility`, `DELETE /juniors/me`
- `GET /exams/status`, `POST /exams/start`, `GET /exams/:id/questions/:idx`, `POST /exams/:id/answers/:idx`, `POST /exams/:id/submit`
- `GET /companies/search`, `GET/PUT /companies/me`, guardados en `/companies/me/saved`
- `GET /credits/packages`, `POST /credits/orders`, `POST /credits/orders/:id/capture`, `POST /webhooks/paypal`
- `POST /contacts`, `GET /contacts/company|junior`, `GET|POST /contacts/t/:token(/respond)`
- `GET /public/stats`, `GET /public/juniors/:slug`
- `/admin/*` (rol admin): métricas, juniors, empresas, exámenes, pedidos, contactos, paquetes, textos, IA

Swagger: `/docs` (solo fuera de producción).
