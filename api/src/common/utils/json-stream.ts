/**
 * Extrae los objetos ya completos del array `key` dentro de un JSON que todavía está llegando.
 * Recorre el texto respetando cadenas y escapes; devuelve solo los elementos que cierran bien.
 */
export function extractCompleteItems(text: string, key: string): unknown[] {
  const keyPos = text.indexOf(`"${key}"`);
  if (keyPos < 0) return [];
  const start = text.indexOf('[', keyPos);
  if (start < 0) return [];
  const items: unknown[] = [];
  let depth = 0; let inStr = false; let esc = false; let objStart = -1;
  for (let i = start + 1; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') { if (depth === 0) objStart = i; depth++; continue; }
    if (ch === '}') {
      depth--;
      if (depth === 0 && objStart >= 0) {
        try { items.push(JSON.parse(text.slice(objStart, i + 1))); } catch { /* incompleto o inválido: se ignora */ }
        objStart = -1;
      }
      continue;
    }
    if (ch === ']' && depth === 0) break;
  }
  return items;
}
