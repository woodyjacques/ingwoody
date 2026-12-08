import api from './api';
import type { ProfileReview } from './review';
import type { PublicJunior } from './publicService';

export type JobModality = 'remote' | 'hybrid' | 'onsite';
export type JobType = 'full_time' | 'part_time' | 'internship' | 'freelance';
export type ApplicationStatus = 'sent' | 'accepted' | 'rejected' | 'no_response';

export const MODALITY_LABEL: Record<JobModality, string> = { remote: 'Remoto', hybrid: 'Híbrido', onsite: 'Presencial' };
export const JOB_TYPE_LABEL: Record<JobType, string> = { full_time: 'Tiempo completo', part_time: 'Medio tiempo', internship: 'Pasantía', freelance: 'Freelance' };
export const APPLICATION_LABEL: Record<ApplicationStatus, string> = { sent: 'Enviada', accepted: 'Aceptada', rejected: 'No seleccionada', no_response: 'Sin respuesta · crédito devuelto' };
export const CURRENCIES = ['USD', 'EUR', 'MXN', 'COP', 'ARS', 'CLP', 'PEN', 'DOP', 'BRL'];

export interface PublicJob {
  id: number; slug: string; title: string; description: string; excerpt: string;
  stack: string[]; stackLabels: string[];
  modality: JobModality; modalityLabel: string; type: JobType; typeLabel: string;
  country: string | null; city: string | null;
  salaryMin: number | null; salaryMax: number | null; salaryCurrency: string;
  status: 'open' | 'closed'; createdAt: string;
  company: { id: number; name: string; logoUrl: string | null; country: string; website: string | null; about: string | null; size: string };
}
export interface JobDetail extends PublicJob {
  isOwner: boolean;
  applied: { status: ApplicationStatus; createdAt: string } | null;
  canApply: { ok: boolean; reason: string | null; needCredits?: boolean };
  /** Saldo del junior con sesión (null si no es junior). */
  credits: number | null;
}
export interface OwnerJob extends PublicJob { review: ProfileReview; applications: { total: number; pending: number }; updatedAt: string; closedAt: string | null }
export interface JobInput {
  title: string; description: string; stack: string[]; modality: JobModality; type: JobType;
  country: string | null; city: string | null; salaryMin: number | null; salaryMax: number | null; salaryCurrency: string;
}
export interface JobFilters { stack?: string[]; modality?: string; type?: string; country?: string; q?: string; page?: number }
export interface JobList { items: PublicJob[]; total: number; page: number; pages: number }
export interface Applicant { id: number; status: ApplicationStatus; message: string; createdAt: string; respondedAt: string | null; junior: (PublicJunior & { contactStatus: string | null }) | null; juniorEmail: string | null }
export interface MyApplication { id: number; status: ApplicationStatus; message: string; createdAt: string; respondedAt: string | null; job: PublicJob; companyEmail: string | null }

/** Rango salarial legible, o null si la vacante no lo indica. */
export function salaryText(j: Pick<PublicJob, 'salaryMin' | 'salaryMax' | 'salaryCurrency'>): string | null {
  if (j.salaryMin === null && j.salaryMax === null) return null;
  const f = (n: number) => n.toLocaleString('es');
  if (j.salaryMin !== null && j.salaryMax !== null) return `${f(j.salaryMin)} – ${f(j.salaryMax)} ${j.salaryCurrency}/mes`;
  if (j.salaryMin !== null) return `desde ${f(j.salaryMin)} ${j.salaryCurrency}/mes`;
  return `hasta ${f(j.salaryMax!)} ${j.salaryCurrency}/mes`;
}

const jobsService = {
  async list(f: JobFilters = {}): Promise<JobList> {
    const params: Record<string, string> = {};
    if (f.stack?.length) params.stack = f.stack.join(',');
    if (f.modality) params.modality = f.modality;
    if (f.type) params.type = f.type;
    if (f.country) params.country = f.country;
    if (f.q) params.q = f.q;
    if (f.page) params.page = String(f.page);
    return (await api.get('/jobs', { params })).data;
  },
  async detail(slug: string): Promise<JobDetail> { return (await api.get(`/jobs/${slug}`)).data; },
  async apply(jobId: number, message: string): Promise<{ ok: boolean; credits: number; applied: { status: ApplicationStatus; createdAt: string } }> { return (await api.post(`/jobs/${jobId}/apply`, { message })).data; },
  async myApplications(): Promise<MyApplication[]> { return (await api.get('/jobs/applications/mine')).data; },
  // Empresa
  async mine(): Promise<{ items: OwnerJob[]; maxOpen: number; review: ProfileReview }> { return (await api.get('/jobs/mine')).data; },
  async create(data: JobInput): Promise<OwnerJob> { return (await api.post('/jobs', data)).data; },
  async update(id: number, data: JobInput): Promise<OwnerJob> { return (await api.put(`/jobs/${id}`, data)).data; },
  async setStatus(id: number, status: 'open' | 'closed'): Promise<OwnerJob> { return (await api.patch(`/jobs/${id}/status`, { status })).data; },
  async remove(id: number) { return (await api.delete(`/jobs/${id}`)).data; },
  async applications(id: number): Promise<{ job: OwnerJob; items: Applicant[]; credits: number }> { return (await api.get(`/jobs/${id}/applications`)).data; },
  async accept(jobId: number, appId: number): Promise<{ status: ApplicationStatus; credits: number; juniorEmail: string | null }> { return (await api.post(`/jobs/${jobId}/applications/${appId}/accept`)).data; },
  async reject(jobId: number, appId: number): Promise<{ status: ApplicationStatus; credits: number }> { return (await api.post(`/jobs/${jobId}/applications/${appId}/reject`)).data; },
};
export default jobsService;
