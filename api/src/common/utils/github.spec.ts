import { GITHUB_PROFILE_RE, normalizeGithubUrl } from './github';

describe('normalizeGithubUrl', () => {
  it.each([
    ['woodyjacques', 'https://github.com/woodyjacques'],
    ['@woodyjacques', 'https://github.com/woodyjacques'],
    ['github.com/woodyjacques', 'https://github.com/woodyjacques'],
    ['https://www.github.com/woodyjacques/', 'https://github.com/woodyjacques'],
    ['http://github.com/woodyjacques?tab=repos', 'https://github.com/woodyjacques'],
  ])('normaliza %s', (input, out) => {
    expect(normalizeGithubUrl(input)).toBe(out);
    expect(GITHUB_PROFILE_RE.test(out)).toBe(true);
  });

  it.each(['https://gitlab.com/alguien', 'deiojdpejpoidjeidjed con espacios', 'https://github.com/usuario/repo', '-malo', 'https://github.com/', 'https://github.com/a--b'])('rechaza %s', (input) => {
    expect(GITHUB_PROFILE_RE.test(String(normalizeGithubUrl(input)))).toBe(false);
  });

  it('deja pasar vacío y no-strings sin tocarlos', () => {
    expect(normalizeGithubUrl('')).toBe('');
    expect(normalizeGithubUrl(undefined)).toBeUndefined();
  });
});
