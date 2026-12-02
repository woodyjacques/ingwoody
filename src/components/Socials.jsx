import { SOCIALS } from "../config";
import { useI18n } from "../i18n/context";
import { SOCIAL_ICONS, ArrowIcon } from "./Icons";

export default function Socials() {
  const { t } = useI18n();
  const s = t.socials;
  return (
    <section id="redes" className="section socials">
      <div className="container">
        <div className="section__head reveal">
          <span className="eyebrow">{s.eyebrow}</span>
          <h2 className="section__title">{s.title}</h2>
          <p className="section__text">{s.text}</p>
        </div>

        <div className="socials__grid">
          {SOCIALS.map((so, i) => {
            const Icon = SOCIAL_ICONS[so.id];
            return (
              <a
                key={so.id}
                href={so.url}
                target="_blank"
                rel="noreferrer"
                className={`social social--${so.id} reveal`}
                style={{ "--i": i }}
              >
                <div className="social__icon"><Icon width={26} height={26} /></div>
                <div className="social__body">
                  <strong>{so.label}</strong>
                  <span className="social__handle">{so.handle}</span>
                  <span className="social__desc">{s.desc[so.id]}</span>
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
