import { ProfileReviewService } from './profile-review.service';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { Company } from '../companies/entities/company.entity';
import { Job, JobModality, JobStatus, JobType } from '../jobs/entities/job.entity';
import { ReviewStatus } from './review.types';

function junior(over: Partial<JuniorProfile> = {}): JuniorProfile {
  const p = new JuniorProfile();
  Object.assign(p, {
    id: 1, userId: 10, fullName: 'Ana Pérez', country: 'CO', city: null, stack: ['react'], stackOther: null, githubUrl: 'https://github.com/ana', linkedinUrl: null,
    bio: 'Me gusta React', photoKey: 'fotos/1.jpg', cvSummary: null, reviewStatus: ReviewStatus.PENDING, reviewNote: null, reviewIssues: null, reviewedBy: null, reviewedAt: null, reviewHash: null,
    user: { id: 10, email: 'ana@example.com' },
  }, over);
  return p;
}

function company(over: Partial<Company> = {}): Company {
  const c = new Company();
  Object.assign(c, {
    id: 2, userId: 20, name: 'Acme', country: 'MX', website: null, size: '1-10', contactName: 'Luis', logoKey: null, about: null,
    reviewStatus: ReviewStatus.PENDING, reviewNote: null, reviewIssues: null, reviewedBy: null, reviewedAt: null, reviewHash: null,
    user: { id: 20, email: 'luis@example.com', isVerified: true },
  }, over);
  return c;
}

function job(over: Partial<Job> = {}): Job {
  const j = new Job();
  Object.assign(j, {
    id: 3, companyId: 2, slug: 'dev-junior-abc', title: 'Desarrollador junior React', description: 'Buscamos junior con ganas de aprender React y Node para un equipo pequeño.', stack: ['react'], modality: JobModality.REMOTE, type: JobType.FULL_TIME,
    country: null, city: null, salaryMin: null, salaryMax: null, salaryCurrency: 'USD', status: JobStatus.OPEN,
    reviewStatus: ReviewStatus.PENDING, reviewNote: null, reviewIssues: null, reviewedBy: null, reviewedAt: null, reviewHash: null,
    company: company(),
  }, over);
  return j;
}

function build(aiImpl: jest.Mock, configured = true) {
  const juniors = { save: jest.fn(async (x) => x), update: jest.fn(), findOne: jest.fn() };
  const companies = { save: jest.fn(async (x) => x), update: jest.fn(), findOne: jest.fn() };
  const jobs = { save: jest.fn(async (x) => x), update: jest.fn(), findOne: jest.fn() };
  const ai = { isConfigured: () => configured, run: aiImpl };
  const email = { sendReviewResult: jest.fn(async () => true), sendJobReviewResult: jest.fn(async () => true), notifyAdmin: jest.fn(async () => true) };
  const duplicates = { refresh: jest.fn(async () => [] as string[]), pending: jest.fn(() => [] as string[]) };
  const svc = new ProfileReviewService(juniors as any, companies as any, jobs as any, ai as any, email as any, duplicates as any);
  return { svc, juniors, companies, jobs, ai, email, duplicates };
}

describe('ProfileReviewService', () => {
  it('aprueba al junior cuando la IA aprueba y avisa por correo', async () => {
    const ai = jest.fn(async () => ({ approved: true, reason: 'Todo en orden.', issues: [] }));
    const { svc, email } = build(ai);
    const p = junior();
    const v = await svc.reviewJunior(p);
    expect(v.status).toBe(ReviewStatus.APPROVED);
    expect(p.reviewedBy).toBe('ai');
    expect(p.reviewHash).toHaveLength(64);
    expect(ai).toHaveBeenCalledWith('review', 10, expect.objectContaining({ schema: expect.any(Object) }));
    expect(email.sendReviewResult).toHaveBeenCalledWith('ana@example.com', 'Ana Pérez', 'junior', true, 'Todo en orden.', []);
    expect(email.notifyAdmin).not.toHaveBeenCalled();
  });

  it('rechaza con hasta 3 correcciones y avisa al admin', async () => {
    const ai = jest.fn(async () => ({ approved: false, reason: 'La bio trae tu teléfono.', issues: ['Quita el teléfono', 'b', 'c', 'd'] }));
    const { svc, email } = build(ai);
    const p = junior({ bio: 'Llámame al 555' });
    const v = await svc.reviewJunior(p);
    expect(v.status).toBe(ReviewStatus.REJECTED);
    expect(v.issues).toEqual(['Quita el teléfono', 'b', 'c']);
    expect(email.notifyAdmin).toHaveBeenCalled();
  });

  it('no vuelve a gastar IA si el contenido no cambió', async () => {
    const ai = jest.fn(async () => ({ approved: true, reason: 'ok', issues: [] }));
    const { svc } = build(ai);
    const p = junior();
    await svc.reviewJunior(p);
    await svc.reviewJunior(p);
    expect(ai).toHaveBeenCalledTimes(1);
    p.bio = 'Cambié mi bio';
    await svc.reviewJunior(p);
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it('deja pendiente y sin huella si la IA falla (para reintentar), sin bajar a un aprobado', async () => {
    const ai = jest.fn(async () => { throw new Error('caída'); });
    const { svc, email } = build(ai);
    const p = junior();
    const v = await svc.reviewJunior(p);
    expect(v.status).toBe(ReviewStatus.PENDING);
    expect(p.reviewHash).toBeNull();
    expect(v.note).toMatch(/cola/);
    expect(email.sendReviewResult).not.toHaveBeenCalled();

    const ok = junior({ reviewStatus: ReviewStatus.APPROVED, reviewHash: 'viejo' });
    const v2 = await svc.reviewJunior(ok);
    expect(v2.status).toBe(ReviewStatus.APPROVED);
  });

  it('un junior incompleto no se revisa y queda pendiente con la nota de qué falta', async () => {
    const ai = jest.fn();
    const { svc } = build(ai);
    const v = await svc.reviewJunior(junior({ githubUrl: null, reviewStatus: ReviewStatus.APPROVED, reviewHash: 'x' }));
    expect(ai).not.toHaveBeenCalled();
    expect(v.status).toBe(ReviewStatus.PENDING);
    expect(v.ready).toBe(false);
    expect(v.note).toMatch(/Completa tu perfil/);
  });

  it('revisa empresas solo con el correo confirmado', async () => {
    const ai = jest.fn(async () => ({ approved: true, reason: 'Empresa real.', issues: [] }));
    const { svc, email } = build(ai);
    const sinVerificar = company({ user: { id: 20, email: 'x@x.com', isVerified: false } as any });
    expect((await svc.reviewCompany(sinVerificar)).ready).toBe(false);
    expect(ai).not.toHaveBeenCalled();
    const v = await svc.reviewCompany(company());
    expect(v.status).toBe(ReviewStatus.APPROVED);
    expect(email.sendReviewResult).toHaveBeenCalledWith('luis@example.com', 'Luis', 'company', true, 'Empresa real.', []);
  });

  it('la decisión manual del admin vale hasta que cambie el contenido', async () => {
    const ai = jest.fn(async () => ({ approved: false, reason: 'no', issues: ['x'] }));
    const { svc, companies } = build(ai);
    const c = company();
    companies.findOne.mockResolvedValue(c);
    const v = await svc.setCompany(2, ReviewStatus.APPROVED, 'Conozco a la empresa');
    expect(v.status).toBe(ReviewStatus.APPROVED);
    expect(v.reviewedBy).toBe('admin');
    await svc.reviewCompany(c);
    expect(ai).not.toHaveBeenCalled();
    c.about = 'Nueva descripción';
    await svc.reviewCompany(c);
    expect(ai).toHaveBeenCalledTimes(1);
    expect(c.reviewStatus).toBe(ReviewStatus.REJECTED);
  });

  it('revisa vacantes y avisa a la persona de contacto de la empresa', async () => {
    const ai = jest.fn(async () => ({ approved: false, reason: 'Pide pagar inscripción.', issues: ['Quita el cobro'] }));
    const { svc, email } = build(ai);
    const j = job({ description: 'Paga 50 USD de inscripción y gana dinero rápido programando desde casa sin experiencia.' });
    const v = await svc.reviewJob(j);
    expect(v.status).toBe(ReviewStatus.REJECTED);
    expect(ai).toHaveBeenCalledWith('review', 20, expect.objectContaining({ system: expect.stringContaining('vacante') }));
    expect(email.sendJobReviewResult).toHaveBeenCalledWith('luis@example.com', 'Luis', j.title, false, 'Pide pagar inscripción.', ['Quita el cobro']);
    expect(email.notifyAdmin).toHaveBeenCalledWith(expect.stringContaining('Vacante rechazada'), expect.any(Array));
    await svc.reviewJob(j);
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it('sin IA configurada todo queda pendiente para el admin', async () => {
    const { svc } = build(jest.fn(), false);
    const v = await svc.reviewJunior(junior());
    expect(v.status).toBe(ReviewStatus.PENDING);
  });

  it('si la cuenta parece duplicada no gasta IA: queda pendiente para revisión manual y avisa al admin', async () => {
    const ai = jest.fn(async () => ({ approved: true, reason: 'ok', issues: [] }));
    const { svc, email, duplicates } = build(ai);
    duplicates.refresh.mockResolvedValue(['Mismo GitHub que otro@example.com (#9)']);
    const p = junior();
    const v = await svc.reviewJunior(p);
    expect(v.status).toBe(ReviewStatus.PENDING);
    expect(ai).not.toHaveBeenCalled();
    expect(p.reviewHash).toHaveLength(64);
    expect(email.notifyAdmin).toHaveBeenCalledTimes(1);
    // Segunda pasada con el mismo contenido: no vuelve a avisar.
    await svc.reviewJunior(p, true);
    expect(email.notifyAdmin).toHaveBeenCalledTimes(1);
  });
});
