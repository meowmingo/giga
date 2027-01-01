# GIGA

Seanime plugin with quality-of-life upgrades for the whole interface. Everything can be switched on and off from the **G** icon in Seanime's top bar.

- **German dub badges**: a German flag + microphone icon in the year row under anime cards that have a German dub (next to the other dub/sub icons), and a panel under the anime details (the same spot Seanime gives plugins, like the English "Dub complete" panel): "German Dub · complete · 24/24" (or partial / available / subtitles only) with a black-red-gold progress bar and **Hide** / **Show** per anime (also in the anime page's ⋮ menu). Data from AniWorld and aniSearch.
- **Dub badges on covers** (replaces the MyDubList plugin): a round microphone badge on the cover of anime that have a dub in the language you pick (27 languages), with the same confidence, position and color options. For German the badge shows the German flag and also uses AniWorld/aniSearch data. Set it up in the G menu and press **Save & reload dub badges**.
- **Torrent filter chips**: one-click chips above torrent results (Blu-ray, Remux, WEB, English Dub, German, Cached, 1080p, 4K) that filter the list instantly, with counts. Chips of the same kind are alternatives (Blu-ray or WEB), different kinds must all match.
- **Surprise me**: opens a random anime from your Planning list (or from any list).
- **Smoother browsing**: cards lift slightly on hover, slimmer scrollbars.

New in 1.6 (each has its own switch in the G menu):

- **✨ Pick for me**: a button in the torrent chip bar that highlights the best result for you and moves it to the top: cached first, then Remux/Blu-ray, then your audio (German, English dub or no preference), then SeaDex best, then 1080p.
- **Remembered chips**: the chips you use are remembered per anime. **Set as default** in the chip bar saves the current chips for every anime you haven't set chips for.
- **🇩🇪 Ready in German**: a list in the G menu of your Planning and Paused shows whose German dub is complete.
- **Watch order panel**: on each anime page, the previous and next seasons, movies, OVAs and side stories, with your list status, a German flag when dubbed and **+ Planning** to add one in one click.
- **Hide Completed & Dropped** in Discover, so only new things show up (searching by name always shows everything).
- **Airing countdown** on cards of shows you're watching or planning: "Ep 7 · 2d 4h".
- **➡️ Sequel alerts** (1.7): when a show on your list moves to Completed and it has a sequel that isn't on your lists, GIGA tells you (toast + system notification, with a 🇩🇪 note when the sequel has a German dub) and keeps it under **Sequels** in the G menu with **+ Planning**, **Open** and **Dismiss**.
- **✅ Watching checklist** (1.10): in the G menu (✅ Checklist) and as a panel on My Lists. Sorts what you're watching, rewatching or paused by the season you're on: **Almost done** (last or only season, ≤3 episodes left or 75%+ watched: finish it and the show is done), **Season almost done** (same, but more seasons come after), **Halfway** and **Just started** (60%+ of the season or 4 or fewer left counts as nearly done; 3 or fewer episodes in, or under 20%, is just started), plus **Long runners** (100+ episodes out or 5+ seasons: Black Clover, My Hero Academia, Gintama…) and **Airing / New** for everything still airing (how many episodes to catch up, next episode countdown). Every group is sorted shortest to finish first, with **One season** / **Several seasons** filters and **German dub** / **English dub** filters. A **Hide Boys' Love** switch leaves out shows with AniList's "Boys' Love" tag (rank 50+). Seasons are counted the way they were released: entries AniList splits up (Durarara!!×2 Shou / Ten / Ketsu, "Part 2", "2nd Cour") count as one season, using AniWorld's season layout. Each show says how many seasons it has ("4 seasons · on S2" or "One season") and shows its German and English dub. Long shows count over the whole show ("S2/4 · Ep 8/12 · 30 left · 55% of show"), so the end of season 1 of 4 isn't "almost done"; for long shows "almost done" means about a season or less left.
- **🔔 German dub alerts**: when the German dub of a show on your Watching, Planning, Paused or Rewatching list gets new episodes, GIGA tells you (system notification + toast) and lists it under **New** in the G menu. GIGA downloads fresh German data from `data/german.json` in this repo once a day; that file is refreshed from AniWorld by `tools/refresh_german.mjs`.
- **Dub schedule** (1.20): English dub episodes of the shows on your list, built into Seanime.
  - Schedule page: dub episodes next to the regular ones, with All / Prefer dubs / Dubs only / Subs only, a search box, "dubs this week", the next dub and a refresh button. Dub label: 🎙️Dub, 🎙️ or [DUB]. Shows with a German dub on AniWorld get a 🇩🇪 mark.
  - Home page: in the dub modes, "upcoming episodes" shows the next dub episode and its time.
  - Continue Watching (optional): waits for the dub of shows that are being dubbed right now.
  - Anime pages: the English dub tag shows the next dub episode (with Delayed / Finale), or how far the dub is. Hide a show's dubs from the schedule there or from the page menu.
  - "Missing from your library" can move below the calendar.
  - Alerts when a new English dub episode of a show you're watching comes out.
  - Everything is in the G menu under 🎙️ Dub schedule.
- **German dub status & schedule** (1.21, from aniSearch.de, refreshed twice a week):
  - Anime pages: the German dub tag says whether the German dub is announced (with start date), running (with the next episode, estimated), paused, finished or cancelled, and where it streams.
  - Schedule: German dub episodes of running dubs as 🇩🇪 Dub (est.), and announced German premieres. aniSearch has no episode times, so these are estimates: the next episode after what AniWorld has, weekly on the German start's weekday, never ahead of the Japanese broadcast.
  - Alerts when a show on your list gets a German dub announced, started, paused, resumed or cancelled.
  - Each part has its own switch in the G menu (🎙️ Dub schedule → 🇩🇪 German dubs).
- **1.22 — sturdier and easier to reach**:
  - German dub status straight from aniSearch's official API, once a day (dubbed, planned, paused, cancelled for about 3,000 shows). The twice-weekly data job also uses the API for start dates and publishers.
  - One queue for all of GIGA's AniList requests: at most 20 a minute (AniList allows 30 in total right now), things you click go first, and it waits as long as AniList asks when it's busy.
  - Refreshes run on Seanime's scheduler instead of only while the G menu is open.
  - Right-click any anime card: dub info, hide or show its English dub on the schedule, add to Planning.
  - Gives way automatically: uses Seanime's own missed-sequels list instead of its own lookups, hides the watch order panel when another watch order plugin is on the page, and drops its English cover badge where another plugin already shows one. German always stays.
  - Health screen (G menu → 🩺 Health): when each data source last loaded, errors, the AniList queue, and a "Copy report" button.
  - Seanime version check: "wait for the dub" in Continue Watching switches itself off on Seanime older than 3.10.6.
  - Badge on the G icon for new German dub episodes and sequels, and a confidence setting for the English dub list.
- **1.23 — dubs where you pick episodes**:
  - "Dub" tab on anime pages: every episode shows whether it's out in German (AniWorld), when the German one is expected (estimate), and when the English one airs or whether it's out. Clicking an episode opens online streaming.
  - Missing episodes (library) only count episodes your dub already has, for shows whose German or English dub is still running; the rest go to "silenced" instead of nagging you. The Health screen shows how many.
  - When the German or English dub of a Paused or Planning show completes: an alert, and the show lands in 🍿 Ready to binge (G menu) with a "Move to Watching" button.
  - 📅 Copy dub calendar: the next 45 days of English and (estimated) German dub episodes of your list as a calendar file (.ics) to paste and save.
  - Dub rows on the Discover page: airing and this season's shows with a German or English dub.
- **1.24 — what to watch tonight**:
  - 🌙 Tonight, a page in Seanime's sidebar: every show on your Watching, Paused and Planning lists whose next episode is out in German or English right now, best-to-finish first, with ▶ Stream and Open. Filters for German, English, Watching and Planning.
  - Dub catch-up plans on the same page: for running dubs, how many episodes are out for you now and roughly when the dub finishes.
  - Your dub stats: German, English and other episodes and hours this month and this year, counted from your AniList progress.
  - Auto-picked torrents prefer dub audio (optional, off by default): when Seanime auto-selects a torrent for debrid or torrent streaming, German (or English-dub / dual-audio) releases go first for shows with that dub. Nothing is removed, only reordered.
  - AnimeSchedule (optional): paste your own app token in the G menu for exact English dub times and "delayed until" dates. The token stays in your Seanime.
  - One "dub engine" behind all of this that combines AniWorld, aniSearch, the dub schedule, AnimeSchedule and MyDubList per show; the Health screen counts shows where aniSearch and AniWorld disagree.

Permissions: **storage** (remembers your settings), **anilist** (reads your lists, adds to Planning from the watch order panel), **notification** (German dub alerts) and network access to **raw.githubusercontent.com** (MyDubList lists and GIGA's German data).

Dub data: [MyDubList](https://github.com/Joelis57/MyDubList) by Joelis57, licensed CC BY 4.0.

The German data comes from snapshots of AniWorld and aniSearch (December 2026), built into the plugin and updated from `data/german.json`.

Install in Seanime with this manifest URL:

```
https://raw.githubusercontent.com/meowmingo/GIGA/main/giga.json
```

## Going back to an older version

Don't like a new feature? First try switching it off in the G menu. To go back completely, uninstall GIGA in Seanime and install one of these manifest URLs instead:

- 1.23.1 (before the Tonight page, catch-up plans, dub stats, dub-first torrents and AnimeSchedule): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.23.1.json`
- 1.22.1 (before the Dub tab, dub-aware missing episodes, Ready to binge, calendar and Discover rows): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.22.1.json`
- 1.21.0 (before the aniSearch API, AniList queue, right-click menus and health screen): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.21.0.json`
- 1.20.0 (before the aniSearch German dub status and German schedule): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.20.0.json`
- 1.19.0 (before the dub schedule): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.19.0.json`
- 1.18.1 (before the combined German + English dub panel): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.18.1.json`
- 1.18.0 (before the German dub completeness check): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.18.0.json`
- 1.16.2 (before the home page checklist chips): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.16.2.json`
- 1.15.0 (still with the Recently watched row): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.15.0.json`
- 1.12.0 (before AniWorld season grouping): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.12.0.json`
- 1.11.3 (before the BL filter and batched lookups): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.11.3.json`
- 1.10.2 (still with the Planning panel on My Lists): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.10.2.json`
- 1.9.0 (before the Watching checklist): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.9.0.json`
- 1.8.1 (before Recently watched): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.8.1.json`
- 1.7.2 (before Planning by date added): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.7.2.json`
- 1.6.1 (before Sequel alerts): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.6.1.json`
- 1.5.2 (before all 1.6 features): `https://raw.githubusercontent.com/meowmingo/GIGA/main/backup/giga-1.5.2.json`

A backup version stays where it is and won't update itself. You may have to set your GIGA options again after reinstalling. To come back to the newest version, reinstall with the normal manifest URL above.

## Data sources
German dubs: AniWorld, and aniSearch (data from the aniSearch Database API, https://www.anisearch.com; AniList matched via Fribb/anime-lists). English dubs: MyDubList (CC BY 4.0). English dub schedule: the AniSchedule project's public data (GPL-3.0); optionally AnimeSchedule.net with your own token (data by AnimeSchedule.net).
