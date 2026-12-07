import api from './api';

export interface ExamView { id: number; total: number; answered: number; nextIdx: number | null; secondsPerQuestion: number; startedAt: string; status: string }
export interface ExamStatus {
  canStart: boolean; reason: 'in_progress' | 'cooldown' | 'no_stack' | 'ai_unavailable' | null; nextAllowedAt: string | null; secondsPerQuestion: number;
  current: ExamView | null; last: { id: number; score: number; level: string; feedback: string; submittedAt: string } | null; whisperEnabled: boolean;
}
export interface Question { idx: number; total: number; topic: string; text: string; servedAt: string; deadline: string; secondsLeft: number }
export interface AnswerResult { ok: boolean; timedOut: boolean; answered: number; total: number; done: boolean }
export interface ExamAnswerDetail { idx: number; topic: string; question: string; transcript: string | null; durationSec: number | null; timedOut: boolean; score: number | null; rubric: { correctitud: number; claridad: number; profundidad: number } | null; feedback: string | null; isHighlight: boolean; audioUrl?: string | null }
export interface ExamDetail { id: number; status: string; score: number | null; level: string | null; feedback: string | null; startedAt: string; submittedAt: string | null; tabSwitches: number; flags: string[] | null; error: string | null; answers: ExamAnswerDetail[] }

export const TOPIC_LABEL: Record<string, string> = { fundamentos: 'Fundamentos', framework: 'Tu framework', bases_de_datos: 'Bases de datos', logica: 'Lógica', proyecto: 'Tu proyecto', buenas_practicas: 'Buenas prácticas' };

const examService = {
  async status(): Promise<ExamStatus> { return (await api.get('/exams/status')).data; },
  async start(): Promise<{ exam: ExamView; resumed: boolean }> { return (await api.post('/exams/start', {}, { timeout: 90_000 })).data; },
  async question(examId: number, idx: number): Promise<Question> { return (await api.get(`/exams/${examId}/questions/${idx}`)).data; },
  async answer(examId: number, idx: number, data: { transcript: string; durationSec: number; tabSwitches: number }, audio: Blob | null): Promise<AnswerResult> {
    const fd = new FormData();
    fd.append('transcript', data.transcript);
    fd.append('durationSec', String(data.durationSec));
    fd.append('tabSwitches', String(data.tabSwitches));
    if (audio && audio.size > 0) fd.append('audio', audio, `respuesta-${idx}.webm`);
    return (await api.post(`/exams/${examId}/answers/${idx}`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60_000 })).data;
  },
  async submit(examId: number): Promise<ExamDetail> { return (await api.post(`/exams/${examId}/submit`, {}, { timeout: 120_000 })).data; },
  async regrade(examId: number): Promise<ExamDetail> { return (await api.post(`/exams/${examId}/regrade`, {}, { timeout: 120_000 })).data; },
  async result(examId: number): Promise<ExamDetail> { return (await api.get(`/exams/${examId}`)).data; },
  async mine(): Promise<Array<{ id: number; status: string; score: number | null; level: string | null; startedAt: string; submittedAt: string | null }>> { return (await api.get('/exams/me')).data; },
  async transcribe(audio: Blob): Promise<{ text: string }> {
    const fd = new FormData(); fd.append('audio', audio, 'audio.webm');
    return (await api.post('/exams/transcribe', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60_000 })).data;
  },
};
export default examService;
