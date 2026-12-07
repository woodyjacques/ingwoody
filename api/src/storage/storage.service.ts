import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomToken } from '../common/utils/text';

/**
 * Archivos en Cloudflare R2 (API S3). Fotos, CV en PDF y audios del examen.
 * Si R2_PUBLIC_URL está definido (bucket público o dominio propio) las URLs son directas;
 * si no, se firman URLs temporales de 1 hora.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket = process.env.R2_BUCKET || 'talento';
  private readonly publicUrl = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
  private readonly urlCache = new Map<string, { url: string; exp: number }>();

  constructor() {
    const account = process.env.R2_ACCOUNT_ID;
    const key = process.env.R2_ACCESS_KEY_ID;
    const secret = process.env.R2_SECRET_ACCESS_KEY;
    this.client = account && key && secret
      ? new S3Client({ region: 'auto', endpoint: `https://${account}.r2.cloudflarestorage.com`, credentials: { accessKeyId: key, secretAccessKey: secret } })
      : null;
    if (!this.client) this.logger.warn('R2 no configurado (R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY): la subida de archivos fallará');
  }

  isConfigured(): boolean {
    return Boolean(this.client);
  }

  private ensure(): S3Client {
    if (!this.client) throw new ServiceUnavailableException('El almacenamiento de archivos no está configurado todavía (R2).');
    return this.client;
  }

  /** Genera una clave única: carpeta/usuario/aleatorio.ext */
  key(folder: 'fotos' | 'cv' | 'audios' | 'clips', userId: number, ext: string): string {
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
