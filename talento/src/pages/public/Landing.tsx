import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Building2, GraduationCap, ListChecks, Search, ShieldCheck, Sparkles, Briefcase } from 'lucide-react';
import publicService from '../../services/publicService';
import type { PublicStats, Showcase } from '../../services/publicService';
import { Marquee } from '../../components/Marquee';
import { Avatar } from '../../components/ui';
import { countryLabel } from '../../data/stack';

export function Landing() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [show, setShow] = useState<Showcase | null>(null);
  useEffect(() => {
    publicService.stats().then(setStats).catch(() => undefined);
    publicService.showcase().then(setShow).catch(() => undefined);
  }, []);

  return (
    <>
      {stats?.announcement && <div className="bg-forest-soft py-2 text-center text-sm font-bold text-forest">{stats.announcement}</div>}

      <section className="relative overflow-hidden">
        <div className="glow -right-32 -top-40 h-[520px] w-[520px] bg-forest-soft" />
        <div className="glow -bottom-52 -left-32 h-[420px] w-[420px] bg-sand-soft" />
        <div className="container relative grid gap-10 py-14 md:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="reveal">
            <span className="eyebrow"><span className="dot" /> Examen gratis y créditos de regalo al registrarte</span>
            <h1 className="mt-4 font-head text-[clamp(2.4rem,6vw,4.3rem)] font-semibold leading-[1.05] tracking-tight">
              Tu primer empleo en tecnología <em className="italic text-forest">empieza con lo que sabes</em>.
            </h1>
            <p className="lead mt-5 max-w-[34ch] text-lg">
              Crea tu perfil, presenta un examen técnico hecho a la medida de tu stack y deja que las empresas de habla hispana te encuentren.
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

          <div className="reveal grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="card flex gap-3">
              <ListChecks className="mt-0.5 shrink-0 text-forest" size={22} />
              <div>
                <p className="font-head text-lg font-semibold">Examen técnico gratis</p>
                <p className="text-sm text-muted">Tu puntaje demuestra lo que sabes, sin depender del currículo.</p>
              </div>
            </div>
            <div className="card flex gap-3">
              <ShieldCheck className="mt-0.5 shrink-0 text-forest" size={22} />
              <div>
                <p className="font-head text-lg font-semibold">Perfiles revisados</p>
                <p className="text-sm text-muted">Juniors y empresas pasan una revisión antes de aparecer en la plataforma.</p>
              </div>
            </div>
            <div className="card flex gap-3">
              <BadgeCheck className="mt-0.5 shrink-0 text-forest" size={22} />
              <div>
                <p className="font-head text-lg font-semibold">Contacto directo</p>
                <p className="text-sm text-muted">Cuando hay interés mutuo, ambos reciben el correo del otro. Sin intermediarios.</p>
              </div>
            </div>
            <Link to="/vacantes" className="card flex gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
              <Briefcase className="mt-0.5 shrink-0 text-forest" size={22} />
              <div>
                <p className="font-head text-lg font-semibold">Vacantes para juniors</p>
                <p className="text-sm font-bold text-forest">Ver vacantes →</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {show && show.juniors.length > 0 && (
        <section className="pb-14">
          <div className="container mb-5 flex flex-wrap items-end justify-between gap-2">
            <div><span className="eyebrow">Ya evaluados</span><h2 className="font-head text-2xl font-semibold">Juniors listos para una entrevista</h2></div>
            <p className="text-sm text-muted">Toca una tarjeta para ver el perfil completo.</p>
          </div>
          <div className="container"><Marquee count={show.juniors.length}>
            {show.juniors.map((j) => (
              <Link key={j.slug} to={`/u/${j.slug}`} className="show-j">
                <Avatar src={j.photoUrl} name={j.fullName} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{j.fullName}</span>
                  <span className="block truncate text-xs text-muted">{j.levelLabel || 'Evaluado'} · {j.stackLabels.join(', ') || countryLabel(j.country)}</span>
                </span>
                {j.score !== null && <span className="show-j__score">{j.score}</span>}
              </Link>
            ))}
          </Marquee></div>
        </section>
      )}

      <section id="como-funciona" className="section bg-bg-2/60">
        <div className="container">
          <span className="eyebrow">Cómo funciona</span>
          <h2 className="title">Tres pasos, <em>sin filtros de currículo</em></h2>
          <p className="lead">Aquí no te descartan por no tener experiencia. Te evalúan por lo que sabes.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { icon: BadgeCheck, t: '1. Crea tu perfil', d: 'Foto, stack, GitHub y tu CV en PDF. La IA lo revisa y te da 3 sugerencias para mejorarlo.' },
              { icon: ListChecks, t: '2. Presenta el examen técnico', d: '10 preguntas de selección múltiple generadas según tu stack, 45 segundos cada una. Se corrige al instante y te explica cada respuesta.' },
              { icon: Search, t: '3. Deja que te encuentren', d: 'Tu perfil público muestra tu puntaje, tu nivel y tu stack. Las empresas te contactan y tú decides.' },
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
            <p className="lead">Filtra por stack, nivel y país. Revisa su examen técnico pregunta por pregunta antes de la primera llamada. Pagas solo por los contactos que haces.</p>
            <ul className="mt-6 grid gap-3 text-ink-2">
              <li className="flex gap-3"><Briefcase className="shrink-0 text-forest" /> Publica vacantes y recibe postulaciones de juniors con puntaje. Al registrarte recibes créditos de regalo para empezar.</li>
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
            <p className="mt-4 text-sm text-muted">Los créditos no vencen. Pago seguro con PayPal o tarjeta.</p>
          </div>
        </div>
      </section>

      {show && show.companies.length > 0 && (
        <section className="pb-14">
          <div className="container mb-5"><span className="eyebrow">Confían en Talento</span><h2 className="font-head text-2xl font-semibold">Empresas que ya buscan talento aquí</h2></div>
          <div className="container"><Marquee count={show.companies.length} reverse>
            {show.companies.map((c, i) => {
              const inner = <>{c.logoUrl ? <img src={c.logoUrl} alt="" loading="lazy" /> : <Avatar name={c.name} size="sm" />}<span>{c.name}</span></>;
              return c.website
                ? <a key={`${c.name}-${i}`} href={c.website} target="_blank" rel="noreferrer" className="show-c">{inner}</a>
                : <span key={`${c.name}-${i}`} className="show-c">{inner}</span>;
            })}
          </Marquee></div>
        </section>
      )}

      <section className="section pt-0">
        <div className="container">
          <div className="card card--pad-lg relative overflow-hidden text-center">
            <div className="glow -right-20 -top-24 h-72 w-72 bg-forest-soft" />
            <h2 className="title relative">¿Estás empezando en tecnología?</h2>
            <p className="lead relative mx-auto">Desarrollo, datos, QA, redes o ciberseguridad; estudies lo que estudies o aprendas por tu cuenta: haz el examen gratis, recibe retroalimentación honesta y crea un perfil que habla por ti.</p>
            <Link to="/registro/junior" className="btn btn--primary btn--lg relative mt-6">Crear mi perfil gratis <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
