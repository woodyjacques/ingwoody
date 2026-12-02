import { useEffect, useRef, useState } from "react";
import { TIKTOK_USER, TIKTOK_VIDEOS, PROFILE } from "../config";
import { TikTokIcon, ArrowIcon } from "./Icons";
import AutoSlider from "./AutoSlider";

/**
 * Un reel de TikTok con el reproductor oficial por video.
 * El iframe se monta solo cuando la tarjeta se acerca a la pantalla,
 * para no cargar todos los reproductores de golpe.
 */
function TikTokCard({ id, title }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { setReady(true); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) { setReady(true); io.disconnect(); } }),
      { rootMargin: "0px 400px 0px 400px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <article className="tt" ref={ref}>
      <div className="tt__frame">
        {ready && (
          <iframe
            src={`https://www.tiktok.com/embed/v2/${id}?lang=es-ES`}
            title={title || "Video de TikTok"}
            allow="encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            loading="lazy"
            scrolling="no"
          />
        )}
      </div>
      {title && (
        <a className="tt__title" href={`https://www.tiktok.com/@${TIKTOK_USER}/video/${id}`} target="_blank" rel="noreferrer">
          {title}
        </a>
      )}
    </article>
  );
}

export default function TikTokReels() {
  const profile = `https://www.tiktok.com/@${TIKTOK_USER}`;
  return (
    <section id="reels" className="section reels">
      <div className="container">
        <div className="section__head section__head--row reveal">
          <div>
            <span className="eyebrow">Reels</span>
            <h2 className="section__title">Contenido corto y directo.</h2>
            <p className="section__text">
              Tips rápidos de programación, IA y vida de ingeniero. Toca o pasa el cursor sobre un reel para detenerlo y reproducirlo.
            </p>
          </div>
          <a href={profile} target="_blank" rel="noreferrer" className="tt-profile">
            <img src={PROFILE.photo} alt="" />
            <span>
              <strong><TikTokIcon width={16} height={16} /> @{TIKTOK_USER}</strong>
              <small>Seguir en TikTok</small>
            </span>
            <ArrowIcon width={18} height={18} />
          </a>
        </div>

        <div className="reveal">
          <AutoSlider seconds={70} className="slider--tiktok">
            {TIKTOK_VIDEOS.map((v) => <TikTokCard key={v.id} {...v} />)}
          </AutoSlider>
        </div>
      </div>
    </section>
  );
}
