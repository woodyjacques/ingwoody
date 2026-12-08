import { ForbiddenException } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { CreditReason } from './entities/credit-transaction.entity';

/** Simula DataSource.transaction con un manager en memoria para una empresa (id 7) y un junior (id 3). */
function make(companyCredits: number, juniorCredits: number, welcomePackage = 3) {
  const company = { id: 7, credits: companyCredits };
  const junior = { id: 3, credits: juniorCredits, userId: 30 };
  const user = { id: 30, role: 'junior', welcomeCreditsAt: null as Date | null };
  const saved: any[] = [];
  const rowRepo = (row: { credits: number }) => ({ findOne: jest.fn(async () => ({ ...row })), update: jest.fn(async (_w: any, patch: any) => { row.credits = patch.credits; }) });
  const txRepo = { save: jest.fn(async (row: any) => { saved.push(row); return row; }) };
  const packages = { find: jest.fn(async (q: any) => (q?.where?.audience === 'junior' ? [{ credits: 1 }, { credits: 5 }, { credits: 15 }] : [{ credits: 1 }, { credits: 5 }, { credits: 15 }])) };
  const users = { createQueryBuilder: () => ({ update: () => ({ set: (p: any) => ({ where: () => ({ execute: async () => { if (user.welcomeCreditsAt) return { affected: 0 }; user.welcomeCreditsAt = p.welcomeCreditsAt; return { affected: 1 }; } }) }) }) }) };
  const juniorRepo = { ...rowRepo(junior), findOne: jest.fn(async (q: any) => (q?.where?.userId === 30 ? { ...junior } : { ...junior })) };
  const repos: Record<string, any> = { Company: rowRepo(company), JuniorProfile: juniorRepo, CreditTransaction: txRepo, CreditPackage: packages, User: users };
  const manager = { getRepository: (e: any) => repos[e.name] };
  const dataSource = { transaction: jest.fn(async (fn: any) => fn(manager)), getRepository: (e: any) => repos[e.name] } as any;
  const settings = { getNumber: jest.fn(async () => welcomePackage) } as any;
  return { svc: new LedgerService(dataSource, settings), company, junior, user, saved };
}

describe('LedgerService', () => {
  it('descuenta un crédito a la empresa al contactar y deja el movimiento en el libro', async () => {
    const { svc, company, saved } = make(5, 0);
    await expect(svc.adjust({ companyId: 7 }, -1, CreditReason.CONTACT, 99, 'Contacto a Ana')).resolves.toBe(4);
    expect(company.credits).toBe(4);
    expect(saved[0]).toMatchObject({ companyId: 7, juniorId: null, delta: -1, balanceAfter: 4, reason: CreditReason.CONTACT, refId: 99 });
  });

  it('descuenta un crédito al junior al postularse', async () => {
    const { svc, junior, saved } = make(0, 2);
    await expect(svc.adjust({ juniorId: 3 }, -1, CreditReason.APPLICATION, 5, 'Postulación')).resolves.toBe(1);
    expect(junior.credits).toBe(1);
    expect(saved[0]).toMatchObject({ companyId: null, juniorId: 3, delta: -1, reason: CreditReason.APPLICATION });
  });

  it('rechaza quedar en negativo y no escribe nada', async () => {
    const { svc, junior, saved } = make(0, 0);
    await expect(svc.adjust({ juniorId: 3 }, -1, CreditReason.APPLICATION, 1)).rejects.toBeInstanceOf(ForbiddenException);
    expect(junior.credits).toBe(0);
    expect(saved).toHaveLength(0);
  });

  it('la bienvenida regala los créditos del tercer paquete una sola vez', async () => {
    const { svc, junior, user, saved } = make(0, 0);
    await expect(svc.grantWelcome({ id: 30, role: 'junior' } as any)).resolves.toBe(15);
    expect(junior.credits).toBe(15);
    expect(user.welcomeCreditsAt).not.toBeNull();
    expect(saved[0]).toMatchObject({ juniorId: 3, delta: 15, reason: CreditReason.WELCOME, refId: 30 });
    await expect(svc.grantWelcome({ id: 30, role: 'junior' } as any)).resolves.toBe(0);
    expect(junior.credits).toBe(15);
  });

  it('con el regalo apagado (paquete 0) no da nada', async () => {
    const { svc, junior } = make(0, 0, 0);
    await expect(svc.grantWelcome({ id: 30, role: 'junior' } as any)).resolves.toBe(0);
    expect(junior.credits).toBe(0);
  });
});
