import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Company } from '../companies/entities/company.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { CreditPackage, PackageAudience } from './entities/credit-package.entity';
import { CreditReason, CreditTransaction } from './entities/credit-transaction.entity';
import { SettingsService } from '../settings/settings.service';

/** Dueño de un saldo de créditos: una empresa o un junior. */
export type CreditOwner = { companyId: number; juniorId?: undefined } | { juniorId: number; companyId?: undefined };

/**
 * Libro mayor de créditos. Vive aparte de CreditsService para que cualquier módulo (contactos, vacantes,
 * registro, revisión) pueda mover créditos sin arrastrar PayPal ni dependencias circulares.
 */
@Injectable()
export class LedgerService {
  constructor(private readonly dataSource: DataSource, private readonly settings: SettingsService) {}

  private entityOf(owner: CreditOwner) {
    return owner.companyId !== undefined ? { Entity: Company, id: owner.companyId } : { Entity: JuniorProfile, id: owner.juniorId };
  }

  /** Suma o resta créditos de forma atómica y deja el movimiento registrado. Devuelve el saldo nuevo. */
  async adjust(owner: CreditOwner, delta: number, reason: CreditReason, refId: number | null, note: string | null = null): Promise<number> {
    const { Entity, id } = this.entityOf(owner);
    return this.dataSource.transaction(async (m) => {
      const row = await m.getRepository<Company | JuniorProfile>(Entity).findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!row) throw new NotFoundException(owner.companyId !== undefined ? 'Empresa no encontrada' : 'Perfil no encontrado');
      const after = row.credits + delta;
      if (after < 0) {
        throw new ForbiddenException(owner.companyId !== undefined ? 'No tienes créditos suficientes. Compra un paquete para contactar.' : 'No tienes créditos suficientes para postularte. Compra un paquete en Créditos.');
      }
      await m.getRepository<Company | JuniorProfile>(Entity).update({ id }, { credits: after });
      await m.getRepository(CreditTransaction).save({ companyId: owner.companyId ?? null, juniorId: owner.juniorId ?? null, delta, balanceAfter: after, reason, refId, note });
      return after;
    });
  }

  // ───────────── Créditos de bienvenida ─────────────

  /** Cuántos créditos se regalan al verificar el correo: los del paquete N de ese público (ajuste `credits.welcomePackage`, 3 por defecto; 0 = ninguno). */
  async welcomeAmount(audience: PackageAudience): Promise<number> {
    const n = Math.round(await this.settings.getNumber('credits.welcomePackage', 3));
    if (n < 1) return 0;
    const list = await this.dataSource.getRepository(CreditPackage).find({ where: { isActive: true, audience }, order: { sortOrder: 'ASC' } });
    if (!list.length) return 0;
    return list[Math.min(n, list.length) - 1].credits;
  }

  /**
   * Regala los créditos de bienvenida una sola vez por cuenta y lo deja marcado en el usuario.
   * Devuelve cuántos dio (0 si ya los tenía, no hay perfil o el regalo está apagado).
   */
  async grantWelcome(user: Pick<User, 'id' | 'role'>): Promise<number> {
    const amount = await this.welcomeAmount(user.role === UserRole.COMPANY ? 'company' : 'junior');
    const users = this.dataSource.getRepository(User);
    // UPDATE condicional: si dos peticiones llegan a la vez, solo una regala.
    const marked = await users.createQueryBuilder().update().set({ welcomeCreditsAt: new Date() }).where('id = :id AND welcomeCreditsAt IS NULL', { id: user.id }).execute();
    if (!marked.affected) return 0;
    if (!amount) return 0;
    const owner: CreditOwner | null =
      user.role === UserRole.COMPANY
        ? await this.dataSource.getRepository(Company).findOne({ where: { userId: user.id } }).then((c) => (c ? { companyId: c.id } : null))
        : await this.dataSource.getRepository(JuniorProfile).findOne({ where: { userId: user.id } }).then((p) => (p ? { juniorId: p.id } : null));
    if (!owner) return 0;
    await this.adjust(owner, amount, CreditReason.WELCOME, user.id, 'Créditos de bienvenida');
    return amount;
  }
}
