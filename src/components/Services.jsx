import { SERVICES } from "../config";
import { SERVICE_ICONS, ArrowIcon } from "./Icons";

export default function Services() {
  return (
    <section id="servicios" className="section services">
      <div className="container">
        <div className="section__head reveal">
          <span className="eyebrow">Servicios</span>
          <h2 className="section__title">¿En qué puedo ayudarte?</h2>
          <p className="section__text">
            Desde la idea hasta el lanzamiento. Trabajo contigo de forma clara y directa para que
            tu producto salga bien y a tiempo.
          </p>
        </div>

        <div className="services__grid">
          {SERVICES.map((s, i) => {
            const Icon = SERVICE_ICONS[s.icon];
            return (
              <article key={s.title} className="service reveal" style={{ "--i": i }}>
                <div className="service__icon"><Icon /></div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
                <a href="#contacto" className="service__link" data-tab="software">
                  Cotizar <ArrowIcon width={16} height={16} />
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
