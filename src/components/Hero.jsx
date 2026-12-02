import { PROFILE, SOCIALS } from "../config";
import { useI18n } from "../i18n/context";
import { SOCIAL_ICONS, WhatsAppIcon, ArrowIcon } from "./Icons";

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  const quick = SOCIALS.filter((s) => ["tiktok", "instagram", "youtube", "facebook", "github"].includes(s.id));

  return (
    <section id="inicio" className="hero">
      <div className="hero__glow hero__glow--a" />
      <div className="hero__glow hero__glow--b" />

      <div className="container hero__grid">
        <div className="hero__text reveal">
          <span className="eyebrow">
            <span className="dot" /> {h.available}
          </span>
          <h1 className="hero__title">
            {h.hi} <em>{h.name}</em>.
            <br />
            {h.role} <span className="hero__accent">{h.accent}</span>.
          </h1>
          <p className="hero__lead">{h.tagline}</p>
          <p className="hero__sub">{h.title}</p>

          <div className="hero__actions">
            <a href="#contacto" className="btn btn--primary">
              <WhatsAppIcon width={20} height={20} /> {h.bookBtn}
            </a>
            <a href="#contacto" className="btn btn--ghost" data-tab="software">
              {h.quoteBtn} <ArrowIcon width={18} height={18} />
            </a>
          </div>

          <div className="hero__socials">
            <span>{h.follow}</span>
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
            <img src={PROFILE.photo} alt={h.portraitAlt} loading="eager" />
            <div className="portrait__ring" />
          </div>
          <div className="floating floating--a">
            <strong>{h.float1Title}</strong>
            <span>{h.float1Sub}</span>
          </div>
          <div className="floating floating--b">
            <strong>{h.float2Title}</strong>
            <span>{h.float2Sub}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
