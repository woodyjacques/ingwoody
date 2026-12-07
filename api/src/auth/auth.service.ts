import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { EmailService } from '../email/email.service';
import { RegisterCompanyDto, RegisterJuniorDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { addHours, ageFrom, randomSuffix, randomToken, slugify } from '../common/utils/text';

const VERIFICATION_HOURS = 48;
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
  ) {}

  // ───────────── Registro ─────────────

  async registerJunior(dto: RegisterJuniorDto) {
    if (ageFrom(dto.birthDate) < 18) throw new BadRequestException('Debes ser mayor de 18 años para crear un perfil');
    await this.ensureEmailFree(dto.email);

    const token = randomToken();
    await this.dataSource.transaction(async (m) => {
      const user = m.create(User, {
        email: dto.email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: UserRole.JUNIOR,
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

  async registerCompany(dto: RegisterCompanyDto) {
    await this.ensureEmailFree(dto.email);
    const token = randomToken();
    await this.dataSource.transaction(async (m) => {
      const user = m.create(User, {
        email: dto.email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: UserRole.COMPANY,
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
    await this.email.sendWelcome(fresh).catch((e) => this.logger.warn(`Bienvenida no enviada: ${e.message}`));
    return this.issueSession(fresh);
  }

  async resendVerification(email: string) {
    const user = await this.users.findByEmail(email);
    // Respuesta idéntica exista o no el correo (no revelar cuentas).
    const generic = { ok: true, message: 'Si el correo existe y no está verificado, te enviamos un nuevo enlace' };
    if (!user || user.isVerified) return generic;
    const token = randomToken();
    await this.users.update(user.id, { verificationToken: token, verificationExpires: addHours(new Date(), VERIFICATION_HOURS) });
    const name = await this.displayName(user);
    await this.email.sendVerification(user.email, name, token);
    return generic;
  }

  // ───────────── Login ─────────────

  async login(dto: LoginDto) {
    const user = await this.users.findByEmailWithSecrets(dto.email);
    const ok = user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!ok) throw new UnauthorizedException('Correo o contraseña incorrectos');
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
          }
        : null,
      company: user.company
        ? { id: user.company.id, name: user.company.name, credits: user.company.credits }
        : null,
    };
  }

  // ───────────── Contraseña ─────────────

  async forgotPassword(email: string) {
    const user = await this.users.findByEmail(email);
    const generic = { ok: true, message: 'Si el correo existe, te enviamos un enlace para cambiar la contraseña' };
    if (!user) return generic;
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

  private async displayName(user: User): Promise<string> {
    const full = await this.users.findWithProfile(user.id);
    return full?.junior?.fullName || full?.company?.contactName || full?.company?.name || user.email;
  }
}
