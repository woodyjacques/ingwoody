# Talento · API (NestJS)

Backend de **talento.ingwoody.com**. NestJS 11 + TypeORM + MySQL. Correos con Gmail o Resend, archivos en Cellar (Clever Cloud) o Cloudflare R2, IA con Anthropic (Haiku), pagos con PayPal.

## Desarrollo local

```bash
cd api
npm install
cp .env.example .env     # completa DB_*, JWT_SECRET, ADMIN_PASSWORD
npm run seed             # corre migraciones y crea el admin + paquetes
npm run dev              # http://localhost:4010 · Swagger en /docs
npm test                 # pruebas unitarias (jest)
```

Sin `GMAIL_USER`/`GMAIL_PASS` ni `RESEND_API_KEY` los correos se imprimen en la consola **con el enlace** (verificación, restablecer, contactos), así se puede probar todo el flujo sin enviar nada. Sin `ANTHROPIC_API_KEY` el examen y el análisis de CV avisan que la IA no está disponible. Sin `CELLAR_ADDON_*` ni `R2_*` no se pueden subir foto ni CV.

## Credenciales que faltan por completar en `.env`

| Variable | Dónde se obtiene |
|---|---|
| `GMAIL_USER` / `GMAIL_PASS` | Correo por SMTP de Gmail con una **contraseña de aplicación** (Cuenta de Google → Seguridad → Verificación en dos pasos → Contraseñas de aplicaciones). El remitente será esa cuenta. Límite de Gmail: ~500 correos/día. |
| `MAIL_PROVIDER` | Proveedor principal, `resend` o `gmail` (por defecto Resend). Si los dos tienen credenciales se usan ambos: cuando el principal agota su cuota del día o del mes, o falla, el correo sale por el otro. Cuotas ajustables con `RESEND_DAILY_LIMIT` (100), `RESEND_MONTHLY_LIMIT` (3000), `GMAIL_DAILY_LIMIT` (500) y `GMAIL_MONTHLY_LIMIT` (0 = sin tope). Los contadores se ven en el panel de admin. |
| `RESEND_API_KEY` | resend.com → API Keys. Verifica el dominio `talento.ingwoody.com` (ver DNS abajo). |
| `CELLAR_ADDON_HOST`, `CELLAR_ADDON_KEY_ID`, `CELLAR_ADDON_KEY_SECRET` | Add-on Cellar de Clever Cloud: `clever addon create cellar-addon talento-archivos --link talento-api --region mtl`. Al enlazarlo, la app las recibe sola; en local cópialas de `clever addon env talento-archivos`. Crea el bucket con `npm run storage:init`. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Alternativa: Cloudflare → R2 → bucket → "Manage R2 API Tokens" (Object Read & Write). |
| `STORAGE_BUCKET`, `STORAGE_PUBLIC_URL` | Nombre del bucket (`talento`) y, si es público, su URL base. Vacío = URLs firmadas 1 h. |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys. |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | developer.paypal.com → Apps & Credentials. Primero **Sandbox** para probar, luego **Live** y `PAYPAL_MODE=live`. |
| `PAYPAL_WEBHOOK_ID` | Misma app → Webhooks → URL `https://api.talento.ingwoody.com/webhooks/paypal`, eventos `CHECKOUT.ORDER.APPROVED` y `PAYMENT.CAPTURE.COMPLETED`. |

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
+ el resto de .env.example (RESEND_*, CELLAR_ADDON_* o R2_*, ANTHROPIC_API_KEY, PAYPAL_*)
```

Las migraciones corren solas al arrancar. El admin se crea con `clever ssh` → `cd $APP_HOME && npm run seed` (o desde local apuntando `.env` a la base de producción).

Despliegue: `clever deploy` desde la raíz del repo (la app está enlazada en `.clever.json`) o conectando GitHub en el panel.

Dominio: en el panel de la app → Domain names → `api.talento.ingwoody.com`. En Netlify DNS (zona ingwoody.com) crea `api.talento` **CNAME** → `domain.par.clever-cloud.com` (si la app está en Montreal: `domain.mtl.clever-cloud.com`).

### Límites del plan DEV de MySQL
El add-on `talento-db` es **DEV** (gratis): 10 MB y 5 conexiones. Sirve para probar; antes del lanzamiento súbelo a **XXS Small Space** (~€5/mes) desde el panel del add-on. `DB_POOL_SIZE` debe ser ≤ 2 mientras sea DEV (el pool suelta las conexiones ociosas a los 10 s). Si aparece `max_user_connections`, es que local + producción superan las 5.

## DNS para correos (Resend)

En Resend → Domains → Add `talento.ingwoody.com` y copia los registros a Netlify DNS:

- `resend._domainkey.talento` **TXT** → (DKIM que te da Resend)
- `rsend.talento` y `send.talento` **CNAME** → los dos destinos `…mta.net` que te da Resend (SPF/retornos)
- `_dmarc.talento` **TXT** → `v=DMARC1; p=none;`

Los nombres en Netlify van sin `.ingwoody.com` al final. Resend ya los muestra así (terminan en `.talento`).

Remitente: `hola@talento.ingwoody.com` (configurable con `RESEND_FROM_EMAIL`).

## Seguridad (qué hay y qué tocar)

- **Rate limit por IP**: 120 peticiones/min en general; límites propios en registro, login, correos, examen, contactos, subidas, búsqueda y webhook. La IP real se lee con `TRUST_PROXY_HOPS` (1 en Clever Cloud); no subirlo.
- **Fuerza bruta**: 8 contraseñas malas en 15 min bloquean la cuenta 15 min. Verificación y restablecimiento: un correo cada 2 min por cuenta.
- **Cabeceras** con `helmet`, CORS solo para los dominios del frontend, cuerpos JSON de hasta 200 kB, conexiones lentas cortadas (20 s cabeceras, 60 s petición).
- **Archivos**: foto y logo hasta 2 MB, CV hasta 5 MB, y se comprueba el tipo real por los primeros bytes, no por lo que diga el cliente.
- **IA**: `AI_DAILY_BUDGET_USD` corta las generaciones al llegar al tope diario; el examen además tiene 5 inicios/hora por IP y el periodo de espera.
- **Pagos**: solo PayPal; el webhook se verifica con la firma de PayPal y se ignora si `PAYPAL_WEBHOOK_ID` está vacío.
- **Frontend**: `talento/netlify.toml` manda CSP estricta (sin scripts inline), `frame-ancestors 'none'`, HSTS y `nosniff`.

Si algún día hace falta más (captcha en registro, bloqueo de IPs, WAF), lo natural es poner Cloudflare delante del dominio.

## Revisión de perfiles con IA

Ningún perfil es visible hasta que la revisión lo aprueba. Aplica a juniors y a empresas, y corre sola en segundo plano:

- **Junior**: se revisa cuando el perfil tiene lo mínimo (foto, stack y GitHub) y cada vez que cambia algo relevante (datos, bio, foto, CV). Mientras no esté aprobado no aparece en búsquedas, portada ni perfil público (el dueño sí lo ve) y no puede ser contactado.
- **Empresa**: se revisa al confirmar el correo y cada vez que edita su perfil o logo. Mientras no esté aprobada no puede buscar, contactar ni comprar créditos.
- La IA aprueba por defecto y solo rechaza perfiles de prueba, ofensivos, con datos de contacto en la bio, enlaces falsos, estafas o suplantación. Al rechazar manda un correo con hasta 3 correcciones; al corregir y guardar se revisa de nuevo. Cada revisión cuesta alrededor de US$0.0002 con `claude-haiku-5-5`.
- Si la IA no está disponible, el perfil queda pendiente y un cron lo reintenta cada 5 minutos (10 por pasada). El admin puede aprobar o rechazar a mano desde Juniors/Empresas; esa decisión vale hasta que la persona cambie su perfil.
- Cada rechazo de la IA llega también a `ADMIN_NOTIFY_EMAIL`. Los asuntos de los correos se editan en Configuración (`email.review.*`).

## Vacantes

Las empresas aprobadas publican vacantes (hasta 10 abiertas) y los juniors se postulan desde la plataforma:

- Cada vacante pasa por la misma revisión con IA que los perfiles: solo se publica si está aprobada, abierta y la empresa aprobada. Se rechazan ofertas de prueba, que no sean de tecnología, que cobren al candidato, discriminatorias, claramente senior o que pidan postularse por fuera. Al rechazar, la empresa recibe correo con hasta 3 correcciones; al editar se revisa de nuevo. El admin puede aprobar, rechazar o eliminar desde Vacantes.
- **Postularse cuesta 1 crédito al junior** (necesita perfil aprobado, visible, examen presentado y saldo). La empresa recibe un correo con el mensaje y el perfil.
- Aceptar no cuesta a la empresa y crea un contacto aceptado: la empresa recibe el correo del junior y el junior el de la empresa. Rechazar avisa al junior. Si la empresa no responde en `jobs.responseDays` días (7), la postulación se cierra sola y el crédito vuelve al junior; cerrar o borrar la vacante también devuelve los créditos pendientes.

## Créditos para empresas y juniors

El saldo vive en `companies.credits` y `junior_profiles.credits`; cada movimiento queda en `credit_transactions` (`LedgerService`, global). Las compras por PayPal (`/credits/*`) sirven para ambos roles; el junior las ve en `/junior/creditos`.

- Los paquetes están separados por público (`credit_packages.audience`: company | junior), con precios propios editables en Ajustes → Paquetes; `GET /credits/packages?audience=junior` devuelve los de juniors.
- **Bienvenida**: al confirmar el correo, cada cuenta nueva recibe una sola vez los créditos del paquete N de su lista (ajuste `credits.welcomePackage`, 3 por defecto = el paquete grande; 0 apaga el regalo).
- **Cuentas repetidas** (`DuplicatesService`): al verificar el correo y antes de cada revisión con IA se comparan GitHub, LinkedIn, nombre + fecha de nacimiento, correo con alias (+algo o puntos en Gmail), web o nombre de empresa y la huella de la IP de registro (`users.signupIpHash`, hash con sal; nunca la IP en claro). Si hay coincidencias: no se regalan créditos, el perfil queda pendiente para revisión manual sin gastar IA y el admin recibe correo. En el admin puede «No es duplicado» (`POST /admin/users/:id/duplicates/clear`: regala la bienvenida y encola la revisión), volver a comprobar, suspender o eliminar.
- Admin: `POST /admin/juniors/:id/credits` ajusta el saldo de un junior (igual que el de empresas).

## Rutas principales

- `POST /auth/register/junior|company`, `/auth/login`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password`, `GET /auth/me`
- `GET/PUT /juniors/me`, `POST /juniors/me/photo|cv`, `PATCH /juniors/me/visibility`, `DELETE /juniors/me`
- `GET /exams/status`, `POST /exams/start`, `GET /exams/:id/questions/:idx`, `POST /exams/:id/answers/:idx`, `POST /exams/:id/submit`
- `GET /companies/search`, `GET/PUT /companies/me`, guardados en `/companies/me/saved`
- `GET /credits/packages`, `POST /credits/orders`, `POST /credits/orders/:id/capture`, `POST /webhooks/paypal`
- `POST /contacts`, `GET /contacts/company|junior`, `GET|POST /contacts/t/:token(/respond)`
- `GET /jobs` (lista pública con filtros), `GET /jobs/:slug`, `POST /jobs/:id/apply` (junior), `GET /jobs/applications/mine`; empresa: `GET /jobs/mine`, `POST /jobs`, `PUT /jobs/:id`, `PATCH /jobs/:id/status`, `GET /jobs/:id/applications`, `POST /jobs/:id/applications/:appId/accept|reject`
- `GET /public/stats`, `GET /public/juniors/:slug`
- `/admin/*` (rol admin): métricas, juniors, empresas, exámenes, pedidos, contactos, paquetes, textos, IA; vacantes en `/admin/jobs`; revisión manual en `PATCH /admin/juniors|companies|jobs/:id/review` y `POST …/review/run` (volver a pasar la IA)

Swagger: `/docs` (solo fuera de producción).
