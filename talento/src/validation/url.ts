const isProduction = import.meta.env.MODE === 'production';

export const linkBackend: string = isProduction
  ? import.meta.env.VITE_BACKEND_URL_PROD
  : import.meta.env.VITE_BACKEND_URL;

export const linkFrontend: string = isProduction
  ? import.meta.env.VITE_FRONTEND_URL_PROD
  : import.meta.env.VITE_FRONTEND_URL;

export const linkIngwoody: string = isProduction
  ? import.meta.env.VITE_INGWOODY_URL_PROD
  : import.meta.env.VITE_INGWOODY_URL;
