import api from './api';

export interface PublicJunior {
  id: number; fullName: string; slug: string; photoUrl: string | null; country: string; city: string | null;
  stack: string[]; stackLabels: string[]; stackOther: string | null; githubUrl: string | null; linkedinUrl: string | null;
  bio: string | null; score: number | null; level: string | null; levelLabel: string | null; clipUrl: string | null;
  highlightTranscript: string | null; cvSummary: { stack: string[]; experienceYears: number | null; experience: string; projects: string[]; education: string; summary: string } | null;
  lastExamAt: string | null; memberSince: string;
  saved?: boolean; contactStatus?: string | null;
}

export interface PublicStats { juniorsEvaluated: number; companies: number; contactsAccepted: number; announcement: string }

const publicService = {
  async stats(): Promise<PublicStats> { return (await api.get('/public/stats')).data; },
  async profile(slug: string): Promise<PublicJunior> { return (await api.get(`/public/juniors/${slug}`)).data; },
};
export default publicService;
