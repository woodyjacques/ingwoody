import { addDays, addHours, ageFrom, escapeHtml, slugify } from './text';

describe('utils/text', () => {
  it('slugify quita acentos, espacios y símbolos', () => {
    expect(slugify('José Pérez Núñez')).toBe('jose-perez-nunez');
    expect(slugify('  Ana   María!! ')).toBe('ana-maria');
    expect(slugify('')).toBe('dev');
    expect(slugify('a'.repeat(80)).length).toBe(48);
  });

  it('escapeHtml neutraliza etiquetas', () => {
    expect(escapeHtml('<b onclick="x">Hola & "adiós"</b>')).toBe('&lt;b onclick=&quot;x&quot;&gt;Hola &amp; &quot;adiós&quot;&lt;/b&gt;');
    expect(escapeHtml(null)).toBe('');
  });

  it('addHours/addDays suman tiempo', () => {
    const d = new Date('2026-01-01T00:00:00Z');
    expect(addHours(d, 48).toISOString()).toBe('2026-01-03T00:00:00.000Z');
    expect(addDays(d, 30).toISOString()).toBe('2026-01-31T00:00:00.000Z');
  });

  it('ageFrom calcula años cumplidos (mayoría de edad)', () => {
    const now = new Date();
    const y = now.getUTCFullYear();
    const eighteenToday = new Date(Date.UTC(y - 18, now.getUTCMonth(), now.getUTCDate()));
    const eighteenTomorrow = new Date(Date.UTC(y - 18, now.getUTCMonth(), now.getUTCDate() + 1));
    expect(ageFrom(eighteenToday)).toBe(18);
    expect(ageFrom(eighteenTomorrow)).toBe(17);
  });
});
