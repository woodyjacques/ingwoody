import api from './api';

export type Role = 'junior' | 'company' | 'admin';

export interface SessionUser {
  id: number;
  email: string;
  role: Role;
  status: 'active' | 'suspended';
  isVerified: boolean;
  createdAt: string;
  junior: { id: number; fullName: string; slug: string; photoKey: string | null; score: number | null; level: string | null; isPublic: boolean; profileComplete: boolean; credits: number } | null;
  company: { id: number; name: string; credits: number; logoUrl: string | null } | null;
}

export interface RegisterJunior { email: string; password: string; fullName: string; country: string; birthDate: string; githubUrl?: string }
export interface RegisterCompany { email: string; password: string; companyName: string; country: string; website?: string; size: string; contactName: string }

const authService = {
  async registerJunior(data: RegisterJunior) { return (await api.post('/auth/register/junior', data)).data; },
  async registerCompany(data: RegisterCompany) { return (await api.post('/auth/register/company', data)).data; },
  async login(email: string, password: string): Promise<{ token: string; user: SessionUser }> {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('talento.token', data.token);
    localStorage.setItem('talento.user', JSON.stringify(data.user));
    return data;
  },
  async verifyEmail(token: string): Promise<{ token: string; user: SessionUser }> {
    const { data } = await api.post('/auth/verify-email', { token });
    localStorage.setItem('talento.token', data.token);
    localStorage.setItem('talento.user', JSON.stringify(data.user));
    return data;
  },
  async resendVerification(email: string) { return (await api.post('/auth/resend-verification', { email })).data; },
  async forgotPassword(email: string) { return (await api.post('/auth/forgot-password', { email })).data; },
  async resetPassword(token: string, password: string) { return (await api.post('/auth/reset-password', { token, password })).data; },
  async changePassword(currentPassword: string, newPassword: string) { return (await api.post('/auth/change-password', { currentPassword, newPassword })).data; },
  /** Correo y/o contraseña en un solo guardado; la contraseña actual solo hace falta para cambiar la contraseña. */
  async updateAccount(data: { currentPassword?: string; email?: string; newPassword?: string }): Promise<{ ok: boolean; message: string; user: SessionUser }> {
    const { data: r } = await api.patch('/auth/account', data);
    localStorage.setItem('talento.user', JSON.stringify(r.user));
    return r;
  },
  async me(): Promise<SessionUser> {
    const { data } = await api.get('/auth/me');
    localStorage.setItem('talento.user', JSON.stringify(data));
    return data;
  },
  logout() {
    localStorage.removeItem('talento.token');
    localStorage.removeItem('talento.user');
  },
  token(): string | null { return localStorage.getItem('talento.token'); },
  cachedUser(): SessionUser | null {
    try { return JSON.parse(localStorage.getItem('talento.user') || 'null'); } catch { return null; }
  },
};

export default authService;

/** A dónde va cada rol después de entrar. */
export const homeFor = (role?: Role | null) => (role === 'admin' ? '/admin' : role === 'company' ? '/empresa' : role === 'junior' ? '/junior' : '/');
