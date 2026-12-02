import { useEffect, useState } from "react";

const STORAGE_KEY = "ingwoody.theme";

const readInitial = () => {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "dark" || v === "light") return v;
  } catch { /* sin almacenamiento */ }
  return "dark";
};

/** Tema claro/oscuro: oscuro por defecto; recuerda la elección del visitante. */
export default function useTheme() {
  const [theme, setTheme] = useState(readInitial);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0f1412" : "#f7f4ee");
  }, [theme]);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* sin almacenamiento */ }
  };

  return { theme, toggle };
}
