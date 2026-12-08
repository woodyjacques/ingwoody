import { ContactsService } from './contacts.service';
import { ContactStatus } from './entities/contact.entity';

describe('ContactsService.tick (cierre a las 48 h)', () => {
  function build(contact: any) {
    const repo = { find: jest.fn(), save: jest.fn(async (c: any) => c) };
    // Primera consulta: vencidos; segunda: pendientes de recordatorio.
    repo.find.mockResolvedValueOnce([contact]).mockResolvedValueOnce([]);
    const credits = { adjust: jest.fn(async () => 3) };
    const email = { sendContactNoResponse: jest.fn(async () => undefined), sendContactReminder: jest.fn() };
    const service = new ContactsService(repo as any, {} as any, {} as any, {} as any, {} as any, credits as any, email as any, {} as any);
    return { service, repo, credits, email };
  }

  const base = () => ({
    id: 11, companyId: 7, juniorId: 3, status: ContactStatus.SENT, refunded: false, respondedAt: null,
    expiresAt: new Date(Date.now() - 60_000),
    company: { id: 7, contactName: 'Luis', user: { email: 'empresa@example.com' } },
    junior: { id: 3, fullName: 'Ana Pérez' },
  });

  it('marca sin respuesta, devuelve 1 crédito una sola vez y avisa a la empresa', async () => {
    const c = base();
    const { service, credits, email, repo } = build(c);
    await service.tick();
    expect(c.status).toBe(ContactStatus.NO_RESPONSE);
    expect(c.refunded).toBe(true);
    expect(credits.adjust).toHaveBeenCalledTimes(1);
    expect(credits.adjust.mock.calls[0].slice(0, 2)).toEqual([{ companyId: 7 }, 1]);
    expect(email.sendContactNoResponse).toHaveBeenCalledWith('empresa@example.com', 'Luis', 'Ana Pérez', 3);
    expect(repo.save).toHaveBeenCalledWith(c);
  });

  it('no vuelve a devolver el crédito si ya estaba reembolsado', async () => {
    const c = { ...base(), refunded: true };
    const { service, credits, email } = build(c);
    await service.tick();
    expect(c.status).toBe(ContactStatus.NO_RESPONSE);
    expect(credits.adjust).not.toHaveBeenCalled();
    expect(email.sendContactNoResponse).not.toHaveBeenCalled();
  });
});
