import { PROFILE, SKILLS } from "../config";
import { useI18n } from "../i18n/context";

export default function About() {
  const { t } = useI18n();
  const a = t.about;
  return (
    <section id="sobre-mi" className="section about">
      <div className="container about__grid">
        <div className="about__photo reveal">
          <img className="about__main" src={PROFILE.photoCasual} alt={a.photoAlt} loading="lazy" />
          <div className="about__card">
            <span className="about__card-label">{a.cardLabel}</span>
            <strong>{PROFILE.name}</strong>
          </div>
        </div>

        <div className="about__content reveal reveal--delay">
          <span className="eyebrow">{a.eyebrow}</span>
          <h2 className="section__title">
            {a.title} <em>{a.titleEm}</em>.
          </h2>
          <p className="section__text">{a.bio}</p>

          <ul className="stats">
            {a.stats.map((s) => (
              <li key={s.l}>
                <strong>{s.n}</strong>
                <span>{s.l}</span>
              </li>
            ))}
          </ul>

          <div className="skills">
            {SKILLS.map((k) => (
              <span key={k} className="chip">{k}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
