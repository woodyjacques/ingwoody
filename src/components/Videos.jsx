import { YOUTUBE_CHANNEL_URL, YOUTUBE_VIDEOS } from "../config";
import { YouTubeIcon, ArrowIcon } from "./Icons";
import AutoSlider from "./AutoSlider";

const PlayIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M8 5.5v13l11-6.5z" />
  </svg>
);

/** Tarjeta de video: al hacer clic abre el video directamente en YouTube. */
function YouTubeCard({ id, title, vertical = false }) {
  const href = vertical
    ? `https://www.youtube.com/shorts/${id}`
    : `https://www.youtube.com/watch?v=${id}`;
  const thumb = vertical
    ? `https://i.ytimg.com/vi/${id}/oar2.jpg`
    : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return (
    <a
      className={`yt ${vertical ? "yt--short" : ""}`}
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Ver en YouTube: ${title}`}
      draggable={false}
    >
      <div className="yt__frame">
        <img
          src={thumb}
          alt=""
          loading="lazy"
          draggable={false}
          onLoad={(e) => {
            // Si YouTube aún no generó la miniatura vertical, devuelve un marcador gris pequeño.
            const im = e.currentTarget;
            if (vertical && im.naturalWidth > 0 && im.naturalWidth < 300 && !im.dataset.fb) {
              im.dataset.fb = "1"; im.src = `https://i.ytimg.com/vi/${id}/hq720.jpg`;
            }
          }}
          onError={(e) => { e.currentTarget.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; }}
        />
        <span className="yt__play"><PlayIcon /> <b>{vertical ? "Ver" : "Reproducir"}</b></span>
      </div>
      <h4 className="yt__title">{title}</h4>
    </a>
  );
}

export default function Videos() {
  return (
    <section id="videos" className="section videos">
      <div className="container">
        <div className="section__head section__head--row reveal">
          <div>
            <span className="eyebrow">Videos</span>
            <h2 className="section__title">Mis videos en YouTube.</h2>
            <p className="section__text">
              Tutoriales, noticias tech y consejos para quienes estudian o trabajan en sistemas.
            </p>
          </div>
          <div className="section__actions">
            <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noreferrer" className="btn btn--ghost">
              <YouTubeIcon width={18} height={18} /> Suscribirme
            </a>
          </div>
        </div>

        <div className="reveal">
          <AutoSlider seconds={45} className="slider--videos">
            {YOUTUBE_VIDEOS.map((v) => <YouTubeCard key={v.id} {...v} />)}
          </AutoSlider>
        </div>
      </div>
    </section>
  );
}

