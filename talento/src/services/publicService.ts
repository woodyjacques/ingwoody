import api from './api';

export interface ShowcaseJunior { slug: string; fullName: string; photoUrl: string | null; country: string; score: number | null; level: string | null; levelLabel: string | null; stackLabels: string[] }
export interface ShowcaseCompany { name: string; logoUrl: string | null; country: string; website: string | null }
export interface Showcase { juniors: ShowcaseJunior[]; companies: ShowcaseCompany[] }
export interface PublicJunior {
  id: number; fullName: string; slug: string; photoUrl: string | null; country: string;
  stack: string[]; stackLabels: string[]; stackOther: string | null; githubUrl: string | null; linkedinUrl: string | null;
  bio: string | null; score: number | null; level: string | null; levelLabel: string | null;
  cvSummary: { stack: string[]; experienceYears: number | null; experience: string; projects: string[]; education: string; summary: string } | null;
  lastExamAt: string | null; memberSince: string;
  saved?: boolean; contactStatus?: string | null;
}

export interface PublicStats { juniorsEvaluated: number; companies: number; contactsAccepted: number; jobsOpen: number; announcement: string }

const publicService = {
  async stats(): Promise<PublicStats> { return (await api.get('/public/stats')).data; },
  async showcase(): Promise<Showcase> { return (await api.get('/public/showcase')).data; },
  async profile(slug: string): Promise<PublicJunior> { return (await api.get(`/public/juniors/${slug}`)).data; },
};
export default publicService;
