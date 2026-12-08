import { useEffect } from "react";

// Al entrar con un ancla en la URL (ej. ingwoody.com/#contacto) la página aún no está
// dibujada cuando el navegador intenta ir a ella, así que se queda arriba.
// Este hook repite el desplazamiento cuando la sección ya existe.
export default function useHashScroll() {
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(window.location.hash.replace("#", ""));
      if (!id) return;
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    // Un par de intentos: tras el primer render y tras cargar fuentes/imágenes.
    const t1 = setTimeout(go, 50);
    const t2 = setTimeout(go, 400);
    window.addEventListener("hashchange", go);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("hashchange", go); };
  }, []);
}
