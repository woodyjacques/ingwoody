import { useI18n } from "../i18n/context";
import { ArrowIcon } from "./Icons";
import { linkTalento } from "../validation/url";

/* Sección de Talento (talento.ingwoody.com): plataforma para juniors. */
export default function Talento() {
  const { t } = useI18n();
  const s = t.talento;
  return (
    <section id="talento" className="talento">
      <div className="container">
        <div className="talento__card reveal">
          <div className="talento__glow" />
          <span className="eyebrow eyebrow--light">
            <span className="dot" /> {s.eyebrow}
          </span>
          <h2 className="talento__title">
            {s.title} <em>{s.titleAccent}</em>
          </h2>
          <p className="talento__text">{s.text}</p>
          <div className="talento__actions">
            <a href={`${linkTalento}/registro/junior`} className="btn btn--primary btn--lg" target="_blank" rel="noreferrer">
              {s.cta} <ArrowIcon width={18} height={18} />
            </a>
            <a href={`${linkTalento}/registro/empresa`} className="btn btn--ghost" target="_blank" rel="noreferrer">
              {s.ctaCompany}
            </a>
          </div>
          <p className="talento__note">{s.note}</p>
        </div>
      </div>
    </section>
  );
}
