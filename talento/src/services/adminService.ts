import api from './api';
import type { ExamDetail } from './examService';
import type { ProfileReview, ReviewStatus } from './review';
import type { OwnerJob } from './jobsService';

export interface EmailUsage { provider: 'gmail' | 'resend'; from: string; sentToday: number; dailyLimit: number; sentMonth: number; monthlyLimit: number; available: boolean }
export interface Metrics {
  juniors: { total: number; verified: number; profilesComplete: number; evaluated: number; avgScore: number };
  companies: { total: number; verified: number };
  exams: { total: number; last30d: number };
  views: number;
  contacts: { sent: number; accepted: number; rejected: number; noResponse: number; acceptanceRate: number };
  credits: { ordersPaid: number; sold: number; revenueUsd: number; pendingOrders: number };
  review: { juniorsPending: number; juniorsRejected: number; companiesPending: number; companiesRejected: number; jobsPending: number; jobsRejected: number; duplicatesPending: number };
  jobs: { open: number; applications: number; accepted: number };
  services: { email: boolean; emailProvider: 'gmail' | 'resend' | 'none'; emailUsage: EmailUsage[]; storage: boolean; ai: boolean; aiModel: string };
}
export interface Paged<T> { total: number; page: number; pages: number; items: T[] }
export interface AdminJunior { id: number; userId: number; fullName: string; slug: string; email: string; country: string; stack: string[]; score: number | null; level: string | null; isPublic: boolean; viewsCount: number; lastExamAt: string | null; status: string; isVerified: boolean; createdAt: string; hasPhoto: boolean; hasCv: boolean; credits: number; review: ProfileReview; duplicates: string[]; welcomeCreditsAt: string | null }
export interface AdminCompany { id: number; userId: number; name: string; logoUrl: string | null; about: string | null; email: string; contactName: string; country: string; size: string; website: string | null; credits: number; contacts: number; status: string; isVerified: boolean; createdAt: string; lastSearch: unknown; review: ProfileReview; duplicates: string[]; welcomeCreditsAt: string | null }
export interface AdminRetake { id: number; reference: string | null; amountUsd: number; status: 'pending' | 'paid' | 'cancelled'; paidAt: string | null; createdAt: string; note: string | null; junior: { id: number; fullName: string; slug: string } }
export interface AdminExam { id: number; status: string; score: number | null; level: string | null; tabSwitches: number; flags: string[] | null; createdAt: string; submittedAt: string | null; error: string | null; junior: { id: number; fullName: string; slug: string } }
export interface AdminOrder { id: number; packageName: string; credits: number; amountUsd: number; method: string; status: string; reference: string | null; paidAt: string | null; createdAt: string; note: string | null; company: { id: number; name: string; contactName: string; email: string; credits: number } | null; junior: { id: number; name: string; slug: string; email: string; credits: number } | null }
export interface SettingRow { key: string; label: string; value: string; defaultValue: string; multiline: boolean; number: boolean }

const adminService = {
  async metrics(): Promise<Metrics> { return (await api.get('/admin/metrics')).data; },
  async ai(): Promise<{ model: string; configured: boolean; spentToday: number; dailyBudget: number; last30d: Array<{ purpose: string; calls: string; inputTokens: string; outputTokens: string; costUsd: string; errors: string }> }> { return (await api.get('/admin/ai')).data; },
  async juniors(q = '', page = 1, status: ReviewStatus | '' = ''): Promise<Paged<AdminJunior>> { return (await api.get('/admin/juniors', { params: { q: q || undefined, page, status: status || undefined } })).data; },
  async reviewJunior(id: number, status: 'approved' | 'rejected', note?: string): Promise<ProfileReview> { return (await api.patch(`/admin/juniors/${id}/review`, { status, note })).data; },
  async rerunJuniorReview(id: number): Promise<ProfileReview> { return (await api.post(`/admin/juniors/${id}/review/run`, {}, { timeout: 60_000 })).data; },
  async junior(id: number): Promise<any> { return (await api.get(`/admin/juniors/${id}`)).data; },
  async allowRetake(id: number) { return (await api.post(`/admin/juniors/${id}/allow-retake`)).data; },
  async examPolicy(id: number, data: { cooldownDays?: number | null; retakeAt?: string | null }): Promise<{ ok: boolean; message: string; nextAllowedAt: string | null }> { return (await api.patch(`/admin/juniors/${id}/exam-policy`, data)).data; },
  async companies(q = '', page = 1, status: ReviewStatus | '' = ''): Promise<Paged<AdminCompany>> { return (await api.get('/admin/companies', { params: { q: q || undefined, page, status: status || undefined } })).data; },
  async reviewCompany(id: number, status: 'approved' | 'rejected', note?: string): Promise<ProfileReview> { return (await api.patch(`/admin/companies/${id}/review`, { status, note })).data; },
  async rerunCompanyReview(id: number): Promise<ProfileReview> { return (await api.post(`/admin/companies/${id}/review/run`, {}, { timeout: 60_000 })).data; },
  async adjustCredits(companyId: number, delta: number, note: string) { return (await api.post(`/admin/companies/${companyId}/credits`, { delta, note })).data; },
  async adjustJuniorCredits(juniorId: number, delta: number, note: string) { return (await api.post(`/admin/juniors/${juniorId}/credits`, { delta, note })).data; },
  async checkDuplicates(userId: number): Promise<{ duplicates: string[] }> { return (await api.post(`/admin/users/${userId}/duplicates/check`)).data; },
  async clearDuplicates(userId: number): Promise<{ ok: boolean; welcomeCredits: number }> { return (await api.post(`/admin/users/${userId}/duplicates/clear`)).data; },
  async jobs(status: ReviewStatus | '' = '', page = 1): Promise<Paged<OwnerJob>> { return (await api.get('/admin/jobs', { params: { status: status || undefined, page } })).data; },
  async reviewJob(id: number, status: 'approved' | 'rejected', note?: string): Promise<ProfileReview> { return (await api.patch(`/admin/jobs/${id}/review`, { status, note })).data; },
  async rerunJobReview(id: number): Promise<ProfileReview> { return (await api.post(`/admin/jobs/${id}/review/run`, {}, { timeout: 60_000 })).data; },
  async removeJob(id: number) { return (await api.delete(`/admin/jobs/${id}`)).data; },
  async exams(status = '', page = 1): Promise<Paged<AdminExam>> { return (await api.get('/admin/exams', { params: { status: status || undefined, page } })).data; },
  async exam(id: number): Promise<ExamDetail & { junior: { id: number; fullName: string; slug: string; email: string; stack: string[] } }> { return (await api.get(`/admin/exams/${id}`)).data; },
  async contacts(status = ''): Promise<any[]> { return (await api.get('/admin/contacts', { params: { status: status || undefined } })).data; },
  async orders(status = ''): Promise<AdminOrder[]> { return (await api.get('/admin/orders', { params: { status: status || undefined } })).data; },
  async examRetakes(status = ''): Promise<AdminRetake[]> { return (await api.get('/admin/exam-retakes', { params: { status: status || undefined } })).data; },
  async cancelOrder(id: number, note?: string) { return (await api.post(`/admin/orders/${id}/cancel`, { note })).data; },
  async packages(): Promise<Array<{ id: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number; audience: 'company' | 'junior' }>> { return (await api.get('/admin/packages')).data; },
  async savePackages(packages: Array<{ id?: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number; audience: 'company' | 'junior' }>) { return (await api.put('/admin/packages', { packages })).data; },
  async settings(): Promise<SettingRow[]> { return (await api.get('/admin/settings')).data; },
  async saveSetting(key: string, value: string) { return (await api.put('/admin/settings', { key, value })).data; },
  async suspend(userId: number, suspended: boolean, reason?: string) { return (await api.patch(`/admin/users/${userId}/suspend`, { suspended, reason })).data; },
  async verify(userId: number) { return (await api.post(`/admin/users/${userId}/verify`)).data; },
  async deleteUser(userId: number): Promise<{ ok: boolean; message: string }> { return (await api.delete(`/admin/users/${userId}`)).data; },
};
export default adminService;
