import { useI18n } from "../i18n/context";
import { SERVICE_ICONS, ArrowIcon } from "./Icons";

export default function Services() {
  const { t } = useI18n();
  const s = t.services;
  return (
    <section id="servicios" className="section services">
      <div className="container">
        <div className="section__head reveal">
          <span className="eyebrow">{s.eyebrow}</span>
          <h2 className="section__title">{s.title}</h2>
          <p className="section__text">{s.text}</p>
        </div>

        <div className="services__grid">
          {s.items.map((it, i) => {
            const Icon = SERVICE_ICONS[it.icon];
            return (
              <article key={it.icon} className="service reveal" style={{ "--i": i }}>
                <div className="service__icon"><Icon /></div>
                <h3>{it.title}</h3>
                <p>{it.desc}</p>
                <a href="#contacto" className="service__link" data-tab="software">
                  {s.quote} <ArrowIcon width={16} height={16} />
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
