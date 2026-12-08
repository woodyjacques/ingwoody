import { ForbiddenException } from '@nestjs/common';
import { CreditsService } from './credits.service';
import { CreditReason } from './entities/credit-transaction.entity';

/** Simula DataSource.transaction con un manager en memoria. */
function makeService(initialCredits: number) {
  const company = { id: 7, credits: initialCredits };
  const saved: any[] = [];
  const companyRepo = { findOne: jest.fn(async () => ({ ...company })), update: jest.fn(async (_w: any, patch: any) => { company.credits = patch.credits; }) };
  const txRepo = { save: jest.fn(async (row: any) => { saved.push(row); return row; }) };
  const manager = { getRepository: (entity: any) => (entity.name === 'Company' ? companyRepo : txRepo) };
  const dataSource = { transaction: jest.fn(async (fn: any) => fn(manager)) } as any;
  const service = new CreditsService({} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, dataSource, {} as any);
  return { service, company, saved };
}

describe('CreditsService.adjust', () => {
  it('descuenta un crédito al contactar y deja el movimiento en el libro', async () => {
    const { service, company, saved } = makeService(5);
    const after = await service.adjust(7, -1, CreditReason.CONTACT, 99, 'Contacto a Ana');
    expect(after).toBe(4);
    expect(company.credits).toBe(4);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ companyId: 7, delta: -1, balanceAfter: 4, reason: CreditReason.CONTACT, refId: 99 });
  });

  it('devuelve el crédito en un reembolso', async () => {
    const { service, company } = makeService(0);
    await expect(service.adjust(7, 1, CreditReason.REFUND, 99, 'Sin respuesta')).resolves.toBe(1);
    expect(company.credits).toBe(1);
  });

  it('rechaza quedar en negativo y no escribe nada', async () => {
    const { service, company, saved } = makeService(0);
    await expect(service.adjust(7, -1, CreditReason.CONTACT, 1)).rejects.toBeInstanceOf(ForbiddenException);
    expect(company.credits).toBe(0);
    expect(saved).toHaveLength(0);
  });
});
