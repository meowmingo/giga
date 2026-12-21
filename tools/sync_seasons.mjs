// Finds new seasons of shows we already know and adds them to the season mappings.
//
// The AniWorld extension's mapping.json (AniList id -> "slug|season:N|eps:A-B|movie:K|seasons:A-B",
// "" = not on AniWorld) is the main list; GIGA's tools/mapping.json is a merged copy GIGA uses
// for German dub data and season grouping. This script:
//   1. merges both lists,
//   2. asks AniList (50 shows per request) whether the latest known season of each show has a sequel
//      that isn't mapped yet,
//   3. checks only those shows on AniWorld: a new season tab (or more episodes in the last season,
//      for "Part 2" style sequels) whose episode count fits the sequel,
//   4. writes the confirmed additions to both files.
//
// Usage: node tools/sync_seasons.mjs <path to Aniworld/mapping.json>      (Node 18+, no packages)
// Contacts only graphql.anilist.co and aniworld.to.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GIGA_MAP = path.join(ROOT, "tools/mapping.json");
const AW_MAP = process.argv[2];
if (!AW_MAP || !fs.existsSync(AW_MAP)) { console.error("usage: node tools/sync_seasons.mjs <Aniworld/mapping.json>"); process.exit(1); }

const gigaMap = JSON.parse(fs.readFileSync(GIGA_MAP, "utf8"));
const awFile = JSON.parse(fs.readFileSync(AW_MAP, "utf8"));
const awMap = awFile.map || {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36" };

// 1. merged view: AniWorld's list wins; "" means "not on AniWorld"
const merged = Object.assign({}, gigaMap);
for (const [id, spec] of Object.entries(awMap)) { if (spec) merged[id] = spec; else delete merged[id]; }
const known = new Set(Object.keys(merged).concat(Object.keys(awMap)));

const parse = (spec) => {
  const [slug, ...rest] = spec.split("|");
  const o = Object.fromEntries(rest.map((p) => p.split(":")));
  return { slug, season: o.movie ? 0 : +(o.season || (o.seasons ? o.seasons.split("-")[1] : 1)), eps: o.eps ? o.eps.split("-").map(Number) : null, movie: !!o.movie, multi: !!o.seasons };
};

// latest known season of each show: the id that ends it
const heads = new Map(); // slug -> { id, season, end }
for (const [id, spec] of Object.entries(merged)) {
  const p = parse(spec);
  if (p.movie) continue;
  const end = p.eps ? p.eps[1] : 0;
  const h = heads.get(p.slug);
  if (!h || p.season > h.season || (p.season === h.season && end > h.end)) heads.set(p.slug, { id, season: p.season, end, spec });
}
console.log(`${Object.keys(merged).length} mapped entries, ${heads.size} shows`);

// 2. AniList: unmapped sequels of each head
async function gql(query, variables) {
  for (let a = 0; a < 5; a++) {
    const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
    if (r.status === 429) { await sleep(65000); continue; }
    const j = await r.json();
    if (j.errors) throw new Error(j.errors[0].message);
    return j.data;
  }
  throw new Error("AniList keeps rate limiting");
}
const Q = `query ($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids, type: ANIME) { id episodes title { romaji }
  relations { edges { relationType(version: 2) node { id type format episodes status title { romaji english }
  relations { edges { relationType(version: 2) node { id type format episodes status } } } } } } } } }`;
const SERIES = ["TV", "TV_SHORT", "ONA"];
const headList = [...heads.entries()];
const wanted = []; // { slug, head, seq }
for (let i = 0; i < headList.length; i += 50) {
  const chunk = headList.slice(i, i + 50);
  const data = await gql(Q, { ids: chunk.map(([, h]) => +h.id) });
  for (const m of data.Page.media) {
    const entry = chunk.find(([, h]) => +h.id === m.id);
    if (!entry) continue;
    for (const e of m.relations.edges) {
      const n = e.node;
      if (e.relationType !== "SEQUEL" || n.type !== "ANIME" || !SERIES.includes(n.format)) continue;
      if (known.has(String(n.id)) || !["FINISHED", "RELEASING"].includes(n.status)) continue;
      const next = (n.relations && n.relations.edges || []).find((x) => x.relationType === "SEQUEL" && x.node.type === "ANIME" && SERIES.includes(x.node.format));
      wanted.push({ slug: entry[0], head: entry[1], headTitle: m.title.romaji, seq: n, next: next ? next.node : null });
    }
  }
  await sleep(2200);
}
console.log(`${wanted.length} unmapped sequels to check on AniWorld`);

// 3. AniWorld: season tabs and episode counts
async function page(url) {
  for (let a = 0; a < 6; a++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
      const t = await r.text();
      if (r.status === 429 || t.includes("Zu viele")) { await sleep(12000); continue; }
      await sleep(400);
      return r.status === 200 ? t : "";
    } catch (e) { await sleep(3000); }
  }
  return "";
}
const seasonsOf = (html, slug) => [...new Set([...html.matchAll(new RegExp(`/anime/${slug}/staffel-(\\d+)`, "g"))].map((m) => +m[1]))].sort((a, b) => a - b);
const countOf = (html, slug, n) => new Set([...html.matchAll(new RegExp(`/${slug}/staffel-${n}/episode-(\\d+)`, "g"))].map((m) => +m[1])).size;
const partBase = (t) => String(t || "").toLowerCase().replace(/\s*[:\-–]?\s*(?:part|cour)s?\s*\d+(?:\s*(?:&|and|-|–|~|\+)\s*\d+)*\b|\s*\d+(?:st|nd|rd|th)\s*cour\b|\s*(?:shou|ten|ketsu)\s*$/gi, "").replace(/[^a-z0-9×]+/g, " ").trim();

const added = [];
const showCache = {};
for (const w of wanted) {
  const { slug, head, seq } = w;
  if (added.some((a) => a.id === String(seq.id))) continue;
  if (!showCache[slug]) showCache[slug] = await page(`https://aniworld.to/anime/${slug}`);
  const show = showCache[slug];
  if (!show) { console.log(`  no page for ${slug}`); continue; }
  const tabs = seasonsOf(show, slug).filter((n) => n > 0);
  const eps = seq.episodes || 0;
  const releasing = seq.status === "RELEASING";
  const fits = (count, want) => count > 0 && (want ? Math.abs(count - want) <= 1 || (releasing && count <= want) : releasing);

  // a new season tab right after the head's season
  const nextSeason = head.season + 1;
  if (tabs.includes(nextSeason)) {
    const sp = await page(`https://aniworld.to/anime/${slug}/staffel-${nextSeason}`);
    const count = countOf(sp, slug, nextSeason);
    if (fits(count, eps)) { added.push({ id: String(seq.id), spec: `${slug}|season:${nextSeason}`, why: `S${nextSeason} has ${count} eps, AniList ${eps || "?"}` }); continue; }
    // the season holds two AniList parts (Part 1 + Part 2)
    const n2 = w.next && w.next.episodes;
    if (eps && n2 && Math.abs(count - eps - n2) <= 1 && !known.has(String(w.next.id))) {
      added.push({ id: String(seq.id), spec: `${slug}|season:${nextSeason}|eps:1-${eps}`, why: `S${nextSeason} part 1 of ${count} eps` });
      added.push({ id: String(w.next.id), spec: `${slug}|season:${nextSeason}|eps:${eps + 1}-${eps + n2}`, why: `S${nextSeason} part 2` });
      continue;
    }
    console.log(`  skip ${seq.title.romaji}: S${nextSeason} has ${count} eps, AniList ${eps || "?"}`);
    continue;
  }
  console.log(`  ${seq.title.romaji} (${seq.status}, ${eps} eps): ${slug} tabs ${tabs.join(",")}, head S${head.season} ends ${head.end}`);
  // a "Part 2" continuing the head's season on the same tab
  if (head.season > 0 && tabs.includes(head.season) && partBase(seq.title.romaji) && partBase(seq.title.romaji) === partBase(w.headTitle)) {
    const sp = await page(`https://aniworld.to/anime/${slug}/staffel-${head.season}`);
    const count = countOf(sp, slug, head.season);
    const start = (head.end || count - eps) + 1;
    if (head.end && eps && count >= head.end + eps - 1) {
      added.push({ id: String(seq.id), spec: `${slug}|season:${head.season}|eps:${start}-${start + eps - 1}`, why: `part 2 on S${head.season} (${count} eps)` });
      continue;
    }
  }
}

// 4. write both files
for (const a of added) { awMap[a.id] = a.spec; merged[a.id] = a.spec; }
awFile.map = Object.fromEntries(Object.entries(awMap).sort((a, b) => +a[0] - +b[0]));
if (added.length) awFile.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(AW_MAP, JSON.stringify(awFile));
fs.writeFileSync(GIGA_MAP, JSON.stringify(Object.fromEntries(Object.entries(merged).sort((a, b) => +a[0] - +b[0]))));
console.log(`added ${added.length} season mapping(s)`);
for (const a of added) console.log(`  ${a.id} -> ${a.spec}   (${a.why})`);
