import { useEffect, useState } from "react";
import { PROFILE } from "../config";
import { useI18n } from "../i18n/context";
import { LANGS } from "../i18n/translations";
import { WhatsAppIcon, SunIcon, MoonIcon } from "./Icons";

export default function Nav({ theme, onToggleTheme }) {
  const { t, lang, setLang } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const links = [
    { href: "#sobre-mi", label: t.nav.about },
    { href: "#servicios", label: t.nav.services },
    { href: "#videos", label: t.nav.videos },
    { href: "#proyectos", label: t.nav.projects },
    { href: "#reels", label: t.nav.reels },
    { href: "#redes", label: t.nav.socials },
    { href: "#contacto", label: t.nav.contact },
    { href: "#talento", label: t.nav.talento, signal: true },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const controls = (
    <div className="nav__controls">
      <div className="lang" role="group" aria-label={t.nav.language}>
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            className={`lang__btn ${lang === l.code ? "is-active" : ""}`}
            aria-pressed={lang === l.code}
            title={l.name}
            onClick={() => setLang(l.code)}
          >
            {l.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="theme-btn"
        onClick={onToggleTheme}
        aria-label={theme === "dark" ? t.nav.light : t.nav.dark}
        title={theme === "dark" ? t.nav.light : t.nav.dark}
      >
        {theme === "dark" ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
      </button>
    </div>
  );

  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
      <div className="container nav__inner">
        <a href="#inicio" className="nav__brand" onClick={() => setOpen(false)}>
          <img src={PROFILE.photo} alt="" className="nav__avatar" />
          <span>{PROFILE.brand}</span>
        </a>

        <nav className={`nav__links ${open ? "is-open" : ""}`} aria-label="Principal">
          {links.map((l) => (
            <a key={l.href} href={l.href} className={l.signal ? "nav__signal" : undefined} onClick={() => setOpen(false)}>
              {l.signal && (
                <span className="signal" aria-hidden="true">
                  <span className="signal__ring" />
                  <span className="signal__ring signal__ring--2" />
                </span>
              )}
              {l.label}
            </a>
          ))}
          <div className="nav__mobile-controls">{controls}</div>
          <a href="#contacto" className="btn btn--primary btn--sm nav__cta" onClick={() => setOpen(false)}>
            <WhatsAppIcon width={18} height={18} /> {t.nav.book}
          </a>
        </nav>

        <div className="nav__desktop-controls">{controls}</div>

        <a href="#contacto" className="nav__cta-mobile" aria-label={t.nav.book} title={t.nav.book} onClick={() => setOpen(false)}>
          <WhatsAppIcon width={20} height={20} />
        </a>

        <button
          className={`nav__toggle ${open ? "is-open" : ""}`}
          aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
