/* Crea el bucket de archivos si no existe (Cellar o R2). Uso: npm run storage:init */
import 'dotenv/config';
import { CreateBucketCommand, HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';

const e = process.env;
const bucket = e.STORAGE_BUCKET || e.R2_BUCKET || 'talento';
const cfg = e.CELLAR_ADDON_HOST && e.CELLAR_ADDON_KEY_ID && e.CELLAR_ADDON_KEY_SECRET
  ? { endpoint: `https://${e.CELLAR_ADDON_HOST}`, key: e.CELLAR_ADDON_KEY_ID, secret: e.CELLAR_ADDON_KEY_SECRET, pathStyle: true, region: 'us-east-1' }
  : e.R2_ACCOUNT_ID && e.R2_ACCESS_KEY_ID && e.R2_SECRET_ACCESS_KEY
    ? { endpoint: `https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, key: e.R2_ACCESS_KEY_ID, secret: e.R2_SECRET_ACCESS_KEY, pathStyle: false, region: 'auto' }
    : null;

(async () => {
  if (!cfg) { console.error('✖ Faltan las variables CELLAR_ADDON_* o R2_* en .env'); process.exit(1); }
  const s3 = new S3Client({ region: cfg.region, endpoint: cfg.endpoint, forcePathStyle: cfg.pathStyle, credentials: { accessKeyId: cfg.key, secretAccessKey: cfg.secret } });
  try { await s3.send(new HeadBucketCommand({ Bucket: bucket })); console.log(`✔ El bucket "${bucket}" ya existe en ${cfg.endpoint}`); return; } catch { /* no existe */ }
  await s3.send(new CreateBucketCommand({ Bucket: bucket }));
  console.log(`✔ Bucket "${bucket}" creado en ${cfg.endpoint}`);
})().catch((err) => { console.error('✖', err?.message || err); process.exit(1); });
