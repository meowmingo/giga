// Refreshes data/german.json (GIGA's German dub data) from AniWorld.
// Only shows whose German dub is not complete yet are re-checked, ongoing dubs first.
// Usage: node tools/refresh_german.mjs            (env: SECS = time limit, default 3000; WORKERS, default 3)
// Needs Node 18+. Reads tools/mapping.json (AniList id -> "slug|season:N|eps:a-b|movie:N|seasons:a-b").
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAP = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/mapping.json"), "utf8"));
const OUT = path.join(ROOT, "data/german.json");
const data = JSON.parse(fs.readFileSync(OUT, "utf8"));
const DEADLINE = Date.now() + (+process.env.SECS || 3000) * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36" };

let pauseUntil = 0, calls = 0, limited = 0, failed = 0;
async function get(url) {
  for (let a = 0; a < 8; a++) {
    const wait = pauseUntil - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
      const t = await r.text();
      calls++;
      if (r.status === 429 || t.includes("Zu viele")) {
        limited++;
        pauseUntil = Date.now() + (Math.min(30, parseInt(r.headers.get("retry-after") || "10", 10) || 10) + 1) * 1000;
        continue;
      }
      if (r.status >= 500) { await sleep(2000); continue; }
      await sleep(150);
      return { s: r.status, t };
    } catch (e) { await sleep(3000); }
  }
  failed++;
  return { s: 0, t: "" };
}

// Episode rows of one season page: episode number + German audio / German subtitle chips
function rows(html, slug, n) {
  const out = [];
  for (const tr of html.split(/<tr\b/i).slice(1)) {
    const row = tr.split(/<\/tr>/i)[0];
    const link = row.match(new RegExp(`/${slug}/staffel-${n}/episode-(\\d+)`));
    if (!link) continue;
    let dub = false, sub = false;
    const chips = row.split(/<span class="lang-chip\b/).slice(1);
    if (!chips.length) continue; // placeholder row for an episode that isn't up yet (no language at all)
    for (const chip of chips) {
      const kind = (chip.match(/^ lang-chip--(dub|sub)/) || [])[1];
      const flag = (chip.match(/#icon-flag-([a-z-]+)/) || [])[1];
      if (flag !== "german") continue;
      if (kind === "dub") dub = true; else if (kind === "sub") sub = true;
    }
    out.push({ ep: +link[1], dub, sub });
  }
  return out;
}

const rng = (s) => { const [a, b] = String(s).split("-"); return [+a, +(b || a)]; };
function parse(spec) {
  const [slug, ...rest] = spec.split("|");
  const o = Object.fromEntries(rest.map((p) => p.split(":")));
  if (o.movie) { const [a, b] = rng(o.movie); return { slug, seasons: [0], filter: (n, e) => e.ep >= a && e.ep <= b }; }
  if (o.seasons) { const [a, b] = rng(o.seasons); return { slug, seasons: Array.from({ length: b - a + 1 }, (_, i) => a + i), filter: () => true }; }
  const s = +(o.season || 1);
  if (o.eps) { const [a, b] = rng(o.eps); return { slug, seasons: [s], filter: (n, e) => e.ep >= a && e.ep <= b }; }
  return { slug, seasons: [s], filter: () => true };
}

// Which shows to re-check: entries whose German dub isn't complete. Ongoing dubs first.
const bySlug = new Map();
for (const [id, spec] of Object.entries(MAP)) {
  const cur = data.ids[id] || [0, 0, 0];
  if (cur[1] > 0 && cur[0] >= cur[1]) continue;
  const p = parse(spec);
  if (!bySlug.has(p.slug)) bySlug.set(p.slug, { slug: p.slug, ids: [], prio: 1 });
  const g = bySlug.get(p.slug);
  g.ids.push(id);
  if (cur[0] > 0) g.prio = 0;
}
const todo = [...bySlug.values()].sort((a, b) => a.prio - b.prio);
console.log(`re-checking ${todo.length} shows (${todo.filter((t) => !t.prio).length} with a dub in progress)`);

let done = 0, changed = 0, next = 0;
const changes = [];
async function one(t) {
  const need = new Set();
  const parsed = t.ids.map((id) => [id, parse(MAP[id])]);
  for (const [, p] of parsed) for (const s of p.seasons) need.add(s);
  const pages = {};
  for (const s of need) {
    const page = await get(`https://aniworld.to/anime/${t.slug}/staffel-${s}`);
    if (!page.t || page.s !== 200) return;
    pages[s] = rows(page.t, t.slug, s);
  }
  for (const [id, p] of parsed) {
    const eps = p.seasons.flatMap((s) => (pages[s] || []).filter((e) => p.filter(s, e)));
    if (!eps.length) continue;
    const now = [eps.filter((e) => e.dub).length, eps.length, eps.filter((e) => e.sub).length];
    const old = data.ids[id] || [0, 0, 0];
    if (now.join() !== old.join()) {
      if (now[0] < old[0]) continue; // never go backwards on a bad page
      data.ids[id] = now;
      changed++;
      if (now[0] > old[0]) changes.push(`${id} ${t.slug}: German dub ${old[0]} -> ${now[0]} of ${now[1]}`);
    }
  }
}
const worker = async () => {
  while (next < todo.length && Date.now() < DEADLINE) {
    await one(todo[next++]);
    done++;
  }
};
await Promise.all(Array.from({ length: +process.env.WORKERS || 3 }, worker));
data.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(OUT, JSON.stringify(data));
console.log(`checked ${done}/${todo.length} shows, ${changed} entries changed, calls ${calls}, rate-limited ${limited}, failed ${failed}`);
for (const c of changes) console.log("  " + c);
