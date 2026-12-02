import { useEffect, useState } from "react";
import { PROFILE } from "../config";
import { WhatsAppIcon } from "./Icons";

const links = [
  { href: "#sobre-mi", label: "Sobre mí" },
  { href: "#servicios", label: "Servicios" },
  { href: "#videos", label: "Videos" },
  { href: "#proyectos", label: "Proyectos" },
  { href: "#reels", label: "Reels" },
  { href: "#redes", label: "Redes" },
  { href: "#contacto", label: "Contacto" },
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
      <div className="container nav__inner">
        <a href="#inicio" className="nav__brand" onClick={() => setOpen(false)}>
          <img src={PROFILE.photo} alt="" className="nav__avatar" />
          <span>{PROFILE.brand}</span>
        </a>

        <nav className={`nav__links ${open ? "is-open" : ""}`} aria-label="Principal">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <a href="#contacto" className="btn btn--primary btn--sm nav__cta" onClick={() => setOpen(false)}>
            <WhatsAppIcon width={18} height={18} /> Agendar
          </a>
        </nav>

        <button
          className={`nav__toggle ${open ? "is-open" : ""}`}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
