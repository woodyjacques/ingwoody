import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomToken } from '../common/utils/text';

/**
 * Archivos (fotos, CV en PDF) en un almacenamiento compatible con S3.
 * Soporta Cellar de Clever Cloud (variables CELLAR_ADDON_* que inyecta el add-on) y Cloudflare R2 (R2_*).
 * Si STORAGE_PUBLIC_URL está definido (bucket público o dominio propio) las URLs son directas;
 * si no, se firman URLs temporales de 1 hora.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket = process.env.STORAGE_BUCKET || process.env.R2_BUCKET || 'talento';
  private readonly publicUrl = (process.env.STORAGE_PUBLIC_URL || process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
  private readonly urlCache = new Map<string, { url: string; exp: number }>();

  constructor() {
    const cfg = StorageService.resolve();
    this.client = cfg ? new S3Client({ region: cfg.region, endpoint: cfg.endpoint, forcePathStyle: cfg.pathStyle, credentials: { accessKeyId: cfg.key, secretAccessKey: cfg.secret } }) : null;
    if (this.client) this.logger.log(`Archivos en ${cfg!.name} (bucket ${this.bucket})`);
    else this.logger.warn('Almacenamiento no configurado (CELLAR_ADDON_HOST/KEY_ID/KEY_SECRET o R2_ACCOUNT_ID/ACCESS_KEY_ID/SECRET_ACCESS_KEY): la subida de archivos fallará');
  }

  /** Elige el proveedor según las variables presentes: primero Cellar, luego R2. */
  private static resolve(): { name: string; endpoint: string; key: string; secret: string; pathStyle: boolean; region: string } | null {
    const e = process.env;
    if (e.CELLAR_ADDON_HOST && e.CELLAR_ADDON_KEY_ID && e.CELLAR_ADDON_KEY_SECRET) {
      return { name: 'Cellar (Clever Cloud)', endpoint: `https://${e.CELLAR_ADDON_HOST}`, key: e.CELLAR_ADDON_KEY_ID, secret: e.CELLAR_ADDON_KEY_SECRET, pathStyle: true, region: 'us-east-1' };
    }
    if (e.R2_ACCOUNT_ID && e.R2_ACCESS_KEY_ID && e.R2_SECRET_ACCESS_KEY) {
      return { name: 'Cloudflare R2', endpoint: `https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, key: e.R2_ACCESS_KEY_ID, secret: e.R2_SECRET_ACCESS_KEY, pathStyle: false, region: 'auto' };
    }
    return null;
  }

  isConfigured(): boolean {
    return Boolean(this.client);
  }

  private ensure(): S3Client {
    if (!this.client) throw new ServiceUnavailableException('El almacenamiento de archivos no está configurado todavía.');
    return this.client;
  }

  /** Genera una clave única: carpeta/usuario/aleatorio.ext */
  key(folder: 'fotos' | 'cv' | 'logos', userId: number, ext: string): string {
    return `${folder}/${userId}/${Date.now()}-${randomToken(6)}.${ext.replace(/^\./, '')}`;
  }

  async upload(key: string, body: Buffer, contentType: string): Promise<string> {
    await this.ensure().send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }));
    this.urlCache.delete(key);
    return key;
  }

  async delete(key: string | null | undefined): Promise<void> {
    if (!key || !this.client) return;
    try {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } catch (e: any) {
      this.logger.warn(`No se pudo borrar ${key}: ${e?.message}`);
    }
    this.urlCache.delete(key);
  }

  /** URL para leer el archivo (pública o firmada 1 h). null si no hay clave o R2 no está configurado. */
  async urlFor(key: string | null | undefined): Promise<string | null> {
    if (!key) return null;
    if (this.publicUrl) return `${this.publicUrl}/${key}`;
    if (!this.client) return null;
    const hit = this.urlCache.get(key);
    if (hit && hit.exp > Date.now()) return hit.url;
    const url = await getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn: 3600 });
    this.urlCache.set(key, { url, exp: Date.now() + 50 * 60_000 });
    return url;
  }

  /** Lee el archivo completo (para pasar el PDF a la IA). */
  async read(key: string): Promise<Buffer> {
    const res = await this.ensure().send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    const bytes = await res.Body!.transformToByteArray();
    return Buffer.from(bytes);
  }
}
