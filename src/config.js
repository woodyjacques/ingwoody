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
  // Los textos (título, biografía, etc.) están en src/i18n/translations.js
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
  },
  {
    id: "instagram",
    label: "Instagram",
    handle: "@ing_woody1",
    url: "https://www.instagram.com/ing_woody1",
  },
  {
    id: "youtube",
    label: "YouTube",
    handle: "@IngWoody",
    url: "https://www.youtube.com/@IngWoody",
  },
  {
    id: "facebook",
    label: "Facebook",
    handle: "Woody Jacques",
    url: "https://www.facebook.com/woody.jacques.10",
  },
  {
    id: "github",
    label: "GitHub",
    handle: "woodyjacques",
    url: "https://github.com/woodyjacques",
  },
  {
    id: "workana",
    label: "Workana",
    handle: "Ing. Wo.",
    url: "https://www.workana.com/freelancer/ce0e9b67ba6a4daddcdee80f01fc8d04",
  },
  {
    id: "linktree",
    label: "Linktree",
    handle: "Wjacques",
    url: "https://linktr.ee/Wjacques",
  },
];

export const SKILLS = [
  "React.js", "React Native", "Nest.js", "Node.js", "JavaScript",
  "TypeScript", "SQL", "Electron", "HTML5", "CSS3", "APIs REST", "Git",
];


// ───────────────────────────────────────────────────────────────
//  GITHUB — los repos públicos se cargan en vivo desde la API.
//  FALLBACK_REPOS se muestra si la API no responde (límite de peticiones, sin internet).
// ───────────────────────────────────────────────────────────────
export const GITHUB_USER = "woodyjacques";
export const GITHUB_PROFILE_URL = "https://github.com/woodyjacques";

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

// ───────────────────────────────────────────────────────────────
//  SITIOS EN PRODUCCIÓN (Netlify). La imagen es una captura
//  guardada en public/projects/<nombre>.jpg. Al hacer clic se
//  abre la URL del sitio. tag y desc llevan los 3 idiomas.
// ───────────────────────────────────────────────────────────────
export const DEPLOYED_SITES = [
  { name: "Workiflex", url: "https://workiflex.netlify.app/", image: "/projects/workiflex.jpg", tag: { es: "Marketplace", en: "Marketplace", fr: "Marketplace" },
    desc: { es: "Plataforma para encontrar técnicos del hogar: refrigeración, plomería, electricidad y más.", en: "Platform to find home technicians: refrigeration, plumbing, electrical work and more.", fr: "Plateforme pour trouver des techniciens à domicile : réfrigération, plomberie, électricité et plus." } },
  { name: "Globalnecxum", url: "https://globalnecxum.netlify.app/", image: "/projects/globalnecxum.jpg", tag: { es: "Sistema de gestión", en: "Management system", fr: "Système de gestion" },
    desc: { es: "Control de procesos de importación: contenedores, costos, pagos y reportes en un solo lugar.", en: "Import process control: containers, costs, payments and reports in one place.", fr: "Gestion des processus d'importation : conteneurs, coûts, paiements et rapports au même endroit." } },
  { name: "Bankok", url: "https://bankok.netlify.app/", image: "/projects/bankok.jpg", tag: { es: "Fintech", en: "Fintech", fr: "Fintech" },
    desc: { es: "Plataforma de préstamos en línea con solicitud rápida y seguimiento del crédito.", en: "Online lending platform with quick application and loan tracking.", fr: "Plateforme de prêts en ligne avec demande rapide et suivi du crédit." } },
  { name: "Photo Sport", url: "https://photosport.netlify.app/", image: "/projects/photosport.jpg", tag: { es: "Fotografía", en: "Photography", fr: "Photographie" },
    desc: { es: "Galerías de eventos deportivos con búsqueda de fotos por número de corredor y reconocimiento facial.", en: "Sports event galleries with photo search by bib number and facial recognition.", fr: "Galeries d'événements sportifs avec recherche de photos par dossard et reconnaissance faciale." } },
  { name: "Artista", url: "https://artista-frontend.netlify.app/", image: "/projects/artista-frontend.jpg", tag: { es: "Plataforma social", en: "Social platform", fr: "Plateforme sociale" },
    desc: { es: "Apoyo al talento artístico de Ecuador: campañas, eventos, club de artistas y donaciones.", en: "Support for Ecuador's artistic talent: campaigns, events, artists' club and donations.", fr: "Soutien au talent artistique de l'Équateur : campagnes, événements, club d'artistes et dons." } },
  { name: "StarkBook", url: "https://starkbook.netlify.app/", image: "/projects/starkbook.jpg", tag: { es: "Catálogo", en: "Catalog", fr: "Catalogue" },
    desc: { es: "Biblioteca de libros gratis con búsqueda por categoría. Tiene versión web y de escritorio.", en: "Free book library with search by category. Available for web and desktop.", fr: "Bibliothèque de livres gratuits avec recherche par catégorie. Version web et bureau." } },
  { name: "Like Technology", url: "https://liketechnology.netlify.app/", image: "/projects/liketechnology.jpg", tag: { es: "E-commerce", en: "E-commerce", fr: "E-commerce" },
    desc: { es: "Tienda de tecnología y electrodomésticos en Barahona con catálogo, ofertas y registro de clientes.", en: "Technology and appliance store in Barahona with catalog, deals and customer accounts.", fr: "Boutique de technologie et d'électroménager à Barahona avec catalogue, offres et comptes clients." } },
  { name: "Timely", url: "https://timelyweb.netlify.app/", image: "/projects/timelyweb.jpg", tag: { es: "Reservas", en: "Bookings", fr: "Réservations" },
    desc: { es: "Conecta estilistas y clientes para reservar servicios de belleza y gestionar salones.", en: "Connects stylists and clients to book beauty services and manage salons.", fr: "Met en relation stylistes et clients pour réserver des services de beauté et gérer des salons." } },
  { name: "aMovie", url: "https://amovieweb.netlify.app/", image: "/projects/amovieweb.jpg", tag: { es: "Streaming", en: "Streaming", fr: "Streaming" },
    desc: { es: "Plataforma de entretenimiento para ver películas y series con inicio de sesión con Google.", en: "Entertainment platform to watch movies and series with Google sign-in.", fr: "Plateforme de divertissement pour regarder films et séries avec connexion Google." } },
  { name: "Electrosmart", url: "https://electrosmart.netlify.app/", image: "/projects/electrosmart.jpg", tag: { es: "IoT", en: "IoT", fr: "IoT" },
    desc: { es: "Monitoreo en tiempo real del consumo eléctrico del hogar para optimizar gastos.", en: "Real-time monitoring of household electricity consumption to optimize spending.", fr: "Suivi en temps réel de la consommation électrique du foyer pour optimiser les dépenses." } },
  { name: "NivelUp", url: "https://nivelup.netlify.app/", image: "/projects/nivelup.jpg", tag: { es: "Educación", en: "Education", fr: "Éducation" },
    desc: { es: "Plataforma educativa con recursos interactivos para reforzar conocimientos.", en: "Educational platform with interactive resources to reinforce learning.", fr: "Plateforme éducative avec des ressources interactives pour renforcer les connaissances." } },
  { name: "Respectful Shoes", url: "https://respectfulshoes.netlify.app/", image: "/projects/respectfulshoes.jpg", tag: { es: "E-commerce", en: "E-commerce", fr: "E-commerce" },
    desc: { es: "Tienda en línea de calzado respetuoso que cuida el desarrollo natural del pie.", en: "Online store for barefoot-style shoes that respect the foot's natural development.", fr: "Boutique en ligne de chaussures respectueuses du développement naturel du pied." } },
  { name: "Registro Vehicular", url: "https://registro-vehicular.netlify.app/", image: "/projects/registro-vehicular.jpg", tag: { es: "Sistema interno", en: "Internal system", fr: "Système interne" },
    desc: { es: "Revisión y registro de vehículos por número de placa para control institucional.", en: "Vehicle inspection and registration by license plate for institutional control.", fr: "Contrôle et enregistrement des véhicules par plaque d'immatriculation pour un usage institutionnel." } },
  { name: "McHabbo", url: "https://mchabbo.netlify.app/", image: "/projects/mchabbo.jpg", tag: { es: "Comunidad", en: "Community", fr: "Communauté" },
    desc: { es: "Hotel virtual estilo Habbo con registro de usuarios, rangos, horarios y novedades.", en: "Habbo-style virtual hotel with user registration, ranks, schedules and news.", fr: "Hôtel virtuel façon Habbo avec inscription, rangs, horaires et actualités." } },
  { name: "Legoft", url: "https://legoft.netlify.app/", image: "/projects/legoft.jpg", tag: { es: "Landing", en: "Landing page", fr: "Page vitrine" },
    desc: { es: "Página de servicios backend para potenciar el motor de tus aplicaciones.", en: "Backend services page to power the engine behind your applications.", fr: "Page de services backend pour propulser le moteur de vos applications." } },
];

// Plataforma Talento (subdominio): https://talento.ingwoody.com
export const TALENTO_URL = "https://talento.ingwoody.com";
