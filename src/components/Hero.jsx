import { PROFILE, SOCIALS } from "../config";
import { SOCIAL_ICONS, WhatsAppIcon, ArrowIcon } from "./Icons";

export default function Hero() {
  const quick = SOCIALS.filter((s) => ["tiktok", "instagram", "youtube", "github"].includes(s.id));

  return (
    <section id="inicio" className="hero">
      <div className="hero__glow hero__glow--a" />
      <div className="hero__glow hero__glow--b" />

      <div className="container hero__grid">
        <div className="hero__text reveal">
          <span className="eyebrow">
            <span className="dot" /> {PROFILE.location}
          </span>
          <h1 className="hero__title">
            Hola, soy <em>Woody</em>.
            <br />
            Desarrollador <span className="hero__accent">full-stack</span>.
          </h1>
          <p className="hero__lead">{PROFILE.tagline}</p>
          <p className="hero__sub">{PROFILE.title}</p>

          <div className="hero__actions">
            <a href="#contacto" className="btn btn--primary">
              <WhatsAppIcon width={20} height={20} /> Agendar por WhatsApp
            </a>
            <a href="#contacto" className="btn btn--ghost" data-tab="software">
              Cotizar un software <ArrowIcon width={18} height={18} />
            </a>
          </div>

          <div className="hero__socials">
            <span>Sígueme</span>
            {quick.map((s) => {
              const Icon = SOCIAL_ICONS[s.id];
              return (
                <a key={s.id} href={s.url} target="_blank" rel="noreferrer" aria-label={s.label} title={s.label}>
                  <Icon width={20} height={20} />
                </a>
              );
            })}
          </div>
        </div>

        <div className="hero__visual reveal reveal--delay">
          <div className="portrait">
            <img src={PROFILE.photo} alt={`Retrato de ${PROFILE.name}`} loading="eager" />
            <div className="portrait__ring" />
          </div>
          <div className="floating floating--a">
            <strong>+5 años</strong>
            <span>React · Nest.js</span>
          </div>
          <div className="floating floating--b">
            <strong>Web · Móvil · Escritorio</strong>
            <span>Un solo desarrollador, todo el stack</span>
          </div>
        </div>
      </div>
    </section>
  );
}
