import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check, CreditCard, ListChecks, Send, Sparkles, Timer, X } from 'lucide-react';
import toast from 'react-hot-toast';
import examService, { OPTION_LETTERS, TOPIC_LABEL } from '../../services/examService';
import type { ExamDetail, ExamStatus, Question } from '../../services/examService';
import { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Level, Score, fmtDate, fmtMoney } from '../../components/ui';
import { Loading } from '../../components/Loading';

type Phase = 'status' | 'intro' | 'question' | 'waiting' | 'submitting' | 'result';

export function JuniorExam() {
  const [status, setStatus] = useState<ExamStatus | null>(null);
  const [phase, setPhase] = useState<Phase>('status');
  const [examId, setExamId] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState<Question | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<ExamDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const tabSwitches = useRef(0);
  const choiceRef = useRef<number | null>(null);
  const sendingRef = useRef(false);
  const { refresh } = useAuth();
  const [params, setParams] = useSearchParams();
  const [paying, setPaying] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const s = await examService.status();
      setStatus(s);
      if (s.current) { setExamId(s.current.id); setTotal(s.current.total); }
      setPhase('status');
    } catch (e) { toast.error(errorMessage(e)); }
  }, []);
  useEffect(() => { void loadStatus(); }, [loadStatus]);

  // Regreso de PayPal tras pagar para repetir sin esperar: ?orden=ID&estado=aprobado → capturamos el pago.
  useEffect(() => {
    const id = Number(params.get('orden'));
    const estado = params.get('estado');
    if (!id || !estado) return;
    setParams({}, { replace: true });
    if (estado === 'cancelado') { examService.cancelRetake(id).catch(() => undefined); toast('Pago cancelado. Puedes intentarlo de nuevo cuando quieras.', { icon: 'ℹ️' }); return; }
    const t = toast.loading('Confirmando tu pago con PayPal…');
    examService.captureRetake(id)
      .then(async (r) => { toast.dismiss(t); toast.success(r.alreadyPaid ? 'Este pago ya estaba confirmado' : '¡Pago confirmado! Ya puedes repetir el examen.'); await loadStatus(); })
      .catch((e) => { toast.dismiss(t); toast.error(errorMessage(e)); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const payRetake = async () => {
    setPaying(true);
    try {
      const r = await examService.createRetakeOrder();
      if (r.approveUrl) location.href = r.approveUrl; else toast.error('PayPal no devolvió el enlace de pago');
    } catch (e) { toast.error(errorMessage(e)); } finally { setPaying(false); }
  };

  // Señal anti-trampa: contamos cuántas veces se va de la pestaña durante una pregunta.
  useEffect(() => {
    if (phase !== 'question') return;
    const onVis = () => { if (document.hidden) tabSwitches.current += 1; };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [phase]);

  const start = async () => {
    setBusy(true);
    try {
      const r = await examService.start();
      setExamId(r.exam.id); setTotal(r.exam.total);
      if (r.resumed) toast('Retomamos tu examen donde lo dejaste', { icon: '↩️' });
      setPhase('intro');
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const [waiting, setWaiting] = useState<{ available: number; total: number } | null>(null);
  const loadQuestion = async (idx: number) => {
    if (!examId) return;
    try {
      // Las preguntas llegan en streaming: si la siguiente aún no existe, mostramos una espera corta.
      const question = await examService.waitQuestion(examId, idx, (p) => { setWaiting(p); setPhase('waiting'); });
      setWaiting(null);
      if (!question) { await finish(); return; }
      setTotal(question.total);
      setQ(question);
      setSecondsLeft(question.secondsLeft);
      setChoice(null);
      choiceRef.current = null;
      setPhase('question');
    } catch (e) { toast.error(errorMessage(e)); }
  };

  const finish = async () => {
    if (!examId) return;
    setPhase('submitting');
    const res = await examService.submit(examId);
    setResult(res);
    setPhase('result');
    await refresh();
  };

  const pick = (i: number) => { setChoice(i); choiceRef.current = i; };

  const nextIdx = () => (status?.current ? status.current.nextIdx ?? 0 : 0);

  const sendAnswer = useCallback(async () => {
    if (!examId || !q || sendingRef.current) return;
    sendingRef.current = true;
    setBusy(true);
    try {
      const elapsed = Math.max(0, Math.round((Date.now() - new Date(q.servedAt).getTime()) / 1000));
      const r = await examService.answer(examId, q.idx, { choice: choiceRef.current, durationSec: elapsed, tabSwitches: tabSwitches.current });
      if (r.timedOut) toast('Se acabó el tiempo de esa pregunta: queda sin responder.', { icon: '⏱️' });
      if (r.done) {
        await finish();
      } else {
        await loadQuestion(q.idx + 1);
      }
    } catch (e) {
      toast.error(errorMessage(e));
      setWaiting(null);
      setPhase('intro');
    } finally { setBusy(false); sendingRef.current = false; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId, q, refresh]);

  // Temporizador de la pregunta: al llegar a 0 se envía sola con lo que haya elegido.
  useEffect(() => {
    if (phase !== 'question' || !q) return;
    const deadline = new Date(q.deadline).getTime();
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) { clearInterval(id); void sendAnswer(); }
    }, 250);
    return () => clearInterval(id);
  }, [phase, q, sendAnswer]);

  if (!status) return <Loading full />;

  // ───────────── Resultado ─────────────
  if (phase === 'result' && result) return <ExamResult result={result} onBack={loadStatus} />;
  if (phase === 'submitting') return <Loading full label="Corrigiendo tu examen…" />;

  // ───────────── Pregunta en curso ─────────────
  if (phase === 'question' && q) {
    const pct = (secondsLeft / (status.secondsPerQuestion || 45)) * 100;
    const urgent = secondsLeft <= 10;
    return (
      <div className="grid gap-5">
        <div className="flex items-center justify-between text-sm font-bold text-muted">
          <span>Pregunta {q.idx + 1} de {q.total}</span>
          <span className="chip chip--sand">{TOPIC_LABEL[q.topic] || q.topic}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-bg-2"><div className={`h-full transition-all ${urgent ? 'bg-danger' : 'bg-forest'}`} style={{ width: `${pct}%` }} /></div>
        <div className="card card--pad-lg">
          <div className="flex items-start justify-between gap-4">
            <h1 className="font-head text-xl font-semibold leading-snug sm:text-2xl">{q.text}</h1>
            <p className={`flex shrink-0 items-center gap-1.5 font-head text-2xl font-semibold tabular-nums ${urgent ? 'text-danger' : 'text-forest'}`} aria-live="polite"><Timer size={20} /> {secondsLeft}s</p>
          </div>
          <div className="mt-6 grid gap-2" role="radiogroup" aria-label="Opciones">
            {q.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={choice === i}
                className={`opt ${choice === i ? 'is-selected' : ''}`}
                onClick={() => pick(i)}
                disabled={busy}
              >
                <span className="opt__letter">{OPTION_LETTERS[i]}</span>
                <span className="opt__text">{opt}</span>
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">No puedes volver atrás. Al terminar el tiempo se envía sola.</p>
            <button className="btn btn--primary" onClick={sendAnswer} disabled={busy || choice === null}>
              {busy ? 'Enviando…' : q.idx + 1 === q.total ? <>Terminar examen <Check size={16} /></> : <>Siguiente <ArrowRight size={16} /></>}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────── Intro (reglas) ─────────────
  if (phase === 'waiting') {
    return (
      <div className="card grid gap-3 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-forest-soft text-forest"><Sparkles className="animate-pulse" /></span>
        <h2 className="text-xl">Preparando la siguiente pregunta…</h2>
        <p className="text-sm text-muted">La IA genera el examen a tu medida mientras respondes. {waiting ? `Listas ${waiting.available} de ${waiting.total}.` : ''}</p>
      </div>
    );
  }

  if (phase === 'intro' && examId) {
    return (
      <div className="grid gap-5">
        <span className="eyebrow"><ListChecks size={14} /> Examen técnico</span>
        <h1 className="font-head text-3xl font-semibold">Antes de empezar</h1>
        <div className="card card--pad-lg grid gap-3 text-ink-2">
          <p>• Son <strong>{total} preguntas</strong> de selección múltiple con una sola respuesta correcta.</p>
          <p>• Tienes <strong>{status.secondsPerQuestion} segundos</strong> por pregunta. Si se acaba el tiempo, la pregunta queda sin responder.</p>
          <p>• No se puede volver atrás ni cambiar una respuesta enviada.</p>
          <p>• Si cambias de pestaña queda registrado. No te bloquea, pero las empresas y el admin lo ven.</p>
          <p>• Al terminar ves tu puntaje, tu nivel y la explicación de cada pregunta. Puedes repetirlo en {status.cooldownDays} días.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn--primary btn--lg" onClick={() => loadQuestion(nextIdx())} disabled={busy}><ListChecks size={18} /> {status.current && status.current.answered > 0 ? `Continuar en la pregunta ${status.current.answered + 1}` : 'Empezar ahora'}</button>
          <button className="btn btn--ghost" onClick={loadStatus}>Volver</button>
        </div>
      </div>
    );
  }

  // ───────────── Estado ─────────────
  const minutes = Math.ceil((status.questionsCount * status.secondsPerQuestion) / 60);
  return (
    <div className="grid gap-6">
      <header><span className="eyebrow"><ListChecks size={14} /> Examen técnico</span><h1 className="font-head text-3xl font-semibold">Demuestra lo que sabes</h1></header>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-4">
          <div className="card card--pad-lg">
            <h2 className="text-2xl">Cómo funciona</h2>
            <ul className="mt-3 grid gap-2 text-ink-2">
              <li>• {status.questionsCount} preguntas de selección múltiple generadas según <strong>tu stack</strong>: fundamentos, tu framework, bases de datos, lógica y buenas prácticas.</li>
              <li>• {status.secondsPerQuestion} segundos por pregunta. En total, unos {minutes} minutos.</li>
              <li>• Se corrige al instante: puntaje de 0 a 100, nivel y la explicación de cada respuesta.</li>
              <li>• Tu puntaje y tu nivel se muestran en tu perfil público para que las empresas te encuentren.</li>
            </ul>
          </div>
          {status.current && (
            <div className="alert alert--warn flex flex-wrap items-center justify-between gap-3">
              <span>Tienes un examen en curso: {status.current.answered} de {status.current.total} respondidas.</span>
              <button className="btn btn--primary btn--sm" onClick={() => setPhase('intro')}>Continuar</button>
            </div>
          )}
          {!status.current && (
            <div className="card flex flex-wrap items-center justify-between gap-3">
              <div>
                {status.reason === 'cooldown' && status.nextAllowedAt && (
                  <>
                    <p className="font-semibold">Podrás repetir el examen el {fmtDate(status.nextAllowedAt)}.</p>
                    <Countdown until={status.nextAllowedAt} onDone={loadStatus} />
                    {status.retake.enabled && (
                      <div className="mt-4 rounded-xl border border-line bg-bg-2 p-3">
                        <p className="text-sm font-semibold">¿No quieres esperar?</p>
                        <p className="text-sm text-muted">Puedes repetir el examen hoy mismo por {fmtMoney(status.retake.priceUsd)}. Pago seguro con PayPal o tarjeta{status.retake.paypalMode === 'sandbox' ? ' (modo pruebas)' : ''}.</p>
                        <button className="btn btn--soft btn--sm mt-2" onClick={payRetake} disabled={paying}><CreditCard size={16} /> {paying ? 'Abriendo PayPal…' : `Repetir ahora por ${fmtMoney(status.retake.priceUsd)}`}</button>
                      </div>
                    )}
                  </>
                )}
                {status.reason === 'no_stack' && <p className="font-semibold">Primero elige tu stack en <Link className="text-forest" to="/junior/perfil">tu perfil</Link>.</p>}
                {status.reason === 'ai_unavailable' && <p className="font-semibold">El examen no está disponible en este momento. Intenta más tarde.</p>}
                {status.canStart && <p className="font-semibold">Todo listo. Tómate unos {minutes} minutos sin interrupciones.</p>}
              </div>
              <button className="btn btn--primary" onClick={start} disabled={!status.canStart || busy}><Sparkles size={16} /> {busy ? 'Preparando…' : status.last ? 'Repetir examen' : 'Presentar examen'}</button>
            </div>
          )}
        </div>
        <aside className="grid gap-4 self-start">
          {status.last ? (
            <div className="card card--pad-lg text-center">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Tu último resultado</p>
              <div className="mt-3 flex items-center justify-center gap-4"><Score score={status.last.score} size="lg" /><Level level={status.last.level} /></div>
              <p className="mt-3 text-sm text-ink-2">{status.last.feedback}</p>
              <button className="btn btn--ghost btn--sm mt-4" onClick={async () => { setResult(await examService.result(status.last!.id)); setPhase('result'); }}>Ver detalle por pregunta</button>
            </div>
          ) : (
            <div className="card text-center text-sm text-muted">Aún no has presentado el examen.</div>
          )}
          <div className="card text-sm text-ink-2"><p className="flex items-center gap-1.5 font-bold"><AlertTriangle size={16} className="text-sand" /> Consejos</p><p className="mt-1">Lee las cuatro opciones antes de elegir. Si dudas, descarta primero las que seguro no son. No dejes preguntas sin responder: una respuesta en blanco vale cero.</p></div>
        </aside>
      </div>
    </div>
  );
}

function ExamResult({ result, onBack }: { result: ExamDetail; onBack: () => void }) {
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState(result);
  const regrade = async () => {
    setBusy(true);
    try { setR(await examService.regrade(r.id)); toast.success('Examen corregido'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  if (r.status === 'failed' || r.status === 'submitted') {
    return (
      <div className="mx-auto max-w-xl card card--pad-lg text-center">
        <h1 className="title">No pudimos corregir</h1>
        <p className="text-ink-2">{r.error || 'Hubo un problema al corregir.'} Tus respuestas quedaron guardadas.</p>
        <div className="mt-5 flex justify-center gap-2"><button className="btn btn--primary" onClick={regrade} disabled={busy}>{busy ? 'Corrigiendo…' : 'Corregir de nuevo'}</button><button className="btn btn--ghost" onClick={onBack}>Volver</button></div>
      </div>
    );
  }
  const correct = r.answers.filter((a) => a.isCorrect).length;
  return (
    <div className="grid gap-6">
      <header className="card card--pad-lg flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Score score={r.score} size="lg" />
        <div className="flex-1">
          <span className="eyebrow">Resultado</span>
          <h1 className="font-head text-3xl font-semibold">{r.score ?? '—'} de 100 · <Level level={r.level} /></h1>
          <p className="mt-1 text-sm font-semibold text-muted">{correct} de {r.answers.length} correctas</p>
          <p className="mt-2 text-ink-2">{r.feedback}</p>
          {r.flags && r.flags.length > 0 && <p className="mt-2 text-xs text-muted">Señales registradas: {r.flags.join(' · ')}</p>}
        </div>
        <div className="flex flex-col gap-2"><Link to="/junior" className="btn btn--primary btn--sm">Ir a mi inicio</Link><button className="btn btn--ghost btn--sm" onClick={onBack}>Volver</button></div>
      </header>
      <div className="grid gap-3">
        {r.answers.map((a) => <AnswerReview key={a.idx} a={a} />)}
      </div>
      <p className="text-center text-sm text-muted"><Send size={14} className="inline" /> Tu puntaje ya aparece en tu perfil público. Presentado el {fmtDate(r.submittedAt, true)}.</p>
    </div>
  );
}

/** Pregunta corregida: opciones con la elegida y la correcta marcadas, más la explicación. Se reutiliza en el admin. */
export function AnswerReview({ a }: { a: ExamDetail['answers'][number] }) {
  const state = a.isCorrect === null ? 'pending' : a.isCorrect ? 'ok' : a.choice === null ? 'blank' : 'wrong';
  return (
    <article className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Pregunta {a.idx + 1} · {TOPIC_LABEL[a.topic] || a.topic}{a.timedOut ? ' · fuera de tiempo' : ''}</p>
          <p className="mt-1 font-semibold">{a.question}</p>
        </div>
        {state === 'ok' && <span className="chip chip--ok"><Check size={14} /> Correcta</span>}
        {state === 'wrong' && <span className="chip chip--danger"><X size={14} /> Incorrecta</span>}
        {state === 'blank' && <span className="chip chip--muted">Sin responder</span>}
      </div>
      <ul className="mt-3 grid gap-1.5">
        {a.options.map((opt, i) => {
          const cls = i === a.correct ? 'is-correct' : i === a.choice ? 'is-wrong' : '';
          return (
            <li key={i} className={`opt opt--static ${cls}`}>
              <span className="opt__letter">{OPTION_LETTERS[i]}</span>
              <span className="opt__text">{opt}</span>
              {i === a.choice && <span className="opt__tag">tu respuesta</span>}
            </li>
          );
        })}
      </ul>
      {a.explanation && <p className="mt-3 text-sm text-ink-2"><strong>Por qué:</strong> {a.explanation}</p>}
    </article>
  );
}

/** Cuenta regresiva hasta una fecha. Al llegar a cero avisa para recargar el estado. */
function Countdown({ until, onDone }: { until: string; onDone: () => void }) {
  const target = new Date(until).getTime();
  const [left, setLeft] = useState(() => Math.max(0, target - Date.now()));
  useEffect(() => {
    const id = window.setInterval(() => {
      const ms = Math.max(0, target - Date.now());
      setLeft(ms);
      if (ms <= 0) { clearInterval(id); onDone(); }
    }, 1000);
    return () => clearInterval(id);
  }, [target, onDone]);
  const s = Math.floor(left / 1000);
  const parts = [
    { v: Math.floor(s / 86_400), l: 'días' },
    { v: Math.floor((s % 86_400) / 3600), l: 'horas' },
    { v: Math.floor((s % 3600) / 60), l: 'min' },
    { v: s % 60, l: 'seg' },
  ];
  return (
    <div className="mt-2 flex flex-wrap gap-2" aria-live="off" title={`Faltan ${parts.map((p) => `${p.v} ${p.l}`).join(', ')}`}>
      {parts.map((p) => (
        <div key={p.l} className="min-w-[3.6rem] rounded-xl bg-bg-2 px-2 py-1.5 text-center">
          <p className="font-head text-xl font-semibold tabular-nums leading-none">{String(p.v).padStart(2, '0')}</p>
          <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.1em] text-muted">{p.l}</p>
        </div>
      ))}
    </div>
  );
}
