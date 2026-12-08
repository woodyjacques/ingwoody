/** Validaciones compartidas por los formularios (registro, perfil). */

// Correo "de verdad": usuario@dominio.tld, sin espacios, con un punto en el dominio y TLD de 2+ letras.
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export const isValidEmail = (v: string) => EMAIL_RE.test(v.trim());
export const emailError = (v: string) => (v && !isValidEmail(v) ? 'Escribe un correo válido, por ejemplo nombre@dominio.com' : '');

// Usuario de GitHub: 1–39 caracteres alfanuméricos o guiones, sin guion al inicio/final ni dobles guiones.
const GH_USER_RE = /^(?!-)(?!.*--)[A-Za-z0-9-]{1,39}(?<!-)$/;

/**
 * Acepta "usuario", "github.com/usuario", "https://github.com/usuario/" o "@usuario"
 * y devuelve el usuario, o null si no tiene forma de perfil de GitHub.
 */
export function parseGithubUser(input: string): string | null {
  let v = input.trim();
  if (!v) return null;
  v = v.replace(/^@/, '');
  const m = v.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)\/?(?:[?#].*)?$/i);
  if (m) v = m[1];
  else if (/[/.:\s]/.test(v)) return null; // tiene pinta de URL de otro sitio o de texto raro
  return GH_USER_RE.test(v) ? v : null;
}
export const githubUrlFor = (user: string) => `https://github.com/${user}`;

export interface GithubLookup {
  login: string; name: string | null; avatar_url: string; html_url: string; bio: string | null;
  public_repos: number; followers: number; location: string | null; company: string | null; blog: string | null;
}

/** Comprueba que el usuario existe en GitHub (API pública, sin token: 60 consultas/hora por IP). */
export async function lookupGithubUser(user: string, signal?: AbortSignal): Promise<GithubLookup | null | 'limit'> {
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}`, { signal, headers: { Accept: 'application/vnd.github+json' } });
  if (res.status === 404) return null;
  if (res.status === 403 || res.status === 429) return 'limit';
  if (!res.ok) throw new Error(`GitHub respondió ${res.status}`);
  return (await res.json()) as GithubLookup;
}
