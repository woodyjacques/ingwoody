import { SOCIALS } from "../config";
import { SOCIAL_ICONS, ArrowIcon } from "./Icons";

export default function Socials() {
  return (
    <section id="redes" className="section socials">
      <div className="container">
        <div className="section__head reveal">
          <span className="eyebrow">Mis redes</span>
          <h2 className="section__title">Encuéntrame donde estés.</h2>
          <p className="section__text">
            Comparto contenido de programación, proyectos y mi día a día como desarrollador.
          </p>
        </div>

        <div className="socials__grid">
          {SOCIALS.map((s, i) => {
            const Icon = SOCIAL_ICONS[s.id];
            return (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className={`social social--${s.id} reveal`}
                style={{ "--i": i }}
              >
                <div className="social__icon"><Icon width={26} height={26} /></div>
                <div className="social__body">
                  <strong>{s.label}</strong>
                  <span className="social__handle">{s.handle}</span>
                  <span className="social__desc">{s.desc}</span>
                </div>
                <ArrowIcon className="social__arrow" width={18} height={18} />
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
