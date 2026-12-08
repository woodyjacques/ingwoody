import { useEffect, useRef, useState } from "react";
import { TIKTOK_USER, PROFILE } from "../config";
import { TikTokIcon, ArrowIcon } from "./Icons";
import AutoSlider from "./AutoSlider";
import { useI18n } from "../i18n/context";
import reels from "../reels.json";

const fmtViews = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")} k` : String(n));

/**
 * Un reel dentro de su tarjeta: el video (public/reels/<id>.mp4) se reproduce en silencio
 * al pasar el cursor y se detiene al salir. Al hacer clic se abre ese video en TikTok.
 * Los archivos se actualizan con `npm run reels` (TikTok ya no permite incrustar el reproductor).
 */
function TikTokCard({ id, title, views }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const url = `https://www.tiktok.com/@${TIKTOK_USER}/video/${id}`;

  const play = () => { const v = ref.current; if (!v) return; v.muted = true; v.play().then(() => setPlaying(true)).catch(() => {}); };
  const pause = () => { const v = ref.current; if (!v) return; v.pause(); setPlaying(false); };

  // Al salir de la pantalla se detiene para no gastar batería/datos.
  useEffect(() => {
    const v = ref.current;
    if (!v || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((en) => { if (!en[0].isIntersecting) pause(); }, { threshold: 0.1 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <article className="tt">
      <a
        className={`tt__frame tt__frame--video ${playing ? "is-playing" : ""}`}
        href={url}
        target="_blank"
        rel="noreferrer"
        onMouseEnter={play}
        onMouseLeave={pause}
        onFocus={play}
        onBlur={pause}
        aria-label={title}
        title="Ver en TikTok"
      >
        <video ref={ref} src={`/reels/${id}.mp4`} poster={`/reels/${id}.jpg`} muted loop playsInline preload="none" />
        <span className="tt__state" aria-hidden="true">{playing ? "" : "▶"}</span>
        <span className="tt__badge"><TikTokIcon width={13} height={13} /> {views != null && fmtViews(views)}</span>
      </a>
    </article>
  );
}

export default function TikTokReels() {
  const { t } = useI18n();
  const r = t.reels;
  const profile = `https://www.tiktok.com/@${TIKTOK_USER}`;
  return (
    <section id="reels" className="section reels">
      <div className="container">
        <div className="section__head section__head--row reveal">
          <div>
            <span className="eyebrow">{r.eyebrow}</span>
            <h2 className="section__title">{r.title}</h2>
            <p className="section__text">{r.text}</p>
          </div>
          <a href={profile} target="_blank" rel="noreferrer" className="tt-profile">
            <img src={PROFILE.photo} alt="" />
            <span>
              <strong><TikTokIcon width={16} height={16} /> @{TIKTOK_USER}</strong>
              <small>{r.follow}</small>
            </span>
            <ArrowIcon width={18} height={18} />
          </a>
        </div>

        <div className="reveal">
          <AutoSlider seconds={70} className="slider--tiktok">
            {reels.map((v) => <TikTokCard key={v.id} {...v} />)}
          </AutoSlider>
        </div>
      </div>
    </section>
  );
}
