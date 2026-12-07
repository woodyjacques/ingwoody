import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Building2, GraduationCap, Mic, Search, ShieldCheck, Sparkles } from 'lucide-react';
import publicService from '../../services/publicService';
import type { PublicStats } from '../../services/publicService';

const n = (v: number) => v.toLocaleString('es');

export function Landing() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  useEffect(() => { publicService.stats().then(setStats).catch(() => undefined); }, []);

  return (
    <>
      {stats?.announcement && <div className="bg-forest-soft py-2 text-center text-sm font-bold text-forest">{stats.announcement}</div>}

      <section className="relative overflow-hidden">
        <div className="glow -right-32 -top-40 h-[520px] w-[520px] bg-forest-soft" />
        <div className="glow -bottom-52 -left-32 h-[420px] w-[420px] bg-sand-soft" />
        <div className="container relative grid gap-10 py-14 md:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="reveal">
            <span className="eyebrow"><span className="dot" /> Gratis para desarrolladores junior</span>
            <h1 className="mt-4 font-head text-[clamp(2.4rem,6vw,4.3rem)] font-semibold leading-[1.05] tracking-tight">
              Tu primer empleo en tecnología <em className="italic text-forest">empieza con tu voz</em>.
            </h1>
            <p className="lead mt-5 max-w-[34ch] text-lg">
              Crea tu perfil, presenta un examen técnico hablado calificado con IA y deja que las empresas de habla hispana te encuentren.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Link to="/registro/junior" className="card flex items-center gap-4 border-forest/30 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-forest-soft text-forest"><GraduationCap /></span>
                <span>
                  <span className="block font-head text-xl font-semibold">Busco empleo</span>
                  <span className="block text-sm text-muted">Soy estudiante o junior</span>
                </span>
                <ArrowRight className="ml-auto text-forest" />
              </Link>
              <Link to="/registro/empresa" className="card flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sand-soft text-ink"><Building2 /></span>
                <span>
                  <span className="block font-head text-xl font-semibold">Busco talento</span>
                  <span className="block text-sm text-muted">Represento a una empresa</span>
                </span>
                <ArrowRight className="ml-auto text-forest" />
              </Link>
            </div>
            <p className="mt-5 text-sm font-semibold text-muted">¿Ya tienes cuenta? <Link to="/entrar" className="text-forest">Entrar</Link></p>
          </div>

          <div className="reveal grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            <div className="card">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Juniors evaluados</p>
              <p className="mt-1 font-head text-4xl font-semibold text-forest">{stats ? n(stats.juniorsEvaluated) : '—'}</p>
              <p className="text-sm text-muted">con examen técnico calificado</p>
            </div>
            <div className="card">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Empresas registradas</p>
              <p className="mt-1 font-head text-4xl font-semibold">{stats ? n(stats.companies) : '—'}</p>
              <p className="text-sm text-muted">buscando talento en español</p>
            </div>
            <div className="card">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Conexiones logradas</p>
              <p className="mt-1 font-head text-4xl font-semibold">{stats ? n(stats.contactsAccepted) : '—'}</p>
              <p className="text-sm text-muted">contactos aceptados</p>
            </div>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="section bg-bg-2/60">
        <div className="container">
          <span className="eyebrow">Cómo funciona</span>
          <h2 className="title">Tres pasos, <em>sin filtros de currículo</em></h2>
          <p className="lead">Aquí no te descartan por no tener experiencia. Te escuchan.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { icon: BadgeCheck, t: '1. Crea tu perfil', d: 'Foto, stack, GitHub y tu CV en PDF. La IA lo revisa y te da 3 sugerencias para mejorarlo.' },
              { icon: Mic, t: '2. Presenta el examen hablado', d: 'Entre 6 y 8 preguntas según tu stack. Respondes hablando, 90 segundos cada una. La IA califica y te explica.' },
              { icon: Search, t: '3. Deja que te encuentren', d: 'Tu perfil público muestra tu puntaje, nivel y un clip de tu mejor respuesta. Las empresas te contactan y tú decides.' },
            ].map((s) => (
              <div key={s.t} className="card card--pad-lg">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest-soft text-forest"><s.icon /></span>
                <h3 className="mt-4 text-xl">{s.t}</h3>
                <p className="mt-2 text-ink-2">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="empresas" className="section">
        <div className="container grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="eyebrow">Para empresas</span>
            <h2 className="title">Contrata juniors <em>ya evaluados</em></h2>
            <p className="lead">Filtra por stack, nivel y país. Escucha cómo explican un proyecto antes de la primera llamada. Pagas solo por los contactos que haces.</p>
            <ul className="mt-6 grid gap-3 text-ink-2">
              <li className="flex gap-3"><ShieldCheck className="shrink-0 text-forest" /> Correo verificado y examen con señales anti-trampa.</li>
              <li className="flex gap-3"><Sparkles className="shrink-0 text-forest" /> Puntaje 0-100 y nivel: Inicial, En desarrollo, Sólido o Destacado.</li>
              <li className="flex gap-3"><BadgeCheck className="shrink-0 text-forest" /> Si el candidato no responde en 48 horas, te devolvemos el crédito.</li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/registro/empresa" className="btn btn--primary">Registrar mi empresa</Link>
              <Link to="/entrar" className="btn btn--ghost">Ya tengo cuenta</Link>
            </div>
          </div>
          <div className="card card--pad-lg">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Paquetes de contacto</p>
            <div className="mt-4 grid gap-3">
              {[['1 contacto', 'US$15', 'Para probar'], ['5 contactos', 'US$50', 'US$10 por contacto'], ['15 contactos', 'US$120', 'US$8 por contacto']].map(([a, b, c]) => (
                <div key={a} className="panel flex items-center justify-between gap-3">
                  <div><p className="font-bold">{a}</p><p className="text-sm text-muted">{c}</p></div>
                  <p className="font-head text-2xl font-semibold">{b}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted">Los créditos no vencen. Pago con PayPal o transferencia.</p>
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container">
          <div className="card card--pad-lg relative overflow-hidden text-center">
            <div className="glow -right-20 -top-24 h-72 w-72 bg-forest-soft" />
            <h2 className="title relative">¿Estudias ingeniería en sistemas?</h2>
            <p className="lead relative mx-auto">Haz el examen gratis, recibe retroalimentación honesta y crea un perfil que habla por ti.</p>
            <Link to="/registro/junior" className="btn btn--primary btn--lg relative mt-6">Crear mi perfil gratis <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
