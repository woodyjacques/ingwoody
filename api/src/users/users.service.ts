import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  findById(id: number): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repo.findOne({ where: { email: email.toLowerCase().trim() } });
  }

  /** Incluye la contraseña y los tokens (columnas con select:false). Solo para auth. */
  findByEmailWithSecrets(email: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('u')
      .addSelect(['u.passwordHash', 'u.verificationToken', 'u.verificationExpires', 'u.resetToken', 'u.resetExpires'])
      .where('u.email = :email', { email: email.toLowerCase().trim() })
      .getOne();
  }

  findByToken(field: 'verificationToken' | 'resetToken', token: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('u')
      .addSelect(['u.verificationToken', 'u.verificationExpires', 'u.resetToken', 'u.resetExpires', 'u.passwordHash'])
      .where(`u.${field} = :token`, { token })
      .getOne();
  }

  async getOrFail(id: number): Promise<User> {
    const u = await this.findById(id);
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return u;
  }

  /** Perfil del usuario con su relación según el rol (junior o empresa). */
  findWithProfile(id: number): Promise<User | null> {
    return this.repo.findOne({ where: { id }, relations: { junior: true, company: true } });
  }

  save(user: User): Promise<User> {
    return this.repo.save(user);
  }

  async update(id: number, patch: Partial<User>): Promise<void> {
    await this.repo.update({ id }, patch);
  }
}
