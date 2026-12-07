import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Mic, MicOff, Send, Sparkles, Square, Timer } from 'lucide-react';
import toast from 'react-hot-toast';
import examService, { TOPIC_LABEL } from '../../services/examService';
import type { ExamDetail, ExamStatus, Question } from '../../services/examService';
import { errorMessage } from '../../services/api';
import { useRecorder } from '../../hooks/useRecorder';
import { useAuth } from '../../context/AuthContext';
import { Level, Score, Textarea, fmtDate } from '../../components/ui';
import { Loading } from '../../components/Loading';

type Phase = 'status' | 'intro' | 'question' | 'submitting' | 'result';

export function JuniorExam() {
  const [status, setStatus] = useState<ExamStatus | null>(null);
  const [phase, setPhase] = useState<Phase>('status');
  const [examId, setExamId] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState<Question | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<ExamDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const tabSwitches = useRef(0);
  const rec = useRecorder();
  const { refresh } = useAuth();
  const sendingRef = useRef(false);

  const loadStatus = useCallback(async () => {
    try {
      const s = await examService.status();
      setStatus(s);
      if (s.current) { setExamId(s.current.id); setTotal(s.current.total); }
      setPhase('status');
    } catch (e) { toast.error(errorMessage(e)); }
  }, []);
  useEffect(() => { void loadStatus(); }, [loadStatus]);

  // Señal anti-trampa: contamos cuántas veces se va de la pestaña durante una pregunta.
  useEffect(() => {
    if (phase !== 'question') return;
    const onVis = () => { if (document.hidden) tabSwitches.current += 1; };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [phase]);

  const start = async () => {
    setBusy(true);
    const t = toast.loading('Preparando tus preguntas con IA…');
    try {
      const r = await examService.start();
      setExamId(r.exam.id); setTotal(r.exam.total);
      toast.dismiss(t);
      if (r.resumed) toast('Retomamos tu examen donde lo dejaste', { icon: '↩️' });
      setPhase('intro');
    } catch (e) { toast.dismiss(t); toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const loadQuestion = async (idx: number) => {
    if (!examId) return;
    try {
      const question = await examService.question(examId, idx);
      setQ(question);
      setSecondsLeft(question.secondsLeft);
      rec.reset();
      setPhase('question');
      // Arrancamos la grabación de inmediato: la pregunta ya está corriendo.
      await rec.start();
    } catch (e) { toast.error(errorMessage(e)); }
  };

  const nextIdx = () => (status?.current ? status.current.nextIdx ?? 0 : 0);

  const sendAnswer = useCallback(async () => {
    if (!examId || !q || sendingRef.current) return;
    sendingRef.current = true;
    setBusy(true);
    try {
      const audio = await rec.stop();
      const transcript = (rec.transcript + ' ' + rec.interim).trim();
      const r = await examService.answer(examId, q.idx, { transcript, durationSec: rec.seconds, tabSwitches: tabSwitches.current }, audio);
      if (r.timedOut) toast('Esa respuesta llegó fuera de tiempo; se califica lo que alcanzaste a decir.', { icon: '⏱️' });
      if (r.done) {
        setPhase('submitting');
        const res = await examService.submit(examId);
        setResult(res);
        setPhase('result');
        await refresh();
      } else {
        await loadQuestion(q.idx + 1);
      }
    } catch (e) {
      toast.error(errorMessage(e));
      setPhase('intro');
    } finally { setBusy(false); sendingRef.current = false; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId, q, rec.stop, rec.transcript, rec.interim, rec.seconds, refresh]);

  // Temporizador de la pregunta: al llegar a 0 se envía solo.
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
  if (phase === 'submitting') return <Loading full label="Calificando tus respuestas con IA… esto toma menos de un minuto." />;

  // ───────────── Pregunta en curso ─────────────
  if (phase === 'question' && q) {
    const pct = (secondsLeft / (status.secondsPerQuestion || 90)) * 100;
    const urgent = secondsLeft <= 15;
    return (
      <div className="mx-auto grid max-w-2xl gap-5">
        <div className="flex items-center justify-between text-sm font-bold text-muted">
          <span>Pregunta {q.idx + 1} de {q.total}</span>
          <span className="chip chip--sand">{TOPIC_LABEL[q.topic] || q.topic}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-bg-2"><div className={`h-full transition-all ${urgent ? 'bg-danger' : 'bg-forest'}`} style={{ width: `${pct}%` }} /></div>
        <div className="card card--pad-lg">
          <h1 className="font-head text-2xl font-semibold leading-snug sm:text-3xl">{q.text}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <span className={`grid h-16 w-16 place-items-center rounded-full ${rec.recording ? 'bg-danger text-white ring' : 'bg-bg-2 text-muted'}`} aria-live="polite">{rec.recording ? <Mic /> : <MicOff />}</span>
            <div>
              <p className="flex items-center gap-1.5 font-head text-3xl font-semibold tabular-nums"><Timer size={22} className={urgent ? 'text-danger' : 'text-forest'} /> {secondsLeft}s</p>
              <p className="text-sm text-muted">{rec.recording ? 'Grabando… habla con calma.' : rec.error ? 'Sin micrófono: escribe tu respuesta abajo.' : 'Iniciando micrófono…'}</p>
            </div>
            {!rec.recording && !busy && <button className="btn btn--soft btn--sm" onClick={() => rec.start()}>Activar micrófono</button>}
          </div>
          {rec.error && <p className="alert alert--warn mt-4">{rec.error}</p>}
          {!rec.speechSupported && !rec.error && <p className="alert alert--warn mt-4">Tu navegador no transcribe voz en vivo. Grabamos tu audio igual; si quieres, escribe también lo esencial de tu respuesta abajo. Para la mejor experiencia usa Chrome, Edge o Safari.</p>}
          <div className="mt-5">
            <p className="field__label">Transcripción {rec.speechSupported ? '(automática, puedes corregirla)' : '(escribe tu respuesta)'}</p>
            <Textarea className="mt-1" rows={5} value={rec.transcript} onChange={(e) => rec.setTranscript(e.target.value)} placeholder="Lo que digas aparecerá aquí…" />
            {rec.interim && <p className="mt-1 text-sm italic text-muted">{rec.interim}…</p>}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">No puedes volver atrás. Al terminar el tiempo se envía sola.</p>
            <button className="btn btn--primary" onClick={sendAnswer} disabled={busy}>{busy ? 'Enviando…' : <><Square size={16} /> Terminar y enviar</>}</button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────── Intro (reglas) ─────────────
  if (phase === 'intro' && examId) {
    return (
      <div className="mx-auto grid max-w-2xl gap-5">
        <span className="eyebrow"><Mic size={14} /> Examen técnico verbal</span>
        <h1 className="font-head text-3xl font-semibold">Antes de empezar</h1>
        <div className="card card--pad-lg grid gap-3 text-ink-2">
          <p>• Son <strong>{total} preguntas</strong>. Tienes <strong>{status.secondsPerQuestion} segundos</strong> por pregunta y respondes <strong>hablando</strong>.</p>
          <p>• Al mostrarse la pregunta, el micrófono se activa y el tiempo corre. No se puede volver atrás.</p>
          <p>• Pide permiso al micrófono cuando el navegador lo solicite. Busca un lugar silencioso.</p>
          <p>• Si cambias de pestaña queda registrado. No te bloquea, pero las empresas y el admin lo ven.</p>
          <p>• Al terminar, la IA califica y recibes puntaje, nivel y comentarios por pregunta. Puedes repetirlo en 30 días.</p>
          {!rec.supported && <p className="alert alert--danger">Tu navegador no permite grabar audio. Usa Chrome, Edge o Safari actualizados.</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn--primary btn--lg" onClick={() => loadQuestion(nextIdx())} disabled={busy || !rec.supported}><Mic size={18} /> {status.current && status.current.answered > 0 ? `Continuar en la pregunta ${status.current.answered + 1}` : 'Empezar ahora'}</button>
          <button className="btn btn--ghost" onClick={loadStatus}>Volver</button>
        </div>
      </div>
    );
  }

  // ───────────── Estado ─────────────
  return (
    <div className="grid gap-6">
      <header><span className="eyebrow"><Mic size={14} /> Examen técnico verbal</span><h1 className="font-head text-3xl font-semibold">Demuestra lo que sabes, hablando</h1></header>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-4">
          <div className="card card--pad-lg">
            <h2 className="text-2xl">Cómo funciona</h2>
            <ul className="mt-3 grid gap-2 text-ink-2">
              <li>• Entre 6 y 8 preguntas generadas según <strong>tu stack</strong>: fundamentos, tu framework, bases de datos, lógica y un proyecto tuyo.</li>
              <li>• {status.secondsPerQuestion} segundos por pregunta. Respondes hablando; se graba el audio y se transcribe en tu navegador.</li>
              <li>• La IA califica con una rúbrica (correctitud, claridad, profundidad) y te da un puntaje 0-100, un nivel y comentarios.</li>
              <li>• Tu mejor respuesta se muestra como clip en tu perfil para que las empresas te escuchen.</li>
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
                {status.reason === 'cooldown' && <p className="font-semibold">Podrás repetir el examen el {fmtDate(status.nextAllowedAt)}.</p>}
                {status.reason === 'no_stack' && <p className="font-semibold">Primero elige tu stack en <Link className="text-forest" to="/junior/perfil">tu perfil</Link>.</p>}
                {status.reason === 'ai_unavailable' && <p className="font-semibold">El examen no está disponible en este momento. Intenta más tarde.</p>}
                {status.canStart && <p className="font-semibold">Todo listo. Tómate unos 12 minutos sin interrupciones.</p>}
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
          <div className="card text-sm text-ink-2"><p className="flex items-center gap-1.5 font-bold"><AlertTriangle size={16} className="text-sand" /> Consejos</p><p className="mt-1">Explica con ejemplos, di por qué y cuándo. No importa que te trabes: importa el contenido. Habla claro y cerca del micrófono.</p></div>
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
    try { setR(await examService.regrade(r.id)); toast.success('Examen calificado'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  if (r.status === 'failed') {
    return (
      <div className="mx-auto max-w-xl card card--pad-lg text-center">
        <h1 className="title">No pudimos calificar</h1>
        <p className="text-ink-2">{r.error || 'Hubo un problema con la IA.'} Tus respuestas quedaron guardadas.</p>
        <div className="mt-5 flex justify-center gap-2"><button className="btn btn--primary" onClick={regrade} disabled={busy}>{busy ? 'Calificando…' : 'Calificar de nuevo'}</button><button className="btn btn--ghost" onClick={onBack}>Volver</button></div>
      </div>
    );
  }
  return (
    <div className="grid gap-6">
      <header className="card card--pad-lg flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Score score={r.score} size="lg" />
        <div className="flex-1">
          <span className="eyebrow">Resultado</span>
          <h1 className="font-head text-3xl font-semibold">{r.score ?? '—'} de 100 · <Level level={r.level} /></h1>
          <p className="mt-2 text-ink-2">{r.feedback}</p>
          {r.flags && r.flags.length > 0 && <p className="mt-2 text-xs text-muted">Señales registradas: {r.flags.join(' · ')}</p>}
        </div>
        <div className="flex flex-col gap-2"><Link to="/junior" className="btn btn--primary btn--sm">Ir a mi inicio</Link><button className="btn btn--ghost btn--sm" onClick={onBack}>Volver</button></div>
      </header>
      <div className="grid gap-3">
        {r.answers.map((a) => (
          <article key={a.idx} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Pregunta {a.idx + 1} · {TOPIC_LABEL[a.topic] || a.topic}{a.isHighlight ? ' · ⭐ tu mejor respuesta' : ''}{a.timedOut ? ' · fuera de tiempo' : ''}</p>
                <p className="mt-1 font-semibold">{a.question}</p>
              </div>
              <Score score={a.score} />
            </div>
            {a.rubric && <p className="mt-2 text-xs font-semibold text-muted">Correctitud {a.rubric.correctitud}/10 · Claridad {a.rubric.claridad}/10 · Profundidad {a.rubric.profundidad}/10</p>}
            {a.feedback && <p className="mt-2 text-sm text-ink-2">{a.feedback}</p>}
            {a.transcript && <details className="mt-2 text-sm text-muted"><summary className="cursor-pointer font-bold text-forest">Lo que dijiste</summary><p className="mt-1">{a.transcript}</p></details>}
          </article>
        ))}
      </div>
      <p className="text-center text-sm text-muted"><Send size={14} className="inline" /> Tu puntaje ya aparece en tu perfil público. Presentado el {fmtDate(r.submittedAt, true)}.</p>
    </div>
  );
}
