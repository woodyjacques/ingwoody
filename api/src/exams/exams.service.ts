import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Exam, ExamQuestion, ExamStatus } from './entities/exam.entity';
import { ExamAnswer } from './entities/exam-answer.entity';
import { ExamRetakeOrder, RetakeOrderStatus } from './entities/exam-retake-order.entity';
import { PaypalService } from '../credits/paypal.service';
import { URL_FRONTEND } from '../url';
import { JuniorProfile, levelFromScore } from '../juniors/entities/junior-profile.entity';
import { JuniorsService } from '../juniors/juniors.service';
import { AiService } from '../ai/ai.service';
import { EmailService } from '../email/email.service';
import { ProfileReviewService } from '../reviews/profile-review.service';
import { SettingsService } from '../settings/settings.service';
import { AnswerDto } from './dto/answer.dto';
import { EXAM_OPTIONS, EXAM_QUESTIONS, EXAM_TOPICS, QUESTIONS_SCHEMA, QUESTIONS_SYSTEM, questionsUser } from './exam-prompts';
import { addDays, randomToken } from '../common/utils/text';
import { extractCompleteItems } from '../common/utils/json-stream';

const GRACE_SECONDS = 10;
/** Si la generación no avanza en este tiempo se da por terminada con lo que haya. */
const GENERATION_STALL_MS = 3 * 60_000;

const TOPIC_LABEL: Record<string, string> = {
  fundamentos: 'fundamentos',
  framework: 'tu framework',
  bases_de_datos: 'bases de datos',
  logica: 'lógica',
  buenas_practicas: 'buenas prácticas',
};

interface GeneratedQuestion {
  topic: string;
  text: string;
  options: string[];
  correct: number;
  explanation: string;
}

@Injectable()
export class ExamsService {
  private readonly logger = new Logger(ExamsService.name);
  readonly secondsPerQuestion = Number(process.env.EXAM_QUESTION_SECONDS) || 45;
  /** Respaldo si la configuración está vacía. El valor vigente sale de `cooldownDaysFor`. */
  readonly defaultCooldownDays = Number(process.env.EXAM_COOLDOWN_DAYS) || 30;

  constructor(
    @InjectRepository(Exam) private readonly exams: Repository<Exam>,
    @InjectRepository(ExamAnswer) private readonly answers: Repository<ExamAnswer>,
    @InjectRepository(JuniorProfile) private readonly profiles: Repository<JuniorProfile>,
    @InjectRepository(ExamRetakeOrder) private readonly retakes: Repository<ExamRetakeOrder>,
    private readonly paypal: PaypalService,
    private readonly juniors: JuniorsService,
    private readonly ai: AiService,
    private readonly email: EmailService,
    private readonly reviews: ProfileReviewService,
    readonly settings: SettingsService,
  ) {}

  // ───────────── Política de repetición (general + individual) ─────────────

  async cooldownDaysFor(p: JuniorProfile): Promise<number> {
    if (p.examCooldownDays !== null && p.examCooldownDays !== undefined) return p.examCooldownDays;
    return this.settings.getNumber('exam.cooldownDays', this.defaultCooldownDays);
  }

  /** Fecha desde la que puede volver a presentar (null = ya puede). La excepción puntual manda sobre la espera. */
  async nextAllowedFor(p: JuniorProfile): Promise<Date | null> {
    if (p.examRetakeAt) return p.examRetakeAt;
    if (!p.lastExamAt) return null;
    return addDays(p.lastExamAt, await this.cooldownDaysFor(p));
  }

  // ───────────── Estado ─────────────

  async status(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const current = await this.currentExam(p.id);
    const last = await this.exams.findOne({ where: { juniorId: p.id, status: ExamStatus.GRADED }, order: { createdAt: 'DESC' } });
    const nextAllowedAt = await this.nextAllowedFor(p);
    const cooldownActive = Boolean(nextAllowedAt && nextAllowedAt > new Date());
    return {
      canStart: !current && !cooldownActive && p.stack.length > 0 && this.ai.isConfigured(),
      reason: current ? 'in_progress' : cooldownActive ? 'cooldown' : !p.stack.length ? 'no_stack' : !this.ai.isConfigured() ? 'ai_unavailable' : null,
      nextAllowedAt,
      secondsPerQuestion: this.secondsPerQuestion,
      questionsCount: EXAM_QUESTIONS,
      cooldownDays: await this.cooldownDaysFor(p),
      current: current ? this.viewExam(current) : null,
      last: last ? { id: last.id, score: last.score, level: last.level, feedback: last.feedback, submittedAt: last.submittedAt } : null,
      retake: await this.retakeInfo(),
    };
  }

  // ───────────── Repetir sin esperar (pago con PayPal) ─────────────

  async retakeInfo() {
    const priceUsd = await this.settings.getNumber('exam.retakePriceUsd', 0);
    return { enabled: priceUsd > 0 && this.paypal.isConfigured(), priceUsd, paypalMode: this.paypal.mode };
  }

  private retakeReference(id: number): string {
    return `REP-${String(id).padStart(6, '0')}`;
  }

  /** Crea el pedido y devuelve el enlace de PayPal. Solo tiene sentido mientras la espera está activa. */
  async createRetakeOrder(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const info = await this.retakeInfo();
    if (!info.enabled) throw new BadRequestException('Repetir sin esperar no está disponible por ahora.');
    const nextAllowedAt = await this.nextAllowedFor(p);
    if (!nextAllowedAt || nextAllowedAt <= new Date()) throw new BadRequestException('Ya puedes presentar el examen sin pagar.');
    if (await this.currentExam(p.id)) throw new BadRequestException('Termina el examen que tienes en curso.');

    // Reutilizamos un pedido pendiente reciente en vez de crear uno por cada clic.
    const amount = info.priceUsd.toFixed(2);
    const order = await this.retakes.save(this.retakes.create({ juniorId: p.id, amountUsd: amount, status: RetakeOrderStatus.PENDING }));
    order.reference = this.retakeReference(order.id);
    const pp = await this.paypal.createOrder(
      amount,
      order.reference,
      'Talento · repetir el examen técnico sin esperar',
      `${URL_FRONTEND}/junior/examen?orden=${order.id}&estado=aprobado`,
      `${URL_FRONTEND}/junior/examen?orden=${order.id}&estado=cancelado`,
    );
    order.paypalOrderId = pp.id;
    await this.retakes.save(order);
    return { order: this.retakeView(order), approveUrl: pp.approveUrl };
  }

  /** El junior vuelve de PayPal: capturamos y abrimos el examen. */
  async captureRetake(userId: number, orderId: number) {
    const p = await this.juniors.byUserId(userId);
    const order = await this.retakes.findOne({ where: { id: orderId, juniorId: p.id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.status === RetakeOrderStatus.PAID) return { order: this.retakeView(order), alreadyPaid: true };
    if (!order.paypalOrderId) throw new BadRequestException('Este pedido no tiene pago de PayPal');
    const cap = await this.paypal.captureOrder(order.paypalOrderId);
    if (cap.status !== 'COMPLETED' && cap.captureStatus !== 'COMPLETED') {
      throw new BadRequestException(`El pago no se completó (estado ${cap.captureStatus || cap.status}).`);
    }
    await this.markRetakePaid(order, cap.captureId || null, 'PayPal', cap.amount);
    return { order: this.retakeView(await this.retakes.findOneByOrFail({ id: order.id })), alreadyPaid: false };
  }

  /**
   * Marca el pedido como pagado y habilita el examen de inmediato. Idempotente y atómico (UPDATE condicional):
   * webhook y regreso del navegador pueden llegar a la vez sin duplicar nada. Si el monto no coincide, no habilita.
   */
  private async markRetakePaid(order: ExamRetakeOrder, captureId: string | null, note: string, paidAmount?: string) {
    if (order.status === RetakeOrderStatus.PAID) return;
    if (paidAmount !== undefined && Math.abs(Number(paidAmount) - Number(order.amountUsd)) > 0.005) {
      this.logger.error(`Repetición ${order.reference}: PayPal capturó US$${paidAmount} pero el pedido es de US$${order.amountUsd}. No se habilita.`);
      await this.retakes.update({ id: order.id }, { note: `Monto no coincide: PayPal US$${paidAmount} vs US$${order.amountUsd} (captura ${captureId || '?'})` });
      throw new BadRequestException('El monto pagado no coincide con el pedido. Escríbenos y lo revisamos.');
    }
    const res = await this.retakes.update(
      { id: order.id, status: In([RetakeOrderStatus.PENDING, RetakeOrderStatus.CANCELLED]) },
      { status: RetakeOrderStatus.PAID, paidAt: new Date(), paypalCaptureId: captureId, note },
    );
    if (!res.affected) return;
    await this.profiles.update({ id: order.juniorId }, { examRetakeAt: new Date() });
    // Si tenía un examen a medias lo cerramos para que empiece limpio.
    await this.exams.update({ juniorId: order.juniorId, status: ExamStatus.IN_PROGRESS }, { status: ExamStatus.EXPIRED });
    this.logger.log(`Repetición pagada ${order.reference} (junior ${order.juniorId})`);
  }

  async cancelRetake(userId: number, orderId: number) {
    const p = await this.juniors.byUserId(userId);
    const order = await this.retakes.findOne({ where: { id: orderId, juniorId: p.id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.status === RetakeOrderStatus.PENDING) {
      order.status = RetakeOrderStatus.CANCELLED;
      order.note = 'Cancelado por el junior';
      await this.retakes.save(order);
    }
    return this.retakeView(order);
  }

  /** Lo llama el webhook de PayPal cuando el evento no corresponde a un pedido de créditos. Devuelve true si lo atendió. */
  async handlePaypalEvent(type: string, ppOrderId: string | undefined, reference: string | undefined, resourceId: string | undefined, amount?: string): Promise<boolean> {
    let order: ExamRetakeOrder | null = null;
    if (ppOrderId) order = await this.retakes.findOne({ where: { paypalOrderId: ppOrderId } });
    if (!order && reference) order = await this.retakes.findOne({ where: { reference } });
    if (!order) return false;
    if (order.status !== RetakeOrderStatus.PENDING) return true;
    if (type === 'CHECKOUT.ORDER.APPROVED') {
      const cap = await this.paypal.captureOrder(order.paypalOrderId!).catch(() => null);
      if (cap && (cap.status === 'COMPLETED' || cap.captureStatus === 'COMPLETED')) await this.markRetakePaid(order, cap.captureId || null, 'PayPal (webhook)', cap.amount);
    } else if (type === 'PAYMENT.CAPTURE.COMPLETED') {
      await this.markRetakePaid(order, resourceId || null, 'PayPal (webhook)', amount);
    }
    return true;
  }

  private retakeView(o: ExamRetakeOrder) {
    return { id: o.id, reference: o.reference, amountUsd: Number(o.amountUsd), status: o.status, paidAt: o.paidAt, createdAt: o.createdAt };
  }

  /** Para el admin: pagos de repetición con el nombre del junior. */
  async allRetakeOrders(status?: string) {
    const where = status ? { status: status as RetakeOrderStatus } : {};
    const list = await this.retakes.find({ where, relations: { junior: true }, order: { createdAt: 'DESC' }, take: 200 });
    return list.map((o) => ({ ...this.retakeView(o), note: o.note, junior: { id: o.junior.id, fullName: o.junior.fullName, slug: o.junior.slug } }));
  }

  private async currentExam(juniorId: number): Promise<Exam | null> {
    const exam = await this.exams.findOne({ where: { juniorId, status: ExamStatus.IN_PROGRESS }, relations: { answers: true }, order: { createdAt: 'DESC' } });
    if (!exam) return null;
    // Generación atascada (reinicio del servidor, fallo de red): se cierra con lo que haya.
    if (exam.generating && Date.now() - exam.updatedAt.getTime() > GENERATION_STALL_MS) {
      await this.finishGeneration(exam.id, 'La generación se interrumpió');
      const again = await this.exams.findOne({ where: { id: exam.id }, relations: { answers: true } });
      if (!again || again.status !== ExamStatus.IN_PROGRESS) return null;
      again.answers.sort((a, b) => a.idx - b.idx);
      return again;
    }
    // Un examen abandonado caduca: n preguntas × (tiempo + margen) + 15 minutos.
    const maxMs = (Math.max(exam.questions.length, EXAM_QUESTIONS) * (exam.secondsPerQuestion + 60) + 15 * 60) * 1000;
    const legacy = exam.questions.some((q) => !Array.isArray(q.options));
    if (legacy || Date.now() - exam.startedAt.getTime() > maxMs) {
      exam.status = ExamStatus.EXPIRED;
      await this.exams.save(exam);
      return null;
    }
    exam.answers.sort((a, b) => a.idx - b.idx);
    return exam;
  }

  private viewExam(exam: Exam) {
    const answered = exam.answers.filter((a) => a.answeredAt).length;
    const total = exam.generating ? Math.max(exam.questions.length, EXAM_QUESTIONS) : exam.questions.length;
    return {
      id: exam.id,
      total,
      answered,
      generating: exam.generating,
      nextIdx: answered < total ? answered : null,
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
    const nextAllowedAt = await this.nextAllowedFor(p);
    if (nextAllowedAt && nextAllowedAt > new Date()) {
      throw new ForbiddenException(`Podrás repetir el examen a partir del ${nextAllowedAt.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}.`);
    }
    if (!p.stack.length) throw new BadRequestException('Antes de presentar el examen elige tu stack en el perfil.');
    if (!this.ai.isConfigured()) throw new ServiceUnavailableException('El examen no está disponible en este momento.');

    // El examen se crea vacío y las preguntas van llegando en streaming: el junior empieza con la primera.
    const exam = await this.exams.save(
      this.exams.create({ juniorId: p.id, status: ExamStatus.IN_PROGRESS, questions: [], generating: true, secondsPerQuestion: this.secondsPerQuestion, startedAt: new Date(), answers: [] }),
    );
    void this.generateQuestions(exam.id, userId, p);
    return { exam: this.viewExam(exam), resumed: false };
  }

  /** Pide las preguntas a la IA y las va guardando una a una según llegan. Corre en segundo plano. */
  private async generateQuestions(examId: number, userId: number, p: JuniorProfile) {
    let persisted = 0;
    let saving: Promise<void> = Promise.resolve();
    const seen = new Set<string>();
    const persistNew = (raw: unknown[]) => {
      // Encadenamos los guardados para no escribir el JSON de preguntas en paralelo.
      saving = saving.then(async () => {
        for (const item of raw.slice(persisted)) {
          const q = item as GeneratedQuestion;
          persisted += 1;
          if (!this.validQuestion(q) || seen.has(q.text.trim().toLowerCase())) continue;
          seen.add(q.text.trim().toLowerCase());
          const exam = await this.exams.findOneByOrFail({ id: examId });
          if (exam.status !== ExamStatus.IN_PROGRESS || exam.questions.length >= EXAM_QUESTIONS) return;
          const order = q.options.map((_, i) => i).sort(() => Math.random() - 0.5);
          const idx = exam.questions.length;
          const question: ExamQuestion = { idx, topic: q.topic, text: q.text.trim(), options: order.map((i) => q.options[i].trim()), correct: order.indexOf(q.correct), explanation: q.explanation.trim() };
          await this.answers.save(this.answers.create({ examId, idx, topic: question.topic, question: question.text }));
          await this.exams.update({ id: examId }, { questions: [...exam.questions, question] });
        }
      }).catch((e) => this.logger.warn(`No se pudo guardar una pregunta del examen ${examId}: ${e?.message}`));
    };

    try {
      await this.ai.run<{ questions: GeneratedQuestion[] }>('questions', userId, {
        system: QUESTIONS_SYSTEM,
        user: questionsUser(p.stack, p.stackOther, randomToken(6)),
        schema: QUESTIONS_SCHEMA,
        maxTokens: 6000,
        thinking: 'disabled',
        onText: (text) => {
          const items = extractCompleteItems(text, 'questions');
          if (items.length > persisted) persistNew(items);
        },
      });
      await saving;
      await this.finishGeneration(examId, null);
    } catch (e: any) {
      await saving;
      await this.finishGeneration(examId, String(e?.message || e).slice(0, 250));
    }
  }

  /** Cierra la generación: si no alcanzó el mínimo, el examen caduca y el junior puede volver a intentar. */
  private async finishGeneration(examId: number, error: string | null) {
    const exam = await this.exams.findOneBy({ id: examId });
    if (!exam || !exam.generating) return;
    if (exam.questions.length < 6) {
      await this.exams.update({ id: examId }, { generating: false, status: ExamStatus.EXPIRED, error: error || 'No se generaron suficientes preguntas' });
      this.logger.error(`Examen ${examId} descartado: ${exam.questions.length} preguntas (${error || 'sin detalle'})`);
      return;
    }
    await this.exams.update({ id: examId }, { generating: false, error });
  }

  private validQuestion(q: GeneratedQuestion): boolean {
    return Boolean(
      q &&
        (EXAM_TOPICS as readonly string[]).includes(q.topic) &&
        typeof q.text === 'string' && q.text.trim().length > 10 &&
        Array.isArray(q.options) && q.options.length === EXAM_OPTIONS && q.options.every((o) => typeof o === 'string' && o.trim()) &&
        new Set(q.options.map((o) => o.trim().toLowerCase())).size === EXAM_OPTIONS &&
        Number.isInteger(q.correct) && q.correct >= 0 && q.correct < EXAM_OPTIONS &&
        typeof q.explanation === 'string',
    );
  }

  private async ownExam(userId: number, examId: number): Promise<Exam> {
    const p = await this.juniors.byUserId(userId);
    const exam = await this.exams.findOne({ where: { id: examId, juniorId: p.id }, relations: { answers: true } });
    if (!exam) throw new NotFoundException('Examen no encontrado');
    exam.answers.sort((a, b) => a.idx - b.idx);
    return exam;
  }

  /** Entrega la pregunta idx (sin la respuesta correcta) solo si es la siguiente sin responder. Si aún se está generando, avisa para que el cliente reintente. */
  async question(userId: number, examId: number, idx: number) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status === ExamStatus.EXPIRED && exam.error) throw new ServiceUnavailableException('No pudimos preparar el examen. Vuelve a intentarlo en un momento.');
    if (exam.status !== ExamStatus.IN_PROGRESS) throw new BadRequestException('Este examen ya terminó');
    const answered = exam.answers.filter((a) => a.answeredAt).length;
    if (idx !== answered) throw new BadRequestException(`La pregunta en curso es la ${answered + 1}`);
    const a = exam.answers[idx];
    const q = exam.questions[idx];
    if (!a || !q) {
      if (exam.generating) return { ready: false as const, done: false, available: exam.questions.length, total: Math.max(exam.questions.length, EXAM_QUESTIONS) };
      // La generación terminó con menos preguntas de las previstas y ya respondió todas: toca entregar.
      if (answered >= exam.questions.length) return { ready: false as const, done: true, available: exam.questions.length, total: exam.questions.length };
      throw new NotFoundException('Pregunta no encontrada');
    }
    if (!a.servedAt) {
      a.servedAt = new Date();
      await this.answers.save(a);
    }
    const deadline = new Date(a.servedAt.getTime() + exam.secondsPerQuestion * 1000);
    return {
      ready: true as const,
      idx,
      total: exam.generating ? Math.max(exam.questions.length, EXAM_QUESTIONS) : exam.questions.length,
      topic: a.topic,
      text: a.question,
      options: q.options,
      servedAt: a.servedAt,
      deadline,
      secondsLeft: Math.max(0, Math.round((deadline.getTime() - Date.now()) / 1000)),
    };
  }

  async answer(userId: number, examId: number, idx: number, dto: AnswerDto) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status !== ExamStatus.IN_PROGRESS) throw new BadRequestException('Este examen ya terminó');
    const a = exam.answers[idx];
    const q = exam.questions[idx];
    if (!a || !q) throw new NotFoundException('Pregunta no encontrada');
    if (a.answeredAt) throw new BadRequestException('Esta pregunta ya fue respondida');
    if (!a.servedAt) throw new BadRequestException('Primero debes pedir la pregunta');

    const elapsed = (Date.now() - a.servedAt.getTime()) / 1000;
    a.timedOut = elapsed > exam.secondsPerQuestion + GRACE_SECONDS;
    // Fuera de tiempo no cuenta la elección: evita responder con calma desde otra pestaña.
    a.choice = !a.timedOut && dto.choice !== undefined && dto.choice >= 0 && dto.choice < q.options.length ? dto.choice : null;
    a.durationSec = Math.min(Math.round(elapsed), exam.secondsPerQuestion + GRACE_SECONDS);
    a.answeredAt = new Date();

    if (dto.tabSwitches && dto.tabSwitches > exam.tabSwitches) {
      exam.tabSwitches = dto.tabSwitches;
      await this.exams.update({ id: exam.id }, { tabSwitches: exam.tabSwitches });
    }
    await this.answers.save(a);
    const fresh = await this.exams.findOneByOrFail({ id: exam.id });
    const answered = exam.answers.filter((x) => x.answeredAt).length;
    const total = fresh.generating ? Math.max(fresh.questions.length, EXAM_QUESTIONS) : fresh.questions.length;
    return { ok: true, timedOut: a.timedOut, answered, total, done: !fresh.generating && answered >= fresh.questions.length };
  }

  // ───────────── Entrega y calificación (sin IA: se corrige en el servidor) ─────────────

  async submit(userId: number, examId: number) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status === ExamStatus.GRADED) return this.result(userId, examId);
    if (exam.status !== ExamStatus.IN_PROGRESS && exam.status !== ExamStatus.SUBMITTED && exam.status !== ExamStatus.FAILED) {
      throw new BadRequestException('Este examen ya terminó');
    }
    if (exam.generating) throw new BadRequestException('Todavía se están preparando preguntas. Espera un momento.');
    const pending = exam.answers.filter((a) => !a.answeredAt);
    if (pending.length) throw new BadRequestException(`Te faltan ${pending.length} pregunta${pending.length === 1 ? '' : 's'} por responder`);

    exam.submittedAt = exam.submittedAt || new Date();
    this.grade(exam);
    exam.status = ExamStatus.GRADED;
    exam.error = null;
    await this.exams.save(exam);

    const p = await this.profiles.findOneOrFail({ where: { id: exam.juniorId }, relations: { user: true } });
    p.score = exam.score;
    p.level = exam.level;
    p.lastExamAt = exam.submittedAt;
    p.examRetakeAt = null; // la excepción puntual se consume al presentar
    await this.profiles.save(p);
    this.reviews.queueJunior(p.id);

    this.email.sendExamResult(p.user.email, p.fullName, exam.score!, exam.level!, exam.feedback || '', p.slug).catch((e) => this.logger.warn(`Correo de resultado no enviado: ${e?.message}`));
    return this.result(userId, examId);
  }

  /** Corrige cada respuesta contra la opción correcta y arma el resumen por tema. */
  private grade(exam: Exam) {
    const perTopic = new Map<string, { ok: number; total: number }>();
    for (const a of exam.answers) {
      const q = exam.questions[a.idx];
      a.isCorrect = q ? a.choice === q.correct : false;
      a.score = a.isCorrect ? 100 : 0;
      a.feedback = q?.explanation || null;
      const t = perTopic.get(a.topic) || { ok: 0, total: 0 };
      t.total += 1;
      if (a.isCorrect) t.ok += 1;
      perTopic.set(a.topic, t);
    }
    const correct = exam.answers.filter((a) => a.isCorrect).length;
    const total = exam.answers.length || 1;
    exam.score = Math.round((correct / total) * 100);
    exam.level = levelFromScore(exam.score);

    const flags: string[] = [];
    if (exam.tabSwitches > 0) flags.push(`cambió de pestaña ${exam.tabSwitches} vez/veces`);
    const timedOut = exam.answers.filter((a) => a.timedOut).length;
    if (timedOut) flags.push(`${timedOut} pregunta(s) sin responder a tiempo`);
    exam.flags = flags;

    const strong = [...perTopic].filter(([, t]) => t.ok === t.total).map(([k]) => TOPIC_LABEL[k] || k);
    const weak = [...perTopic].filter(([, t]) => t.ok < t.total).map(([k, t]) => `${TOPIC_LABEL[k] || k} (${t.ok} de ${t.total})`);
    const parts = [`Acertaste ${correct} de ${total} preguntas.`];
    if (strong.length) parts.push(`Dominas ${strong.join(', ')}.`);
    if (weak.length) parts.push(`Para repasar: ${weak.join(', ')}.`);
    parts.push(
      exam.score >= 80 ? 'Muy buen nivel para un perfil junior: las empresas lo van a notar.'
        : exam.score >= 60 ? 'Vas bien. Repasa los temas pendientes y repite el examen cuando puedas.'
        : 'Hay base, pero conviene reforzar fundamentos antes de repetirlo. Revisa la explicación de cada pregunta.',
    );
    exam.feedback = parts.join(' ');
  }

  /** Vuelve a corregir un examen entregado (por ejemplo tras un fallo). No pide nuevas respuestas. */
  async regrade(userId: number, examId: number) {
    const exam = await this.ownExam(userId, examId);
    if (exam.status === ExamStatus.IN_PROGRESS || exam.status === ExamStatus.EXPIRED) throw new BadRequestException('Este examen no se puede recalificar');
    exam.status = ExamStatus.SUBMITTED;
    await this.exams.save(exam);
    return this.submit(userId, examId);
  }

  async result(userId: number, examId: number) {
    const exam = await this.ownExam(userId, examId);
    return this.detail(exam);
  }

  /** Detalle del examen. Las opciones correctas solo se revelan cuando ya está calificado. */
  detail(exam: Exam) {
    const graded = exam.status === ExamStatus.GRADED;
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
      answers: exam.answers.map((a) => {
        const q = exam.questions[a.idx];
        return {
          idx: a.idx,
          topic: a.topic,
          question: a.question,
          options: q?.options || [],
          choice: a.choice,
          correct: graded ? q?.correct ?? null : null,
          isCorrect: graded ? a.isCorrect : null,
          explanation: graded ? a.feedback || q?.explanation || null : null,
          durationSec: a.durationSec,
          timedOut: a.timedOut,
          score: a.score,
        };
      }),
    };
  }

  async mine(userId: number) {
    const p = await this.juniors.byUserId(userId);
    const list = await this.exams.find({ where: { juniorId: p.id }, order: { createdAt: 'DESC' }, take: 12 });
    return list.map((e) => ({ id: e.id, status: e.status, score: e.score, level: e.level, startedAt: e.startedAt, submittedAt: e.submittedAt }));
  }
}
