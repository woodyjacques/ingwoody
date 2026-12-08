import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { createHash } from 'crypto';
import { JuniorProfile, CvSummary, LEVEL_LABEL } from './entities/junior-profile.entity';
import { ProfileView } from './entities/profile-view.entity';
import { User, UserStatus } from '../users/entities/user.entity';
import { StorageService } from '../storage/storage.service';
import { isPdf, sniffImage } from '../common/utils/files';
import { AiService } from '../ai/ai.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { stackLabel } from '../common/constants/stack';
import { Contact, ContactStatus } from '../contacts/entities/contact.entity';
import { ProfileReviewService } from '../reviews/profile-review.service';
import { ReviewStatus } from '../reviews/review.types';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX = 2 * 1024 * 1024;
const CV_MAX = 5 * 1024 * 1024;

/** Lo que ve cualquier persona (empresas incluidas) de un junior. Sin correo, sin teléfono, sin fecha de nacimiento. */
export interface PublicJunior {
  id: number;
  fullName: string;
  slug: string;
  photoUrl: string | null;
  country: string;
  city: string | null;
  stack: string[];
  stackLabels: string[];
  stackOther: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  bio: string | null;
  score: number | null;
  level: string | null;
  levelLabel: string | null;
  cvSummary: Omit<CvSummary, 'suggestions'> | null;
  lastExamAt: Date | null;
  memberSince: Date;
}

@Injectable()
export class JuniorsService {
  private readonly logger = new Logger(JuniorsService.name);

  constructor(
    @InjectRepository(JuniorProfile) private readonly repo: Repository<JuniorProfile>,
    @InjectRepository(ProfileView) private readonly views: Repository<ProfileView>,
    @InjectRepository(Contact) private readonly contacts: Repository<Contact>,
    private readonly storage: StorageService,
    private readonly ai: AiService,
    private readonly dataSource: DataSource,
    private readonly reviews: ProfileReviewService,
  ) {}

  async byUserId(userId: number): Promise<JuniorProfile> {
    const p = await this.repo.findOne({ where: { userId } });
    if (!p) throw new NotFoundException('Perfil de junior no encontrado');
    return p;
  }

  async bySlug(slug: string): Promise<JuniorProfile | null> {
    return this.repo.findOne({ where: { slug }, relations: { user: true } });
  }

  // ───────────── Mi perfil ─────────────

  async me(userId: number) {
    const p = await this.byUserId(userId);
    const [photoUrl, cvUrl] = await Promise.all([this.storage.urlFor(p.photoKey), this.storage.urlFor(p.cvKey)]);
    return {
      ...p,
      photoUrl,
      cvUrl,
      levelLabel: p.level ? LEVEL_LABEL[p.level] : null,
      profileComplete: p.isComplete(),
      missing: this.missingFields(p),
      review: this.reviews.view(p),
      storageReady: this.storage.isConfigured(),
      aiReady: this.ai.isConfigured(),
    };
  }

  missingFields(p: JuniorProfile): string[] {
    const m: string[] = [];
    if (!p.photoKey) m.push('foto');
    if (!p.stack?.length) m.push('stack');
    if (!p.githubUrl) m.push('github');
    if (!p.bio) m.push('bio');
    if (!p.cvKey) m.push('cv');
    if (p.score === null) m.push('examen');
    return m;
  }

  async update(userId: number, dto: UpdateProfileDto) {
    const p = await this.byUserId(userId);
    if (dto.fullName !== undefined) p.fullName = dto.fullName.trim();
    if (dto.country !== undefined) p.country = dto.country.trim();
    if (dto.city !== undefined) p.city = dto.city?.trim() || null;
    if (dto.stack !== undefined) p.stack = Array.from(new Set(dto.stack));
    if (dto.stackOther !== undefined) p.stackOther = dto.stackOther?.trim() || null;
    if (dto.githubUrl !== undefined) p.githubUrl = dto.githubUrl?.trim() || null;
    if (dto.linkedinUrl !== undefined) p.linkedinUrl = dto.linkedinUrl?.trim() || null;
    if (dto.bio !== undefined) p.bio = dto.bio?.trim() || null;
    if (dto.speaksSpanish !== undefined) p.speaksSpanish = dto.speaksSpanish;
    if (!p.speaksSpanish) throw new BadRequestException('Talento es una plataforma para desarrolladores que hablan español.');
    await this.repo.save(p);
    this.reviews.queueJunior(p.id);
    return this.me(userId);
  }

  async setVisibility(userId: number, isPublic: boolean) {
    const p = await this.byUserId(userId);
    p.isPublic = isPublic;
    await this.repo.save(p);
    return { isPublic };
  }

  async uploadPhoto(userId: number, file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('Adjunta una imagen');
    const real = sniffImage(file.buffer);
    if (!PHOTO_TYPES.includes(file.mimetype) || !real) throw new BadRequestException('La foto debe ser JPG, PNG o WebP');
    if (file.size > PHOTO_MAX) throw new BadRequestException('La foto no puede pesar más de 2 MB');
    const p = await this.byUserId(userId);
    const ext = real === 'image/png' ? 'png' : real === 'image/webp' ? 'webp' : 'jpg';
    const key = await this.storage.upload(this.storage.key('fotos', userId, ext), file.buffer, real);
    await this.storage.delete(p.photoKey);
    p.photoKey = key;
    await this.repo.save(p);
    this.reviews.queueJunior(p.id);
    return { photoKey: key, photoUrl: await this.storage.urlFor(key) };
  }

  async uploadCv(userId: number, file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('Adjunta tu CV en PDF');
    if (file.mimetype !== 'application/pdf' || !isPdf(file.buffer)) throw new BadRequestException('El CV debe ser un archivo PDF');
    if (file.size > CV_MAX) throw new BadRequestException('El CV no puede pesar más de 5 MB');
    const p = await this.byUserId(userId);

    // Texto del PDF para la IA (sin la IA igual guardamos el archivo).
    let text = '';
    try {
      const pdfParse = require('pdf-parse');
      const parsed = await pdfParse(file.buffer);
      text = String(parsed.text || '').replace(/\s+\n/g, '\n').trim();
    } catch (e: any) {
      this.logger.warn(`No se pudo leer el texto del PDF: ${e?.message}`);
    }

    const key = await this.storage.upload(this.storage.key('cv', userId, 'pdf'), file.buffer, 'application/pdf');
    await this.storage.delete(p.cvKey);
    p.cvKey = key;

    let summary: CvSummary | null = null;
    if (text.length > 80 && this.ai.isConfigured()) {
      try {
        summary = await this.evaluateCv(userId, text.slice(0, 20_000), p);
        summary.suggestions = (summary.suggestions || []).slice(0, 3);
        p.cvSummary = summary;
        // Si el junior aún no eligió stack, proponemos el del CV (solo los que existen en la lista).
        if (!p.stack?.length && summary.stack?.length) p.stack = summary.stack.slice(0, 12);
      } catch (e: any) {
        this.logger.warn(`Evaluación de CV falló: ${e?.message}`);
      }
    }
    await this.repo.save(p);
    this.reviews.queueJunior(p.id);
    return { cvKey: key, cvUrl: await this.storage.urlFor(key), cvSummary: summary, textExtracted: text.length > 80 };
  }

  private evaluateCv(userId: number, text: string, p: JuniorProfile): Promise<CvSummary> {
    const schema = {
      type: 'object',
      additionalProperties: false,
      required: ['stack', 'experienceYears', 'experience', 'projects', 'education', 'summary', 'suggestions'],
      properties: {
        stack: { type: 'array', items: { type: 'string' }, description: 'Tecnologías del CV, en minúsculas y con estos identificadores cuando apliquen: javascript, typescript, python, java, csharp, php, go, react, nextjs, vue, angular, react-native, flutter, nodejs, nestjs, express, django, laravel, spring, dotnet, mysql, postgresql, mongodb, firebase, docker, aws, git, tailwind, html-css' },
        experienceYears: { type: ['number', 'null'], description: 'Años de experiencia laboral o en prácticas (null si no se puede saber)' },
        experience: { type: 'string', description: 'Resumen de la experiencia en 1-2 frases, en español' },
        projects: { type: 'array', items: { type: 'string' }, description: 'Hasta 5 proyectos destacados, una frase cada uno' },
        education: { type: 'string', description: 'Formación en una frase' },
        summary: { type: 'string', description: 'Perfil profesional en 2-3 frases, en tercera persona, español neutro' },
        suggestions: { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 3, description: 'Exactamente 3 sugerencias concretas para mejorar el CV' },
      },
    };
    return this.ai.run<CvSummary>('cv', userId, {
      system:
        'Eres un reclutador técnico senior que revisa currículos de desarrolladores junior de habla hispana. Extraes información de forma fiel (no inventes experiencia que no esté) y das 3 sugerencias de mejora concretas, amables y accionables, en español neutro, sin anglicismos innecesarios. Responde solo con el JSON pedido.',
      user: `Nombre del candidato: ${p.fullName}. País: ${p.country}.\n\nTexto del CV (extraído del PDF, puede tener saltos raros):\n"""\n${text}\n"""`,
      schema,
      maxTokens: 2000,
    });
  }

  // ───────────── Perfil público ─────────────

  async toPublic(p: JuniorProfile): Promise<PublicJunior> {
    const photoUrl = await this.storage.urlFor(p.photoKey);
    const { suggestions: _s, ...cv } = p.cvSummary || ({} as CvSummary);
    return {
      id: p.id,
      fullName: p.fullName,
      slug: p.slug,
      photoUrl,
      country: p.country,
      city: p.city,
      stack: p.stack || [],
      stackLabels: (p.stack || []).map(stackLabel),
      stackOther: p.stackOther,
      githubUrl: p.githubUrl,
      linkedinUrl: p.linkedinUrl,
      bio: p.bio,
      score: p.score,
      level: p.level,
      levelLabel: p.level ? LEVEL_LABEL[p.level] : null,
      cvSummary: p.cvSummary ? (cv as Omit<CvSummary, 'suggestions'>) : null,
      lastExamAt: p.lastExamAt,
      memberSince: p.createdAt,
    };
  }

  /** Perfil público por slug. Registra la vista (empresa con sesión o IP anónima). */
  async publicProfile(slug: string, viewer: User | null, ip: string | undefined) {
    const p = await this.bySlug(slug);
    const isOwner = Boolean(p && viewer?.id === p.userId);
    // El dueño siempre puede ver su perfil (para revisarlo); el resto solo si es público, está activo y la revisión lo aprobó.
    const available = Boolean(p && p.isPublic && p.user?.status === UserStatus.ACTIVE && p.reviewStatus === ReviewStatus.APPROVED);
    if (!p || (!available && !isOwner)) throw new NotFoundException('Este perfil no está disponible');
    if (!isOwner) {
      const companyId = viewer?.company?.id ?? (viewer?.role === 'company' ? await this.companyIdOf(viewer.id) : null);
      const ipHash = ip ? createHash('sha256').update(ip + (process.env.JWT_SECRET || '')).digest('hex').slice(0, 32) : null;
      // Una vista por empresa/IP cada 12 h para no inflar el contador.
      const since = new Date(Date.now() - 12 * 3_600_000);
      const dup = await this.views
        .createQueryBuilder('v')
        .where('v.profileId = :pid AND v.createdAt > :since', { pid: p.id, since })
        .andWhere(companyId ? 'v.companyId = :cid' : 'v.ipHash = :ipHash', companyId ? { cid: companyId } : { ipHash })
        .getExists();
      if (!dup) {
        await this.views.save({ profileId: p.id, companyId, ipHash });
        await this.repo.increment({ id: p.id }, 'viewsCount', 1);
      }
    }
    return this.toPublic(p);
  }

  private async companyIdOf(userId: number): Promise<number | null> {
    const row = await this.dataSource.query('SELECT id FROM companies WHERE userId = ? LIMIT 1', [userId]);
    return row?.[0]?.id ?? null;
  }

  async myStats(userId: number) {
    const p = await this.byUserId(userId);
    const companies = await this.views
      .createQueryBuilder('v')
      .select('COUNT(DISTINCT v.companyId)', 'n')
      .where('v.profileId = :pid AND v.companyId IS NOT NULL', { pid: p.id })
      .getRawOne<{ n: string }>();
    const contacts = await this.contacts.count({ where: { juniorId: p.id } });
    const accepted = await this.contacts.count({ where: { juniorId: p.id, status: ContactStatus.ACCEPTED } });
    return { views: p.viewsCount, companies: Number(companies?.n || 0), contacts, accepted };
  }

  // ───────────── Eliminar cuenta ─────────────

  async deleteAccount(userId: number) {
    const p = await this.byUserId(userId);
    await Promise.all([p.photoKey, p.cvKey].map((k) => this.storage.delete(k)));
    // Borrar el usuario arrastra perfil, exámenes, respuestas y contactos (ON DELETE CASCADE).
    await this.dataSource.getRepository(User).delete({ id: userId });
    return { ok: true, message: 'Tu cuenta y tus archivos fueron eliminados' };
  }

  assertOwner(p: JuniorProfile, userId: number) {
    if (p.userId !== userId) throw new ForbiddenException('No puedes modificar este perfil');
  }
}
