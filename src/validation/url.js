const isProduction = import.meta.env.MODE === "production";

export const linkTalento = isProduction
  ? import.meta.env.VITE_TALENTO_URL_PROD
  : import.meta.env.VITE_TALENTO_URL;
