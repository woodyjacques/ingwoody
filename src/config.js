// ───────────────────────────────────────────────────────────────
//  CONFIGURACIÓN PERSONAL
//  Cambia aquí tu número de WhatsApp. Formato internacional,
//  solo dígitos, sin "+", espacios ni guiones.
//  Ejemplo: Honduras +504 9999-9999  →  "50499999999"
// ───────────────────────────────────────────────────────────────
export const WHATSAPP_NUMBER = "18098820434";

export const PROFILE = {
  name: "Woody Jacques",
  brand: "Ing. Woody",
  title: "Ingeniero en Sistemas · Desarrollador Full-Stack",
  tagline: "Convierto ideas en aplicaciones web, móviles y de escritorio.",
  bio: "Soy Woody, Ingeniero en Sistemas experto en desarrollo de aplicaciones full-stack. Diseño y construyo productos digitales completos: desde la interfaz que ve el usuario hasta la base de datos y la infraestructura que los sostiene. También comparto contenido de tecnología y programación en mis redes.",
  location: "Disponible para proyectos remotos",
  photo: "/img/foto-1.jpeg",
  photoAlt: "/img/foto-2.jpeg",
  photoCasual: "/img/foto-3.jpeg",
};

export const SOCIALS = [
  {
    id: "tiktok",
    label: "TikTok",
    handle: "@ing_woody",
    url: "https://www.tiktok.com/@ing_woody",
    desc: "Tips y contenido de programación",
  },
  {
    id: "instagram",
    label: "Instagram",
    handle: "@ing_woody1",
    url: "https://www.instagram.com/ing_woody1",
    desc: "Día a día y proyectos",
  },
  {
    id: "youtube",
    label: "YouTube",
    handle: "@IngWoody",
    url: "https://www.youtube.com/@IngWoody",
    desc: "Tutoriales y desarrollo en video",
  },
  {
    id: "github",
    label: "GitHub",
    handle: "woodyjacques",
    url: "https://github.com/woodyjacques",
    desc: "Código abierto y repositorios",
  },
  {
    id: "workana",
    label: "Workana",
    handle: "Ing. Wo.",
    url: "https://www.workana.com/freelancer/ce0e9b67ba6a4daddcdee80f01fc8d04",
    desc: "Perfil freelance y proyectos",
  },
  {
    id: "linktree",
    label: "Linktree",
    handle: "Wjacques",
    url: "https://linktr.ee/Wjacques",
    desc: "Todos mis enlaces",
  },
];

export const SKILLS = [
  "React.js", "React Native", "Nest.js", "Node.js", "JavaScript",
  "TypeScript", "SQL", "Electron", "HTML5", "CSS3", "APIs REST", "Git",
];

export const SERVICES = [
  {
    title: "Aplicaciones web",
    desc: "Sitios y plataformas rápidas, responsivas y escalables con React y Nest.js.",
    icon: "web",
  },
  {
    title: "Apps móviles",
    desc: "Aplicaciones para Android e iOS con React Native, una sola base de código.",
    icon: "mobile",
  },
  {
    title: "Software de escritorio",
    desc: "Herramientas para Windows, macOS y Linux construidas con Electron.",
    icon: "desktop",
  },
  {
    title: "Asesoría técnica",
    desc: "Arquitectura, bases de datos, revisión de código y mentoría para tu equipo.",
    icon: "chat",
  },
];

// ───────────────────────────────────────────────────────────────
//  GITHUB — los repos públicos se cargan en vivo desde la API.
//  FALLBACK_REPOS se muestra si la API no responde (límite de peticiones, sin internet).
// ───────────────────────────────────────────────────────────────
export const GITHUB_USER = "woodyjacques";
export const GITHUB_PROFILE_URL = "https://github.com/woodyjacques";
export const PORTFOLIO_URL = "https://Woodyjacques.netlify.app";

export const FALLBACK_REPOS = [
  { name: "GymDesk-desktop", description: "Sistema de escritorio para la gestión de gimnasios.", language: "HTML", html_url: "https://github.com/woodyjacques/GymDesk-desktop", stargazers_count: 0, updated_at: "2026-09-15" },
  { name: "Curso-logica-programacion", description: "Material del curso de lógica de programación desde cero.", language: "HTML", html_url: "https://github.com/woodyjacques/Curso-logica-programacion", stargazers_count: 0, updated_at: "2026-05-01" },
  { name: "starkbook-web", description: "Es la parte web de la aplicación de libros gratis.", language: "TypeScript", html_url: "https://github.com/woodyjacques/starkbook-web", stargazers_count: 0, updated_at: "2025-04-10" },
  { name: "stark-desktop", description: "Es la parte escritorio de starkbook.", language: "JavaScript", html_url: "https://github.com/woodyjacques/stark-desktop", stargazers_count: 0, updated_at: "2025-04-10" },
  { name: "Artista-frontend", description: "Frontend de la plataforma Artista.", language: "TypeScript", html_url: "https://github.com/woodyjacques/Artista-frontend", stargazers_count: 0, updated_at: "2025-04-08" },
];

// ───────────────────────────────────────────────────────────────
//  YOUTUBE — canal @IngWoody. Solo necesitas el ID del video
//  (lo que va después de "v=" o de "/shorts/").
// ───────────────────────────────────────────────────────────────
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@IngWoody";
export const YOUTUBE_CHANNEL_ID = "UCHaIPfJ7fi_fLiIbyD7xdqA";

export const YOUTUBE_VIDEOS = [
  { id: "LPqHAAdnqWw", title: "Curso de Lógica de Programación desde Cero | COMPLETO 2026 🚀" },
  { id: "0KW9xbu8wpw", title: "GitHub fue hackeado por una extensión de VS Code: protege tu cuenta en 3 pasos" },
  { id: "CmkIs0sjl_Y", title: "5 cosas que tu universidad NO te enseña si estudias Sistemas en RD" },
  { id: "U7Sxz3wcAdc", title: "Unboxing de mi nuevo setup de programador: Mac mini, Osmo Action 6 y monitor Dell 27" },
  { id: "fs8NDIrhpck", title: "Tu celular sonó ANTES del terremoto en Venezuela (y por qué el iPhone no)" },
  { id: "fGhkVFPc2fs", title: "Atrapados bajo los escombros, los encontraron gracias a Starlink" },
];


// ───────────────────────────────────────────────────────────────
//  TIKTOK — se incrusta el perfil con el widget oficial de TikTok.
// ───────────────────────────────────────────────────────────────
export const TIKTOK_USER = "ing_woody";

// Reels de TikTok que se muestran en el slider (el ID va al final de la URL
// del video: tiktok.com/@ing_woody/video/<ID>). El reproductor oficial ya
// muestra el texto de cada video.
export const TIKTOK_VIDEOS = [
  { id: "7714412741141843207" },
  { id: "7714018785270779154" },
  { id: "7713633784251288839" },
  { id: "7713278738917608724" },
  { id: "7713276250395086098" },
  { id: "7712930511802387719" },
  { id: "7712510074761055495" },
  { id: "7712153516701207826" },
  { id: "7711802975517216007" },
];
