import { canonicalEmail, hashIp, normalizeName, siteHost } from './duplicates.service';

describe('duplicados · normalización', () => {
  it('iguala correos con alias y puntos de Gmail', () => {
    expect(canonicalEmail('Juan.Perez+talento@gmail.com')).toBe('juanperez@gmail.com');
    expect(canonicalEmail('juanperez@googlemail.com')).toBe('juanperez@gmail.com');
    expect(canonicalEmail('ana+2@empresa.co')).toBe('ana@empresa.co');
    expect(canonicalEmail('a.na@empresa.co')).toBe('a.na@empresa.co');
  });
  it('iguala nombres sin acentos ni símbolos', () => {
    expect(normalizeName('  María-Fernanda  LÓPEZ ')).toBe(normalizeName('maria fernanda lopez'));
  });
  it('compara sitios por dominio', () => {
    expect(siteHost('https://www.NubeAndina.co/es/')).toBe('nubeandina.co');
    expect(siteHost('no es url')).toBeNull();
  });
  it('no deja huella de IP local y la huella no es la IP', () => {
    expect(hashIp('::1')).toBeNull();
    expect(hashIp('::ffff:127.0.0.1')).toBeNull();
    const h = hashIp('181.50.1.2');
    expect(h).toHaveLength(64);
    expect(h).not.toContain('181.50');
    expect(hashIp('::ffff:181.50.1.2')).toBe(h);
  });
});
