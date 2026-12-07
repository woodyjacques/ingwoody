import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Graba audio con MediaRecorder y transcribe en vivo con la Web Speech API (gratis, en el navegador).
 * Si el navegador no tiene reconocimiento de voz, igual graba el audio y el junior puede escribir/pegar su respuesta.
 */
export interface RecorderState {
  supported: boolean; // MediaRecorder disponible
  speechSupported: boolean; // Web Speech API disponible
  recording: boolean;
  seconds: number;
  transcript: string;
  interim: string;
  audio: Blob | null;
  error: string | null;
}

type SR = any;

function getSpeechRecognition(): SR | null {
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function useRecorder() {
  const [state, setState] = useState<RecorderState>({
    supported: typeof window !== 'undefined' && 'MediaRecorder' in window && Boolean(navigator.mediaDevices?.getUserMedia),
    speechSupported: typeof window !== 'undefined' && Boolean(getSpeechRecognition()),
    recording: false, seconds: 0, transcript: '', interim: '', audio: null, error: null,
  });
  const mediaRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recRef = useRef<SR | null>(null);
  const finalRef = useRef('');
  const timerRef = useRef<number | null>(null);
  const stopResolve = useRef<((b: Blob | null) => void) | null>(null);
  const keepListening = useRef(false);

  const reset = useCallback(() => {
    finalRef.current = '';
    chunksRef.current = [];
    setState((s) => ({ ...s, seconds: 0, transcript: '', interim: '', audio: null, error: null }));
  }, []);

  const startSpeech = useCallback(() => {
    const SRCtor = getSpeechRecognition();
    if (!SRCtor) return;
    try {
      const rec: SR = new SRCtor();
      rec.lang = 'es-419';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev: any) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) finalRef.current += (finalRef.current ? ' ' : '') + r[0].transcript.trim();
          else interim += r[0].transcript;
        }
        setState((s) => ({ ...s, transcript: finalRef.current, interim }));
      };
      rec.onerror = (ev: any) => {
        // "no-speech" y "aborted" son normales; otros los mostramos.
        if (ev.error && !['no-speech', 'aborted'].includes(ev.error)) setState((s) => ({ ...s, error: `Reconocimiento de voz: ${ev.error}` }));
      };
      rec.onend = () => {
        // Chrome corta el reconocimiento cada cierto tiempo: lo reiniciamos mientras se graba.
        if (keepListening.current) { try { rec.start(); } catch { /* ya iniciado */ } }
      };
      rec.start();
      recRef.current = rec;
    } catch (e: any) {
      setState((s) => ({ ...s, error: `No se pudo iniciar el reconocimiento de voz (${e?.message || e})` }));
    }
  }, []);

  const start = useCallback(async () => {
    reset();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => (window as any).MediaRecorder?.isTypeSupported?.(m)) || '';
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32_000 } : { audioBitsPerSecond: 32_000 });
      mr.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        setState((s) => ({ ...s, audio: blob, recording: false }));
        stopResolve.current?.(blob);
        stopResolve.current = null;
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };
      mr.start(1000);
      mediaRef.current = mr;
      keepListening.current = true;
      startSpeech();
      const t0 = Date.now();
      timerRef.current = window.setInterval(() => setState((s) => ({ ...s, seconds: Math.floor((Date.now() - t0) / 1000) })), 250);
      setState((s) => ({ ...s, recording: true, error: null }));
    } catch (e: any) {
      const msg = e?.name === 'NotAllowedError' ? 'Necesitamos permiso para usar el micrófono. Actívalo en el navegador e intenta de nuevo.' : `No se pudo acceder al micrófono (${e?.message || e}).`;
      setState((s) => ({ ...s, error: msg, recording: false }));
    }
  }, [reset, startSpeech]);

  /** Detiene la grabación y resuelve con el audio final. */
  const stop = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      keepListening.current = false;
      try { recRef.current?.stop(); } catch { /* nada */ }
      recRef.current = null;
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      const mr = mediaRef.current;
      if (mr && mr.state !== 'inactive') {
        stopResolve.current = resolve;
        mr.stop();
      } else {
        setState((s) => ({ ...s, recording: false }));
        resolve(null);
      }
      mediaRef.current = null;
    });
  }, []);

  const setTranscript = useCallback((t: string) => { finalRef.current = t; setState((s) => ({ ...s, transcript: t })); }, []);

  useEffect(() => () => { keepListening.current = false; try { recRef.current?.stop(); } catch { /* nada */ } if (timerRef.current) clearInterval(timerRef.current); streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  return { ...state, start, stop, reset, setTranscript };
}
