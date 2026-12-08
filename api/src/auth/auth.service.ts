import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { StorageService } from '../storage/storage.service';
import { EmailService } from '../email/email.service';
import { ProfileReviewService } from '../reviews/profile-review.service';
import { DuplicatesService, hashIp } from '../duplicates/duplicates.service';
import { LedgerService } from '../credits/ledger.service';
import { RegisterCompanyDto, RegisterJuniorDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { URL_FRONTEND } from '../url';
import { addHours, ageFrom, randomSuffix, randomToken, slugify } from '../common/utils/text';

const VERIFICATION_HOURS = 48;
/** Fuerza bruta: tras LOGIN_MAX_FAILURES fallos en LOGIN_WINDOW_MS, la cuenta se bloquea LOGIN_LOCK_MS. */
const LOGIN_MAX_FAILURES = 8;
const LOGIN_WINDOW_MS = 15 * 60_000;
const LOGIN_LOCK_MS = 15 * 60_000;
/** Pausa mínima entre correos de verificación o de contraseña para la misma cuenta. */
const MAIL_GAP_MS = 2 * 60_000;
const RESET_HOURS = 2;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly email: EmailService,
    private readonly dataSource: DataSource,
    @InjectRepository(JuniorProfile) private readonly juniors: Repository<JuniorProfile>,
    @InjectRepository(Company) private readonly companiesRepo: Repository<Company>,
    private readonly storage: StorageService,
    private readonly reviews: ProfileReviewService,
    private readonly duplicates: DuplicatesService,
    private readonly ledger: LedgerService,
  ) {}

  // ───────────── Registro ─────────────

  async registerJunior(dto: RegisterJuniorDto, ip?: string) {
    if (ageFrom(dto.birthDate) < 18) throw new BadRequestException('Debes ser mayor de 18 años para crear un perfil');
    await this.ensureEmailFree(dto.email);

    const token = randomToken();
    await this.dataSource.transaction(async (m) => {
      const user = m.create(User, {
        email: dto.email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: UserRole.JUNIOR,
        signupIpHash: hashIp(ip),
        verificationToken: token,
        verificationExpires: addHours(new Date(), VERIFICATION_HOURS),
      });
      await m.save(user);
      const profile = m.create(JuniorProfile, {
        user,
        fullName: dto.fullName.trim(),
        slug: await this.uniqueSlug(dto.fullName, m.getRepository(JuniorProfile)),
        country: dto.country.trim(),
        city: dto.city?.trim() || null,
        birthDate: dto.birthDate.slice(0, 10),
        githubUrl: dto.githubUrl?.trim() || null,
        stack: [],
      });
      await m.save(profile);
    });

    await this.email.sendVerification(dto.email, dto.fullName, token);
    return { ok: true, message: 'Te enviamos un correo para confirmar tu cuenta' };
  }

  async registerCompany(dto: RegisterCompanyDto, ip?: string) {
    await this.ensureEmailFree(dto.email);
    const token = randomToken();
    await this.dataSource.transaction(async (m) => {
      const user = m.create(User, {
        email: dto.email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: UserRole.COMPANY,
        signupIpHash: hashIp(ip),
        verificationToken: token,
        verificationExpires: addHours(new Date(), VERIFICATION_HOURS),
      });
      await m.save(user);
      const company = m.create(Company, {
        user,
        name: dto.companyName.trim(),
        country: dto.country.trim(),
        website: dto.website?.trim() || null,
        size: dto.size,
        contactName: dto.contactName.trim(),
      });
      await m.save(company);
    });
    await this.email.sendVerification(dto.email, dto.contactName, token);
    return { ok: true, message: 'Te enviamos un correo para confirmar tu cuenta' };
  }

  private async ensureEmailFree(email: string) {
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictException('Ese correo ya está registrado. Inicia sesión o recupera tu contraseña.');
  }

  private async uniqueSlug(name: string, repo: Repository<JuniorProfile>): Promise<string> {
    const base = slugify(name);
    let slug = base;
    for (let i = 0; i < 10; i++) {
      const taken = await repo.exists({ where: { slug } });
      if (!taken) return slug;
      slug = `${base}-${randomSuffix(4)}`;
    }
    return `${base}-${randomToken(4)}`;
  }

  // ───────────── Verificación de correo ─────────────

  async verifyEmail(token: string) {
    const user = await this.users.findByToken('verificationToken', token);
    if (!user) throw new BadRequestException('El enlace no es válido o ya fue usado');
    if (user.verificationExpires && user.verificationExpires < new Date()) {
      throw new BadRequestException('El enlace expiró. Pide uno nuevo desde "Reenviar verificación".');
    }
    await this.users.update(user.id, { isVerified: true, verificationToken: null, verificationExpires: null });
    const fresh = await this.users.getOrFail(user.id);
    // Créditos de bienvenida, salvo que la cuenta parezca repetida: entonces el admin decide.
    let welcome = 0;
    try {
      const flags = await this.duplicates.refresh(fresh.id);
      if (flags.length) {
        void this.email.notifyAdmin(`Posible cuenta duplicada: ${fresh.email}`, ['La cuenta confirmó su correo pero coincide con otra. No recibió créditos de bienvenida y su perfil queda en revisión manual.', ...flags.map((f) => `• ${f}`)], [{ label: 'Revisar en el admin', url: `${URL_FRONTEND}/admin/${fresh.role === UserRole.JUNIOR ? 'juniors' : 'empresas'}` }]).catch(() => undefined);
      } else {
        welcome = await this.ledger.grantWelcome(fresh);
      }
    } catch (e: any) {
      this.logger.error(`Bienvenida/duplicados de #${fresh.id}: ${e?.message}`);
    }
    // La empresa se revisa con IA en cuanto confirma el correo (el junior, cuando complete el perfil).
    if (fresh.role === UserRole.COMPANY) this.companiesRepo.findOne({ where: { userId: fresh.id } }).then((c) => c && this.reviews.queueCompany(c.id)).catch(() => undefined);
    // Sin esperar al SMTP: la respuesta debe ser inmediata para que el navegador no la confunda con un reintento fallido.
    void this.email.sendWelcome(fresh, welcome).catch((e) => this.logger.warn(`Bienvenida no enviada: ${e.message}`));
    return this.issueSession(fresh);
  }

  async resendVerification(email: string) {
    const user = await this.users.findByEmail(email);
    // Respuesta idéntica exista o no el correo (no revelar cuentas).
    const generic = { ok: true, message: 'Si el correo existe y no está verificado, te enviamos un nuevo enlace' };
    if (!user || user.isVerified || !this.mailAllowed(`verify:${user.id}`)) return generic;
    const token = randomToken();
    await this.users.update(user.id, { verificationToken: token, verificationExpires: addHours(new Date(), VERIFICATION_HOURS) });
    const name = await this.displayName(user);
    await this.email.sendVerification(user.email, name, token);
    return generic;
  }

  // ───────────── Protección contra fuerza bruta y envíos masivos ─────────────
  // En memoria (una instancia): suficiente para frenar scripts; el rate limit por IP sigue por encima.

  private readonly failures = new Map<string, { count: number; first: number; until: number }>();
  private readonly lastMail = new Map<string, number>();

  private assertNotLocked(key: string) {
    const f = this.failures.get(key);
    if (f && f.until > Date.now()) {
      const min = Math.ceil((f.until - Date.now()) / 60_000);
      throw new HttpException(`Demasiados intentos. Espera ${min} minuto${min === 1 ? '' : 's'} o restablece tu contraseña.`, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  private registerFailure(key: string) {
    const now = Date.now();
    const f = this.failures.get(key);
    const fresh = !f || now - f.first > LOGIN_WINDOW_MS;
    const count = fresh ? 1 : f.count + 1;
    const until = count >= LOGIN_MAX_FAILURES ? now + LOGIN_LOCK_MS : 0;
    this.failures.set(key, { count, first: fresh ? now : f.first, until });
    if (until) this.logger.warn(`Cuenta ${key} bloqueada ${LOGIN_LOCK_MS / 60_000} min por ${count} intentos fallidos`);
    if (this.failures.size > 10_000) this.failures.clear(); // tope de memoria
  }

  /** Un correo del mismo tipo por usuario cada MAIL_GAP_MS; si no toca, se responde igual pero no se envía. */
  private mailAllowed(key: string): boolean {
    const now = Date.now();
    const last = this.lastMail.get(key) || 0;
    if (now - last < MAIL_GAP_MS) return false;
    this.lastMail.set(key, now);
    if (this.lastMail.size > 10_000) this.lastMail.clear();
    return true;
  }

  // ───────────── Login ─────────────

  async login(dto: LoginDto) {
    const key = dto.email.trim().toLowerCase();
    this.assertNotLocked(key);
    const user = await this.users.findByEmailWithSecrets(dto.email);
    const ok = user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!ok) {
      this.registerFailure(key);
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    this.failures.delete(key);
    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException(`Tu cuenta está suspendida${user.suspendedReason ? `: ${user.suspendedReason}` : ''}`);
    }
    if (!user.isVerified) {
      throw new ForbiddenException({ statusCode: 403, code: 'email_not_verified', message: 'Confirma tu correo antes de entrar. Revisa tu bandeja (y el spam).' });
    }
    await this.users.update(user.id, { lastLoginAt: new Date() });
    return this.issueSession(user);
  }

  async issueSession(user: User) {
    const token = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { token, user: await this.me(user.id) };
  }

  async me(userId: number) {
    const user = await this.users.findWithProfile(userId);
    if (!user) throw new UnauthorizedException('Usuario no encontrado');
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      junior: user.junior
        ? {
            id: user.junior.id,
            fullName: user.junior.fullName,
            slug: user.junior.slug,
            photoKey: user.junior.photoKey,
            score: user.junior.score,
            level: user.junior.level,
            isPublic: user.junior.isPublic,
            profileComplete: user.junior.isComplete(),
            credits: user.junior.credits,
          }
        : null,
      company: user.company
        ? { id: user.company.id, name: user.company.name, credits: user.company.credits, logoUrl: await this.storage.urlFor(user.company.logoKey) }
        : null,
    };
  }

  // ───────────── Contraseña ─────────────

  async forgotPassword(email: string) {
    const user = await this.users.findByEmail(email);
    const generic = { ok: true, message: 'Si el correo existe, te enviamos un enlace para cambiar la contraseña' };
    if (!user || !this.mailAllowed(`reset:${user.id}`)) return generic;
    const token = randomToken();
    await this.users.update(user.id, { resetToken: token, resetExpires: addHours(new Date(), RESET_HOURS) });
    await this.email.sendPasswordReset(user.email, await this.displayName(user), token);
    return generic;
  }

  async resetPassword(token: string, password: string) {
    const user = await this.users.findByToken('resetToken', token);
    if (!user || !user.resetExpires || user.resetExpires < new Date()) {
      throw new BadRequestException('El enlace no es válido o expiró. Pide uno nuevo.');
    }
    await this.users.update(user.id, {
      passwordHash: await bcrypt.hash(password, 10),
      resetToken: null,
      resetExpires: null,
      // Si llegó al correo, el correo es suyo: lo damos por verificado.
      isVerified: true,
      verificationToken: null,
    });
    return { ok: true, message: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  async changePassword(userId: number, current: string, next: string) {
    const user = await this.users.findByEmailWithSecrets((await this.users.getOrFail(userId)).email);
    if (!user || !(await bcrypt.compare(current, user.passwordHash))) throw new UnauthorizedException('La contraseña actual no es correcta');
    await this.users.update(user.id, { passwordHash: await bcrypt.hash(next, 10) });
    return { ok: true, message: 'Contraseña actualizada' };
  }

  /**
   * Un solo guardado para correo y contraseña. La contraseña actual solo se exige para cambiar la contraseña.
   * Solo el administrador puede cambiar su correo (los demás lo verifican al registrarse).
   */
  async updateAccount(userId: number, dto: { currentPassword?: string; email?: string; newPassword?: string }) {
    const user = await this.users.findByEmailWithSecrets((await this.users.getOrFail(userId)).email);
    if (!user) throw new UnauthorizedException();
    if (dto.newPassword) {
      if (!dto.currentPassword || !(await bcrypt.compare(dto.currentPassword, user.passwordHash))) throw new UnauthorizedException('La contraseña actual no es correcta');
    }

    const patch: Partial<User> = {};
    const cambios: string[] = [];
    const email = dto.email?.trim().toLowerCase();
    if (email && email !== user.email) {
      if (user.role !== UserRole.ADMIN) throw new ForbiddenException('Por ahora solo el administrador puede cambiar su correo. Escríbenos y lo cambiamos por ti.');
      await this.ensureEmailFree(email);
      patch.email = email;
      cambios.push('correo');
    }
    if (dto.newPassword) {
      patch.passwordHash = await bcrypt.hash(dto.newPassword, 10);
      cambios.push('contraseña');
    }
    if (!cambios.length) return { ok: true, message: 'No había nada que cambiar', user: await this.me(user.id) };
    await this.users.update(user.id, patch);
    return { ok: true, message: `Se actualizó tu ${cambios.join(' y ')}`, user: await this.me(user.id) };
  }

  private async displayName(user: User): Promise<string> {
    const full = await this.users.findWithProfile(user.id);
    return full?.junior?.fullName || full?.company?.contactName || full?.company?.name || user.email;
  }
}
