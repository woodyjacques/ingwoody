import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV?.trim().toLowerCase() || 'development';
export const isProduction = nodeEnv === 'production';

// Selección de URLs según el entorno (misma convención que los otros proyectos).
export const URL_BACKEND = isProduction
  ? process.env.URL_BACKEND_PRODUCTION || 'https://api.talento.ingwoody.com'
  : process.env.URL_BACKEND_DEV || 'http://localhost:4010';

export const URL_FRONTEND = isProduction
  ? process.env.URL_FRONTEND_PRODUCTION || 'https://talento.ingwoody.com'
  : process.env.URL_FRONTEND_DEV || 'http://localhost:5174';

/** Orígenes permitidos por CORS: el frontend del entorno + el sitio principal (para el enlace "Talento"). */
export const CORS_ORIGINS = [
  URL_FRONTEND,
  'https://talento.ingwoody.com',
  'https://ingwoody.com',
  'https://www.ingwoody.com',
  'http://localhost:5174',
  'http://localhost:4173',
];
