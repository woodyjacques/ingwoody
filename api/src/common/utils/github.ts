/** Enlace de perfil de GitHub ya normalizado: https://github.com/usuario (1–39 caracteres, sin guiones al inicio/final). */
export const GITHUB_PROFILE_RE = /^https:\/\/github\.com\/(?!-)(?!.*--)[A-Za-z0-9-]{1,39}(?<!-)$/;

/**
 * Acepta "usuario", "@usuario", "github.com/usuario" o "https://www.github.com/usuario/?x=1"
 * y devuelve "https://github.com/usuario". Si no se parece a un perfil, devuelve el valor tal cual
 * (recortado) para que la validación lo rechace con un mensaje claro.
 */
export function normalizeGithubUrl(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  let v = value.trim();
  if (!v) return v;
  v = v.replace(/^@/, '');
  const m = v.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)\/?(?:[?#].*)?$/i);
  if (m) return `https://github.com/${m[1]}`;
  if (/^[A-Za-z0-9-]{1,39}$/.test(v)) return `https://github.com/${v}`;
  return v;
}
