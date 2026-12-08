/**
 * Descarga los últimos videos públicos de la cuenta de TikTok (TIKTOK_USER en src/config.js)
 * desde la página de inserción del perfil y guarda miniaturas + datos en:
 *   public/reels/<id>.jpg (miniatura), public/reels/<id>.mp4 (video) y src/reels.json
 * Ejecutar: npm run reels   (y luego revisar en local antes de subir)
 */
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { execSync } from "child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const user = readFileSync(join(root, "src/config.js"), "utf8").match(/TIKTOK_USER = "([^"]+)"/)[1];
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const html = await (await fetch(`https://www.tiktok.com/embed/@${user}`, { headers: { "user-agent": UA, "accept-language": "es-ES,es;q=0.9" } })).text();
const m = html.match(/"videoList":(\[.*?\])\s*[,}]/s);
if (!m) throw new Error("TikTok no devolvió la lista de videos (¿captcha o perfil privado?)");
const list = JSON.parse(m[1]);
mkdirSync(join(root, "public/reels"), { recursive: true });
const out = [];
for (const v of list) {
  const res = await fetch(v.coverUrl, { headers: { "user-agent": UA, referer: "https://www.tiktok.com/" } });
  if (!res.ok) { console.warn(`miniatura ${v.id}: HTTP ${res.status}`); continue; }
  const file = join(root, `public/reels/${v.id}.jpg`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  try { execSync(`sips -Z 720 "${file}" && sips -s format jpeg -s formatOptions 78 "${file}" --out "${file}.tmp" && mv "${file}.tmp" "${file}"`, { stdio: "ignore" }); } catch { /* sin sips (no es macOS): se deja la original */ }
  const vid = await fetch(v.playAddr, { headers: { "user-agent": UA, referer: "https://www.tiktok.com/" } });
  if (vid.ok) writeFileSync(join(root, `public/reels/${v.id}.mp4`), Buffer.from(await vid.arrayBuffer()));
  else console.warn(`video ${v.id}: HTTP ${vid.status}`);
  out.push({ id: v.id, title: (v.desc || "").replace(/#\S+/g, "").replace(/\s+/g, " ").trim(), views: v.stats?.playCount ?? v.playCount ?? null });
  console.log(`✓ ${v.id} · ${out.at(-1).title.slice(0, 50)} · ${out.at(-1).views} vistas`);
}
writeFileSync(join(root, "src/reels.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`${out.length} reels guardados en src/reels.json`);
