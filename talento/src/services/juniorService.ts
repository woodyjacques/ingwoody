import api from './api';

export interface CvSummary { stack: string[]; experienceYears: number | null; experience: string; projects: string[]; education: string; summary: string; suggestions: string[] }

export interface MyProfile {
  id: number; userId: number; fullName: string; slug: string; photoKey: string | null; photoUrl: string | null; country: string; city: string | null;
  stack: string[]; stackOther: string | null; githubUrl: string | null; linkedinUrl: string | null; bio: string | null;
  cvKey: string | null; cvUrl: string | null; cvSummary: CvSummary | null; speaksSpanish: boolean; isPublic: boolean; viewsCount: number;
  score: number | null; level: string | null; levelLabel: string | null; clipUrl: string | null; highlightTranscript: string | null; lastExamAt: string | null;
  createdAt: string; profileComplete: boolean; missing: string[]; storageReady: boolean; aiReady: boolean;
}

export interface JuniorStats { views: number; companies: number; contacts: number; accepted: number }

const juniorService = {
  async me(): Promise<MyProfile> { return (await api.get('/juniors/me')).data; },
  async stats(): Promise<JuniorStats> { return (await api.get('/juniors/me/stats')).data; },
  async update(data: Partial<Pick<MyProfile, 'fullName' | 'country' | 'city' | 'stack' | 'stackOther' | 'githubUrl' | 'linkedinUrl' | 'bio' | 'speaksSpanish'>>): Promise<MyProfile> {
    return (await api.put('/juniors/me', data)).data;
  },
  async setVisibility(isPublic: boolean) { return (await api.patch('/juniors/me/visibility', { isPublic })).data; },
  async uploadPhoto(file: File): Promise<{ photoUrl: string }> {
    const fd = new FormData(); fd.append('file', file);
    return (await api.post('/juniors/me/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  async uploadCv(file: File): Promise<{ cvUrl: string; cvSummary: CvSummary | null; textExtracted: boolean }> {
    const fd = new FormData(); fd.append('file', file);
    return (await api.post('/juniors/me/cv', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120_000 })).data;
  },
  async deleteAccount() { return (await api.delete('/juniors/me')).data; },
};
export default juniorService;
