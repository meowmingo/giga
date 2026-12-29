// Builds data/german-dubs.json: the German dub status of current, upcoming and recent anime, read from
// the German release block on aniSearch.de show pages ("Synchronisiert", status, start/end date, publisher).
//
// Which shows: AniList's previous, current and next two seasons, everything still airing, and every show
// GIGA knows has a German dub in progress on AniWorld. AniList ids are matched to aniSearch pages with
// Fribb's anime-lists. Pages are read slowly (one every ~1.3 s).
//
// Usage: node tools/german_dubs_anisearch.mjs        (env: SECS = time limit, default 1500)
// Contacts graphql.anilist.co, raw.githubusercontent.com and www.anisearch.de only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data/german-dubs.json");
const DEADLINE = Date.now() + (+process.env.SECS || 1500) * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36";
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { shows: {} };

// ---- 1. candidate AniList ids
async function gql(query, variables) {
  for (let a = 0; a < 6; a++) {
    const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query, variables }) });
    if (r.status === 429) { await sleep(65000); continue; }
    const j = await r.json();
    if (j.errors) throw new Error(j.errors[0].message);
    return j.data;
  }
  throw new Error("AniList keeps rate limiting");
}
const SEASONS = ["WINTER", "SPRING", "SUMMER", "FALL"];
function seasonAt(date) { const m = date.getUTCMonth(); return { season: SEASONS[Math.floor(m / 3)], year: date.getUTCFullYear() }; }
function shift(s, n) { let i = SEASONS.indexOf(s.season) + n, y = s.year; while (i < 0) { i += 4; y--; } while (i > 3) { i -= 4; y++; } return { season: SEASONS[i], year: y }; }
const cur = seasonAt(new Date());
const wanted = [shift(cur, -2), shift(cur, -1), cur, shift(cur, 1)];
const Q = `query ($p: Int, $s: MediaSeason, $y: Int, $st: MediaStatus) { Page(page: $p, perPage: 50) { pageInfo { hasNextPage }
  media(type: ANIME, season: $s, seasonYear: $y, status: $st, isAdult: false, sort: POPULARITY_DESC) { id format title { romaji } } } }`;
const ids = new Set();
async function collect(vars) {
  for (let p = 1; p <= 8; p++) {
    const d = await gql(Q, { ...vars, p });
    for (const m of d.Page.media) if (["TV", "TV_SHORT", "ONA", "MOVIE", "OVA", "SPECIAL"].includes(m.format)) ids.add(m.id);
    if (!d.Page.pageInfo.hasNextPage) break;
    await sleep(800);
  }
}
for (const s of wanted) await collect({ s: s.season, y: s.year });
await collect({ st: "RELEASING" });
// German dubs in progress on AniWorld (GIGA's own data)
try {
  const ger = JSON.parse(fs.readFileSync(path.join(ROOT, "data/german.json"), "utf8")).ids || {};
  for (const [id, v] of Object.entries(ger)) if (v[0] > 0 && v[0] < v[1]) ids.add(+id);
} catch (e) { }
for (const id of Object.keys(old.shows || {})) ids.add(+id); // keep following what we followed before
console.log(`candidates: ${ids.size} shows (${wanted.map((s) => s.season + " " + s.year).join(", ")}, airing, AniWorld dubs in progress)`);

// ---- 2. AniList -> aniSearch
const fr = await fetch("https://raw.githubusercontent.com/Fribb/anime-lists/master/anime-list-full.json");
const list = await fr.json();
const toAs = new Map();
for (const x of list) if (x.anilist_id && x.anisearch_id) toAs.set(+x.anilist_id, +x.anisearch_id);
const todo = [...ids].filter((id) => toAs.has(id));
console.log(`${todo.length} of them have an aniSearch page`);

// ---- 3. read the German release block
const STATUS = { "angekündigt": "announced", "laufend": "running", "pausiert": "paused", "abgeschlossen": "done", "abgebrochen": "cancelled" };
const toIso = (d) => { const m = String(d || "").match(/(\d{2})\.(\d{2})\.(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
function decode(s) {
  return String(s || "").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
const clean = (h) => decode(String(h || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
// Release blocks are <li> items whose title carries lang="de" (German release). Inside: status (with a
// "Synchronisiert" link when the release is dubbed), "Veröffentlicht" dates and the publishers.
function parse(htmlText) {
  const blocks = [];
  for (const li of htmlText.split(/<li\b/).slice(1)) {
    const item = li.split(/<\/li>/)[0];
    if (!/<div class="title" lang="de"/.test(item)) continue;
    const statusHtml = (item.match(/<div class="status">([\s\S]*?)<\/div>/) || [])[1] || "";
    if (!statusHtml) continue;
    const dub = /class="dubbed\b/.test(statusHtml) && /Synchronisiert/.test(statusHtml);
    const status = clean(statusHtml.replace(/<a[\s\S]*?<\/a>/g, "")).replace(/^Status:\s*/, "");
    const dates = clean(((item.match(/<div class="released">([\s\S]*?)<\/div>/) || [])[1] || "")).replace(/^Veröffentlicht:\s*/, "");
    const pubs = [...(((item.match(/<div class="company">([\s\S]*?)<\/div>/) || [])[1] || "").matchAll(/<a[^>]*>([^<]+)<\/a>/g))].map((m) => decode(m[1]).trim());
    const [from, to] = dates.split(/\s*[\u2010\u2011\u2012\u2013\u2014-]\s*/);
    blocks.push({ dub, st: STATUS[status.trim().toLowerCase()] || "unknown", from: toIso(from), to: toIso(to), pub: pubs.join(", ") });
  }
  return blocks;
}
const RANK = { running: 0, paused: 1, announced: 2, done: 3, cancelled: 4, unknown: 5 };
let calls = 0, failed = 0, limited = 0;
async function page(asId) {
  for (let a = 0; a < 5; a++) {
    try {
      const r = await fetch(`https://www.anisearch.de/anime/${asId}`, { headers: { "User-Agent": UA, "Accept-Language": "de-DE,de;q=0.9" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
      calls++;
      if (r.status === 429 || r.status === 503) { limited++; await sleep(20000); continue; }
      if (r.status !== 200) return null;
      return await r.text();
    } catch (e) { await sleep(4000); }
  }
  failed++;
  return null;
}

const shows = {};
const readIds = new Set();
let done = 0;
for (const id of todo) {
  if (Date.now() > DEADLINE) break;
  const html = await page(toAs.get(id));
  done++;
  await sleep(1300);
  if (!html) continue;
  readIds.add(id);
  const dubbed = parse(html).filter((b) => b.dub).sort((a, b) => RANK[a.st] - RANK[b.st] || String(b.from || "").localeCompare(String(a.from || "")));
  if (!dubbed.length) continue;
  const b = dubbed[0];
  shows[id] = { st: b.st, from: b.from, to: b.to, pub: b.pub, as: toAs.get(id) };
  if (done % 50 === 0) console.log(`  ${done}/${todo.length} read, ${Object.keys(shows).length} with a German dub`);
}
// shows not reached this time keep their last known entry
for (const [id, v] of Object.entries(old.shows || {})) if (!readIds.has(+id) && !(id in shows)) shows[id] = v;

const count = (st) => Object.values(shows).filter((v) => v.st === st).length;
fs.writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString().slice(0, 10), source: "aniSearch.de", shows }));
console.log(`read ${done}/${todo.length} pages (calls ${calls}, rate-limited ${limited}, failed ${failed})`);
console.log(`German dubs: ${Object.keys(shows).length} · running ${count("running")} · announced ${count("announced")} · paused ${count("paused")} · done ${count("done")} · cancelled ${count("cancelled")}`);
