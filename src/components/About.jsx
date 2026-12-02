import { PROFILE, SKILLS } from "../config";

const stats = [
  { n: "+5", l: "años programando" },
  { n: "3", l: "plataformas: web, móvil y escritorio" },
  { n: "100%", l: "compromiso con cada proyecto" },
];

export default function About() {
  return (
    <section id="sobre-mi" className="section about">
      <div className="container about__grid">
        <div className="about__photo reveal">
          <img className="about__main" src={PROFILE.photoAlt} alt={`${PROFILE.name} sentado en un banco de estudio`} loading="lazy" />
          <figure className="about__secondary">
            <img src={PROFILE.photoCasual} alt={`${PROFILE.name} en un evento de emprendimiento`} loading="lazy" />
            <figcaption>En comunidad y eventos tech</figcaption>
          </figure>
          <div className="about__card">
            <span className="about__card-label">Ing. en Sistemas</span>
            <strong>{PROFILE.name}</strong>
          </div>
        </div>

        <div className="about__content reveal reveal--delay">
          <span className="eyebrow">Sobre mí</span>
          <h2 className="section__title">
            Tecnología con un enfoque <em>humano y cercano</em>.
          </h2>
          <p className="section__text">{PROFILE.bio}</p>

          <ul className="stats">
            {stats.map((s) => (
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
