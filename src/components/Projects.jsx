import { useEffect, useState } from "react";
import { GITHUB_USER, GITHUB_PROFILE_URL, PORTFOLIO_URL, FALLBACK_REPOS, DEPLOYED_SITES } from "../config";
import { GitHubIcon, ArrowIcon, LinkIcon } from "./Icons";
import AutoSlider from "./AutoSlider";

const LANG_COLORS = {
  JavaScript: "#f1e05a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#563d7c",
  Python: "#3572A5", Java: "#b07219", Dart: "#00B4AB", Kotlin: "#A97BFF", Swift: "#F05138",
  "C#": "#178600", PHP: "#4F5D95", Vue: "#41b883", Shell: "#89e051",
};

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("es", { month: "short", year: "numeric" });

const StarIcon = (p) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden {...p}>
    <path d="m12 3 2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.5 6.3 20.6l1.2-6.4L2.8 9.7l6.4-.8L12 3z" />
  </svg>
);

const ExternalIcon = (p) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    <path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
  </svg>
);

const GlobeIcon = (p) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden {...p}>
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);

/** Tarjeta de un sitio publicado: captura + nombre + descripción. Abre el sitio en Netlify. */
function SiteCard({ name, url, image, tag, desc }) {
  return (
    <a className="site" href={url} target="_blank" rel="noreferrer" aria-label={`Abrir ${name}`} draggable={false}>
      <div className="site__shot">
        <img src={image} alt={`Captura de ${name}`} loading="lazy" draggable={false} />
        <span className="site__tag">{tag}</span>
        <span className="site__open"><ExternalIcon /> Visitar sitio</span>
      </div>
      <div className="site__body">
        <h3>{name}</h3>
        <p>{desc}</p>
        <span className="site__url">{url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
      </div>
    </a>
  );
}

export default function Projects() {
  const [repos, setRepos] = useState(FALLBACK_REPOS);
  const [status, setStatus] = useState("loading"); // loading | live | fallback

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=12&type=owner`, {
      signal: ctrl.signal,
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        const list = data.filter((r) => !r.fork && !r.archived);
        if (list.length) { setRepos(list); setStatus("live"); } else setStatus("fallback");
      })
      .catch(() => setStatus("fallback"));
    return () => ctrl.abort();
  }, []);

  return (
    <section id="proyectos" className="section projects">
      <div className="container">
        <div className="section__head section__head--row reveal">
          <div>
            <span className="eyebrow">Proyectos</span>
            <h2 className="section__title">Lo que he construido.</h2>
            <p className="section__text">
              Sitios y sistemas publicados en producción, además de mi código abierto en GitHub.
            </p>
          </div>
          <div className="section__actions">
            <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer" className="btn btn--ghost">
              <LinkIcon width={18} height={18} /> Portafolio
            </a>
            <a href={GITHUB_PROFILE_URL} target="_blank" rel="noreferrer" className="btn btn--ghost">
              <GitHubIcon width={18} height={18} /> GitHub
            </a>
          </div>
        </div>

        {/* ── Sitios en producción ── */}
        <div className="videos__block reveal">
          <h3 className="videos__label"><GlobeIcon /> Sitios en producción · {DEPLOYED_SITES.length}</h3>
          <AutoSlider seconds={90} className="slider--sites">
            {DEPLOYED_SITES.map((s) => <SiteCard key={s.url} {...s} />)}
          </AutoSlider>
        </div>

        {/* ── Repos de GitHub ── */}
        <div className={`videos__block reveal ${status === "loading" ? "is-loading" : ""}`}>
          <h3 className="videos__label">
            <GitHubIcon width={20} height={20} /> Código abierto en GitHub
            {status === "live" && <span className="live-badge"><span className="dot" /> en vivo</span>}
          </h3>
          <AutoSlider seconds={38} className="slider--projects">
            {repos.map((r) => (
              <a key={r.name} href={r.html_url} target="_blank" rel="noreferrer" className="repo">
                <div className="repo__top">
                  <span className="repo__icon"><GitHubIcon width={18} height={18} /></span>
                  <h3>{r.name.replace(/[-_]/g, " ")}</h3>
                </div>
                <p>{r.description || "Repositorio público en GitHub."}</p>
                <div className="repo__meta">
                  {r.language && (
                    <span className="repo__lang">
                      <i style={{ background: LANG_COLORS[r.language] || "#999" }} /> {r.language}
                    </span>
                  )}
                  <span className="repo__stat"><StarIcon /> {r.stargazers_count}</span>
                  <span className="repo__date">{fmtDate(r.updated_at)}</span>
                  <ArrowIcon className="repo__arrow" width={16} height={16} />
                </div>
              </a>
            ))}
          </AutoSlider>
        </div>
      </div>
    </section>
  );
}
