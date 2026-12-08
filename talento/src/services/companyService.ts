import api from './api';
import type { PublicJunior } from './publicService';
import type { ProfileReview } from './review';

export interface MyCompany { id: number; name: string; country: string; website: string | null; size: string; contactName: string; about: string | null; logoUrl: string | null; storageReady: boolean; review: ProfileReview; credits: number; lastSearch: { stack?: string[]; level?: string; country?: string } | null; createdAt: string; stats: { contacts: number; accepted: number; pending: number; saved: number } }
export interface SearchFilters { stack?: string[]; level?: string; country?: string; q?: string; page?: number }
export interface SearchResult { items: PublicJunior[]; total: number; page: number; pages: number }

const companyService = {
  async me(): Promise<MyCompany> { return (await api.get('/companies/me')).data; },
  async update(data: Partial<Pick<MyCompany, 'name' | 'country' | 'website' | 'size' | 'contactName' | 'about'>>): Promise<MyCompany> { return (await api.put('/companies/me', data)).data; },
  async uploadLogo(file: File): Promise<{ logoUrl: string }> {
    const fd = new FormData(); fd.append('file', file);
    return (await api.post('/companies/me/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  async removeLogo(): Promise<{ logoUrl: null }> { return (await api.delete('/companies/me/logo')).data; },
  async search(f: SearchFilters): Promise<SearchResult> {
    const params: Record<string, string> = {};
    if (f.stack?.length) params.stack = f.stack.join(',');
    if (f.level) params.level = f.level;
    if (f.country) params.country = f.country;
    if (f.q) params.q = f.q;
    if (f.page) params.page = String(f.page);
    return (await api.get('/companies/search', { params })).data;
  },
  async countries(): Promise<string[]> { return (await api.get('/companies/countries')).data; },
  async saved(): Promise<PublicJunior[]> { return (await api.get('/companies/me/saved')).data; },
  async save(juniorId: number) { return (await api.post(`/companies/me/saved/${juniorId}`)).data; },
  async unsave(juniorId: number) { return (await api.delete(`/companies/me/saved/${juniorId}`)).data; },
};
export default companyService;
