#!/usr/bin/env python3
"""Build data/german.json for GIGA from an AniWorld snapshot.

Inputs:  snapshot.json  (AniWorld crawl: show slug -> seasons -> episodes with audio/subs)
         mapping.json   (AniList id -> {"best": "slug|season:N|eps:a-b|movie:N|seasons:a-b"})
Output:  german.json    {"updated": "YYYY-MM-DD", "ids": {anilistId: [dubEps, totalEps, subEps]}}
"""
import json, sys, datetime

def rng(s):
    a, _, b = s.partition("-")
    return int(a), int(b or a)

def episodes(show, spec):
    seasons = show.get("seasons", {})
    opts = dict(p.split(":", 1) for p in spec[1:])
    if "movie" in opts:
        a, b = rng(opts["movie"])
        return [e for e in seasons.get("0", []) if a <= e["ep"] <= b]
    if "seasons" in opts:
        a, b = rng(opts["seasons"])
        return [e for n in range(a, b + 1) for e in seasons.get(str(n), [])]
    eps = seasons.get(opts.get("season", "1"), [])
    if "eps" in opts:
        a, b = rng(opts["eps"])
        eps = [e for e in eps if a <= e["ep"] <= b]
    return eps

def main(snapshot, mapping, out):
    S = json.load(open(snapshot)); R = json.load(open(mapping))
    ids = {}
    for al, v in R.items():
        best = v.get("best")
        if not best: continue
        spec = best.split("|")
        show = S.get(spec[0])
        if not show: continue
        eps = episodes(show, spec)
        if not eps: continue
        dub = sum(1 for e in eps if "de" in (e.get("audio") or []))
        sub = sum(1 for e in eps if "de" in (e.get("subs") or []))
        ids[str(al)] = [dub, len(eps), sub]
    json.dump({"updated": datetime.date.today().isoformat(), "ids": ids}, open(out, "w"), separators=(",", ":"))
    print(f"{len(ids)} entries, {sum(1 for x in ids.values() if x[0])} with German dub")

if __name__ == "__main__":
    main(*sys.argv[1:4])
