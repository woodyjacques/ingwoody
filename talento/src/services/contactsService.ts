import api from './api';

export type ContactStatus = 'sent' | 'accepted' | 'rejected' | 'no_response';
export const CONTACT_STATUS_LABEL: Record<ContactStatus, string> = { sent: 'Enviado', accepted: 'Aceptado', rejected: 'Rechazado', no_response: 'Sin respuesta' };

export interface CompanyContact { id: number; status: ContactStatus; message: string; createdAt: string; expiresAt: string; respondedAt: string | null; refunded: boolean; junior: { id: number; fullName: string; slug: string; photoUrl: string | null; country: string; score: number | null; levelLabel: string | null; stackLabels: string[] } | null; juniorEmail: string | null }
export interface JuniorContact { id: number; token?: string; status: ContactStatus; message: string; createdAt: string; expiresAt: string; respondedAt: string | null; company: { id: number; name: string; country: string; website: string | null; size: string; contactName: string; about: string | null; logoUrl: string | null }; companyEmail: string | null }
export interface TokenContact extends JuniorContact { juniorName: string; expired: boolean }

const contactsService = {
  async create(juniorId: number, message: string): Promise<{ contact: CompanyContact; credits: number; message: string }> { return (await api.post('/contacts', { juniorId, message })).data; },
  async forCompany(): Promise<CompanyContact[]> { return (await api.get('/contacts/company')).data; },
  async forJunior(): Promise<JuniorContact[]> { return (await api.get('/contacts/junior')).data; },
  async byToken(token: string): Promise<TokenContact> { return (await api.get(`/contacts/t/${token}`)).data; },
  async respond(token: string, action: 'aceptar' | 'rechazar'): Promise<{ status: ContactStatus; already: boolean; companyEmail: string | null }> { return (await api.post(`/contacts/t/${token}/respond`, { action })).data; },
};
export default contactsService;
