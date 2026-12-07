import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Exam, ExamQuestion, ExamStatus } from './entities/exam.entity';
import { ExamAnswer } from './entities/exam-answer.entity';
import { JuniorProfile, levelFromScore } from '../juniors/entities/junior-profile.entity';
import { JuniorsService } from '../juniors/juniors.service';
import { AiService } from '../ai/ai.service';
import { StorageService } from '../storage/storage.service';
import { EmailService } from '../email/email.service';
import { UsersService } from '../users/users.service';
import { AnswerDto } from './dto/answer.dto';
import { GRADE_SCHEMA, GRADE_SYSTEM, QUESTIONS_SCHEMA, QUESTIONS_SYSTEM, gradeUser, questionsUser } from './exam-prompts';
import { addDays, randomToken } from '../common/utils/text';

const AUDIO_MAX = 3 * 1024 * 1024;
const AUDIO_TYPES = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/aac', 'video/webm'];
const GRACE_SECONDS = 20;

interface GradeOutput {
  answers: Array<{ idx: number; correctitud: number; claridad: number; profundidad: number; score: number; feedback: string }>;
  overallFeedback: string;
  highlightIdx: number;
}

@Injectable()
export class ExamsService {
  private readonly logger = new Logger(ExamsService.name);
  readonly secondsPerQuestion = Number(process.env.EXAM_QUESTION_SECONDS) || 90;
  readonly cooldownDays = Number(process.env.EXAM_COOLDOWN_DAYS) || 30;

  constructor(
    @InjectRepository(Exam) private readonly exams: Repository<Exam>,
    @InjectRepository(ExamAnswer) private readonly answers: Repository<ExamAnswer>,
    @InjectRepository(JuniorProfile) private readonly profiles: Repository<JuniorProfile>,
    private readonly juniors: JuniorsService,
    private readonly ai: AiService,
    private readonly storage: StorageService,
    private readonly email: EmailService,
    private readonly users: UsersService,
  ) {}

  // ───────────── Estado ─────────────

  async status(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const current = await this.currentExam(p.id);
    const last = await this.exams.findOne({ where: { juniorId: p.id, status: ExamStatus.GRADED }, order: { createdAt: 'DESC' } });
    const nextAllowedAt = p.lastExamAt ? addDays(p.lastExamAt, this.cooldownDays) : null;
    const cooldownActive = Boolean(nextAllowedAt && nextAllowedAt > new Date());
    return {
      canStart: !current && !cooldownActive && p.stack.length > 0 && this.ai.isConfigured(),
      reason: current ? 'in_progress' : cooldownActive ? 'cooldown' : !p.stack.length ? 'no_stack' : !this.ai.isConfigured() ? 'ai_unavailable' : null,
      nextAllowedAt,
      secondsPerQuestion: this.secondsPerQuestion,
      current: current ? this.viewExam(current) : null,
      last: last ? { id: last.id, score: last.score, level: last.level, feedback: last.feedback, submittedAt: last.submittedAt } : null,
      whisperEnabled: process.env.WHISPER_ENABLED === 'true' && Boolean(process.env.OPENAI_API_KEY),
    };
  }

  private async currentExam(juniorId: number): Promise<Exam | null> {
    const exam = await this.exams.findOne({ where: { juniorId, status: ExamStatus.IN_PROGRESS }, relations: { answers: true }, order: { createdAt: 'DESC' } });
    if (!exam) return null;
    // Un examen abandonado caduca: n preguntas × (tiempo + margen) + 15 minutos.
    const maxMs = (exam.questions.length * (exam.secondsPerQuestion + 60) + 15 * 60) * 1000;
    if (Date.now() - exam.startedAt.getTime() > maxMs) {
      exam.status = ExamStatus.EXPIRED;
      await this.exams.save(exam);
      return null;
    }
    exam.answers.sort((a, b) => a.idx - b.idx);
    return exam;
  }

  private viewExam(exam: Exam) {
    const answered = exam.answers.filter((a) => a.answeredAt).length;
    return {
      id: exam.id,
      total: exam.questions.length,
      answered,
      nextIdx: answered < exam.questions.length ? answered : null,
      secondsPerQuestion: exam.secondsPerQuestion,
      startedAt: exam.startedAt,
      status: exam.status,
    };
  }

  // ───────────── Inicio ─────────────

  async start(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const existing = await this.currentExam(p.id);
    if (existing) return { exam: this.viewExam(existing), resumed: true };
    if (p.lastExamAt && addDays(p.lastExamAt, this.cooldownDays) > new Date()) {
      throw new ForbiddenException(`Solo puedes presentar un examen cada ${this.cooldownDays} días.`);
    }
    if (!p.stack.length) throw new BadRequestException('Antes de presentar el examen elige tu stack en el perfil.');
    if (!this.ai.isConfigured()) throw new ServiceUnavailableException('El examen no está disponible en este momento.');

    const out = await this.ai.run<{ questions: Array<{ topic: string; text: string }> }>('questions', userId, {
      system: QUESTIONS_SYSTEM,
      user: questionsUser(p.stack, p.stackOther, randomToken(6)),
      schema: QUESTIONS_SCHEMA,
      maxTokens: 2500,
    });
    const list = (out.questions || []).slice(0, 8);
    if (list.length < 6) throw new ServiceUnavailableException('No pudimos generar el examen. Intenta de nuevo en un momento.');
    // Orden aleatorio, pero la de "proyecto" siempre al final para cerrar la entrevista.
    const shuffled = list.filter((q) => q.topic !== 'proyecto').sort(() => Math.random() - 0.5).concat(list.filter((q) => q.topic === 'proyecto'));
    const questions: ExamQuestion[] = shuffled.map((q, idx) => ({ idx, topic: q.topic, text: q.text }));

    const exam = this.exams.create({
      juniorId: p.id,
      status: ExamStatus.IN_PROGRESS,
      questions,
      secondsPerQuestion: this.secondsPerQuestion,
      startedAt: new Date(),
      answers: questions.map((q) => this.answers.create({ idx: q.idx, topic: q.topic, question: q.text })),
    });
    await this.exams.save(exam);
    return { exam: this.viewExam(exam), resumed: false };
  }

  private async ownExam(userId: number, examId: number): Promise<Exam> {
    const p = await this.juniors.byUserId(userId);
    const exam = await this.exams.findOne({ where: { id: examId, juniorId: p.id }, relations: { answers: true } });
    if (!exam) throw new NotFoundException('Examen no encontrado');
    exam.answers.sort((a, b) => a.idx - b.idx);
    return exam;
  }

  /** Entrega la pregunta idx solo si es la siguiente sin responder (no se puede volver atrás ni saltar). */
  async question(userId: number, examId: number, idx: number) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status !== ExamStatus.IN_PROGRESS) throw new BadRequestException('Este examen ya terminó');
    const answered = exam.answers.filter((a) => a.answeredAt).length;
    if (idx !== answered) throw new BadRequestException(`La pregunta en curso es la ${answered + 1}`);
    const a = exam.answers[idx];
    if (!a) throw new NotFoundException('Pregunta no encontrada');
    if (!a.servedAt) {
      a.servedAt = new Date();
      await this.answers.save(a);
    }
    const deadline = new Date(a.servedAt.getTime() + exam.secondsPerQuestion * 1000);
    return { idx, total: exam.questions.length, topic: a.topic, text: a.question, servedAt: a.servedAt, deadline, secondsLeft: Math.max(0, Math.round((deadline.getTime() - Date.now()) / 1000)) };
  }

  async answer(userId: number, examId: number, idx: number, dto: AnswerDto, audio?: Express.Multer.File) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status !== ExamStatus.IN_PROGRESS) throw new BadRequestException('Este examen ya terminó');
    const a = exam.answers[idx];
    if (!a) throw new NotFoundException('Pregunta no encontrada');
    if (a.answeredAt) throw new BadRequestException('Esta pregunta ya fue respondida');
    if (!a.servedAt) throw new BadRequestException('Primero debes pedir la pregunta');

    const elapsed = (Date.now() - a.servedAt.getTime()) / 1000;
    a.timedOut = elapsed > exam.secondsPerQuestion + GRACE_SECONDS;
    a.transcript = (dto.transcript || '').trim().slice(0, 6000) || null;
    a.durationSec = dto.durationSec ?? Math.min(Math.round(elapsed), exam.secondsPerQuestion);
    a.answeredAt = new Date();

    if (audio && audio.size > 0) {
      if (audio.size > AUDIO_MAX) throw new BadRequestException('El audio no puede pesar más de 3 MB');
      if (!AUDIO_TYPES.some((t) => audio.mimetype.startsWith(t.split(';')[0]))) throw new BadRequestException(`Formato de audio no permitido (${audio.mimetype})`);
      if (this.storage.isConfigured()) {
        const ext = audio.mimetype.includes('ogg') ? 'ogg' : audio.mimetype.includes('mp4') || audio.mimetype.includes('m4a') ? 'm4a' : audio.mimetype.includes('mpeg') ? 'mp3' : audio.mimetype.includes('wav') ? 'wav' : 'webm';
        try {
          a.audioKey = await this.storage.upload(this.storage.key('audios', userId, ext), audio.buffer, audio.mimetype);
        } catch (e: any) {
          this.logger.warn(`Audio no guardado: ${e?.message}`);
        }
      }
    }
    if (dto.tabSwitches && dto.tabSwitches > exam.tabSwitches) {
      exam.tabSwitches = dto.tabSwitches;
      await this.exams.update({ id: exam.id }, { tabSwitches: exam.tabSwitches });
    }
    await this.answers.save(a);
    const answered = exam.answers.filter((x) => x.answeredAt).length;
    return { ok: true, timedOut: a.timedOut, answered, total: exam.questions.length, done: answered >= exam.questions.length };
  }

  // ───────────── Entrega y calificación ─────────────

  async submit(userId: number, examId: number) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status === ExamStatus.GRADED) return this.result(userId, examId);
    if (exam.status !== ExamStatus.IN_PROGRESS) throw new BadRequestException('Este examen ya terminó');
    const pending = exam.answers.filter((a) => !a.answeredAt);
    if (pending.length) throw new BadRequestException(`Te faltan ${pending.length} pregunta${pending.length === 1 ? '' : 's'} por responder`);

    exam.status = ExamStatus.SUBMITTED;
    exam.submittedAt = new Date();
    await this.exams.save(exam);

    const p = await this.profiles.findOneOrFail({ where: { id: exam.juniorId }, relations: { user: true } });
    const flags: string[] = [];
    if (exam.tabSwitches > 0) flags.push(`cambió de pestaña ${exam.tabSwitches} vez/veces`);
    const timedOut = exam.answers.filter((a) => a.timedOut).length;
    if (timedOut) flags.push(`${timedOut} respuesta(s) fuera de tiempo`);
    const tooFast = exam.answers.filter((a) => a.durationSec !== null && a.durationSec < 8 && (a.transcript?.length || 0) > 400).length;
    if (tooFast) flags.push(`${tooFast} respuesta(s) muy largas para el tiempo hablado (posible texto pegado)`);
    exam.flags = flags;

    try {
      const out = await this.ai.run<GradeOutput>('grade', userId, {
        system: GRADE_SYSTEM,
        user: gradeUser(p.stack, exam.answers.map((a) => ({ idx: a.idx, topic: a.topic, question: a.question, transcript: a.transcript || '', timedOut: a.timedOut, durationSec: a.durationSec }))),
        schema: GRADE_SCHEMA,
        maxTokens: 4000,
      });
      const byIdx = new Map(out.answers.map((x) => [x.idx, x]));
      for (const a of exam.answers) {
        const g = byIdx.get(a.idx);
        if (!g) continue;
        a.rubric = { correctitud: g.correctitud, claridad: g.claridad, profundidad: g.profundidad };
        a.score = Math.max(0, Math.min(100, Math.round(g.score)));
        a.feedback = g.feedback;
        a.isHighlight = false;
      }
      const scored = exam.answers.filter((a) => a.score !== null);
      const total = Math.round(scored.reduce((s, a) => s + (a.score || 0), 0) / Math.max(1, scored.length));
      let highlight = exam.answers.find((a) => a.idx === out.highlightIdx) || null;
      // La mejor respuesta con audio, si la elegida por la IA no lo tiene.
      if (highlight && !highlight.audioKey) highlight = [...exam.answers].filter((a) => a.audioKey).sort((a, b) => (b.score || 0) - (a.score || 0))[0] || highlight;
      if (highlight) highlight.isHighlight = true;

      exam.score = total;
      exam.level = levelFromScore(total);
      exam.feedback = out.overallFeedback;
      exam.status = ExamStatus.GRADED;
      await this.exams.save(exam);

      p.score = total;
      p.level = exam.level;
      p.lastExamAt = exam.submittedAt;
      p.highlightClipKey = highlight?.audioKey || null;
      p.highlightTranscript = highlight?.transcript || null;
      await this.profiles.save(p);

      this.email.sendExamResult(p.user.email, p.fullName, total, exam.level, out.overallFeedback, p.slug).catch(() => undefined);
    } catch (e: any) {
      exam.status = ExamStatus.FAILED;
      exam.error = String(e?.message || e).slice(0, 250);
      await this.exams.save(exam);
      this.logger.error(`Calificación falló (examen ${exam.id}): ${exam.error}`);
      throw new ServiceUnavailableException('No pudimos calificar el examen ahora. Tus respuestas quedaron guardadas; intenta "Calificar de nuevo" en unos minutos.');
    }
    return this.result(userId, examId);
  }

  /** Reintenta calificar un examen que quedó en FAILED (sin pedir nuevas respuestas). */
  async regrade(userId: number, examId: number) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status !== ExamStatus.FAILED) throw new BadRequestException('Este examen no necesita recalificación');
    exam.status = ExamStatus.IN_PROGRESS;
    await this.exams.save(exam);
    return this.submit(userId, examId);
  }

  async result(userId: number, examId: number) {
    const exam = await this.ownExam(userId, examId);
    return this.detail(exam, false);
  }

  async detail(exam: Exam, withAudio: boolean) {
    const answers = await Promise.all(
      exam.answers.map(async (a) => ({
        idx: a.idx,
        topic: a.topic,
        question: a.question,
        transcript: a.transcript,
        durationSec: a.durationSec,
        timedOut: a.timedOut,
        score: a.score,
        rubric: a.rubric,
        feedback: a.feedback,
        isHighlight: a.isHighlight,
        audioUrl: withAudio ? await this.storage.urlFor(a.audioKey) : undefined,
      })),
    );
    return {
      id: exam.id,
      status: exam.status,
      score: exam.score,
      level: exam.level,
      feedback: exam.feedback,
      startedAt: exam.startedAt,
      submittedAt: exam.submittedAt,
      tabSwitches: exam.tabSwitches,
      flags: exam.flags,
      error: exam.error,
      answers,
    };
  }

  async mine(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const list = await this.exams.find({ where: { juniorId: p.id }, order: { createdAt: 'DESC' }, take: 12 });
    return list.map((e) => ({ id: e.id, status: e.status, score: e.score, level: e.level, startedAt: e.startedAt, submittedAt: e.submittedAt }));
  }

  // ───────────── Whisper (opcional, de pago) ─────────────

  async transcribe(audio?: Express.Multer.File): Promise<{ text: string }> {
    if (process.env.WHISPER_ENABLED !== 'true' || !process.env.OPENAI_API_KEY) {
      throw new ServiceUnavailableException('La transcripción en servidor no está activada. Usa la transcripción del navegador.');
    }
    if (!audio || !audio.size) throw new BadRequestException('Adjunta el audio');
    if (audio.size > AUDIO_MAX) throw new BadRequestException('El audio no puede pesar más de 3 MB');
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(audio.buffer)], { type: audio.mimetype }), audio.originalname || 'audio.webm');
    form.append('model', process.env.WHISPER_MODEL || 'whisper-1');
    form.append('language', 'es');
    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: form,
    });
    if (!res.ok) {
      this.logger.error(`Whisper ${res.status}: ${await res.text()}`);
      throw new ServiceUnavailableException('No se pudo transcribir el audio');
    }
    const data = (await res.json()) as { text: string };
    return { text: data.text || '' };
  }
}
