# GIGA

Seanime plugin with quality-of-life upgrades for the whole interface. Everything can be switched on and off from the **G** icon in Seanime's top bar.

- **German dub badges**: a German flag + microphone icon in the year row under anime cards that have a German dub (next to the other dub/sub icons), and a pill under the cover on the anime page: "German Dub · complete · 24/24" (or partial / available / subs only) with a black-red-gold progress bar and a **Hide** button (per anime). To show it again, use **Show German dub info** in the anime page's ⋮ menu, or **Show hidden German dub pills again** in the G menu. Data from AniWorld and aniSearch; hover to see the source.
- **Dub badges on covers** (replaces the MyDubList plugin): a round microphone badge on the cover of anime that have a dub in the language you pick (27 languages), with the same confidence, position and color options. For German the badge shows the German flag and also uses AniWorld/aniSearch data. Set it up in the G menu and press **Save & reload dub badges**.
- **Torrent filter chips**: one-click chips above torrent results (Blu-ray, Remux, WEB, English Dub, German, Cached, 1080p, 4K) that filter the list instantly, with counts. Chips of the same kind are alternatives (Blu-ray or WEB), different kinds must all match.
- **Surprise me**: opens a random anime from your Planning list (or from any list).
- **Smoother browsing**: cards lift slightly on hover, slimmer scrollbars.

Permissions: **storage** (remembers your settings), **anilist** (reads your lists for Surprise me) and network access to **raw.githubusercontent.com** (downloads the MyDubList lists).

Dub data: [MyDubList](https://github.com/Joelis57/MyDubList) by Joelis57, licensed CC BY 4.0.

The German data comes from snapshots of AniWorld and aniSearch (December 2026) and is built into the plugin.

Install in Seanime with this manifest URL:

```
https://raw.githubusercontent.com/meowmingo/GIGA/main/giga.json
```
