import api from './api';

export interface ExamView { id: number; total: number; answered: number; generating: boolean; nextIdx: number | null; secondsPerQuestion: number; startedAt: string; status: string }
export interface ExamStatus {
  canStart: boolean; reason: 'in_progress' | 'cooldown' | 'no_stack' | 'ai_unavailable' | null; nextAllowedAt: string | null;
  secondsPerQuestion: number; questionsCount: number; cooldownDays: number;
  current: ExamView | null; last: { id: number; score: number; level: string; feedback: string; submittedAt: string } | null;
  retake: { enabled: boolean; priceUsd: number; paypalMode: string };
}
export interface RetakeOrder { id: number; reference: string | null; amountUsd: number; status: 'pending' | 'paid' | 'cancelled'; paidAt: string | null; createdAt: string }
export interface Question { ready: true; idx: number; total: number; topic: string; text: string; options: string[]; servedAt: string; deadline: string; secondsLeft: number }
/** La pregunta todavía se está generando: el cliente vuelve a pedirla en un momento. */
export interface QuestionPending { ready: false; done: boolean; available: number; total: number }
export interface AnswerResult { ok: boolean; timedOut: boolean; answered: number; total: number; done: boolean }
export interface ExamAnswerDetail {
  idx: number; topic: string; question: string; options: string[];
  choice: number | null; correct: number | null; isCorrect: boolean | null; explanation: string | null;
  durationSec: number | null; timedOut: boolean; score: number | null;
}
export interface ExamDetail { id: number; status: string; score: number | null; level: string | null; feedback: string | null; startedAt: string; submittedAt: string | null; tabSwitches: number; flags: string[] | null; error: string | null; answers: ExamAnswerDetail[] }

export const TOPIC_LABEL: Record<string, string> = { fundamentos: 'Fundamentos', framework: 'Tu framework', bases_de_datos: 'Bases de datos', logica: 'Lógica', buenas_practicas: 'Buenas prácticas', proyecto: 'Tu proyecto' };
export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const examService = {
  async status(): Promise<ExamStatus> { return (await api.get('/exams/status')).data; },
  async start(): Promise<{ exam: ExamView; resumed: boolean }> { return (await api.post('/exams/start', {}, { timeout: 120_000 })).data; },
  async question(examId: number, idx: number): Promise<Question | QuestionPending> { return (await api.get(`/exams/${examId}/questions/${idx}`)).data; },
  /** Espera a que la pregunta idx exista (se generan en streaming) y la devuelve. */
  async waitQuestion(examId: number, idx: number, onWait?: (p: QuestionPending) => void): Promise<Question | null> {
    for (let i = 0; i < 90; i++) {
      const r = await this.question(examId, idx);
      if (r.ready) return r;
      if (r.done) return null;
      onWait?.(r);
      await new Promise((res) => setTimeout(res, 1000));
    }
    throw new Error('La pregunta está tardando demasiado. Recarga la página para continuar.');
  },
  async answer(examId: number, idx: number, data: { choice: number | null; durationSec: number; tabSwitches: number }): Promise<AnswerResult> {
    const body = { choice: data.choice ?? undefined, durationSec: data.durationSec, tabSwitches: data.tabSwitches };
    return (await api.post(`/exams/${examId}/answers/${idx}`, body, { timeout: 30_000 })).data;
  },
  async submit(examId: number): Promise<ExamDetail> { return (await api.post(`/exams/${examId}/submit`, {}, { timeout: 60_000 })).data; },
  async regrade(examId: number): Promise<ExamDetail> { return (await api.post(`/exams/${examId}/regrade`, {}, { timeout: 60_000 })).data; },
  async result(examId: number): Promise<ExamDetail> { return (await api.get(`/exams/${examId}`)).data; },
  async createRetakeOrder(): Promise<{ order: RetakeOrder; approveUrl: string | null }> { return (await api.post('/exams/retake/orders', {}, { timeout: 30_000 })).data; },
  async captureRetake(orderId: number): Promise<{ order: RetakeOrder; alreadyPaid: boolean }> { return (await api.post(`/exams/retake/orders/${orderId}/capture`, {}, { timeout: 30_000 })).data; },
  async cancelRetake(orderId: number): Promise<RetakeOrder> { return (await api.post(`/exams/retake/orders/${orderId}/cancel`)).data; },
  async mine(): Promise<Array<{ id: number; status: string; score: number | null; level: string | null; startedAt: string; submittedAt: string | null }>> { return (await api.get('/exams/me')).data; },
};
export default examService;
