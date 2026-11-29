# GhostBoard — Draft Devpost Submission (Kiroween 2026)

> DRAFT — copy its fields into the Devpost form; do not submit this file
> itself.
> - Repo: https://github.com/HasanAsgap/ghostboard
> - Live app: https://hasanasgap.github.io/ghostboard/
> - Demo video v1: https://youtu.be/r-FhGDmgzc0?si=ro5dy824B05Sj20W
> - Demo video v2 (2:51, re-recorded 29 Nov 2026): local file, NOT yet
>   uploaded — upload to YouTube as public, then paste the link here
>   and in the Devpost form (it replaces the v1 link).
> Contact for the submission: aldyfitry67@gmail.com

## Title
**GhostBoard — The BBS Is Back for Places the Algorithm Forgot**

## Tagline
The village bulletin board, back from the dead: an offline-first board
for fishing villages and rural communities.

## Category
**Resurrection** — bringing the BBS (Bulletin Board System, 1978–1995)
back to life with today's needs: offline-first, fair prices, bilingual.

## Bonus prizes targeted
- **Best Kiro Crew App** — the board's "Crew on Duty" (Harbor Master,
  Translator, Price Watcher) is a Kiro Crew app; agent definitions in
  `.kiro/agents/`, usage write-up in `.kiro/kiro-usage.md`.
- **Bonus Blog Prize** — outline below; publish on a third-party blog
  during the submission period and paste the URL in the form.
- **Social Blitz Prize** — draft post below (starts with
  `#KiroweenHackathon26`).
- **Best Demo** — no extra steps; the video script below is built for it.

## Description (paste into Devpost)
Small-scale fishers feed hundreds of millions of people, and their
work is perishable: the catch must sell before the ice melts. But there
is nowhere durable to announce "120 kg tongkol, pier 2, before noon".
Group chats bury it in minutes, marketplaces need stable internet, and
the price is set by whoever shows up first.

GhostBoard revives the dead technology that solved exactly this — the
community bulletin board (BBS): local, text-first, community-owned,
readable by everyone. Rebuilt for 2026, it is:

- **Offline-first.** It works in airplane mode. A lantern in the header
  shows the connection state; posts made offline are saved on the
  device and visibly sync when the connection returns.
- **Built for the blackout, not just the harbor.** Three boards in one
  app: the daily harbor board, an **Emergency Board** (shelter, water,
  fuel, missing neighbors — the board as resilient community
  infrastructure when the power dies), and a **Mutual Aid** board
  (gotong royong: shared tools, boats, work).
- **Sync Packets — the board travels without a network.** Export the
  board as a `.ghost` file, carry it to another phone on a memory
  card, and import it there. Notices are matched by content hash, so
  nothing is ever duplicated; when the same notice arrives edited,
  the newer copy wins. One notice can also be shared as a QR code
  (from-scratch encoder, no library) — or honestly refused, when it
  is too long for a QR code to hold.
- **Fair by design.** Every catch is checked against a harbor price
  guide. A price more than 20% below the fair low shows a warning —
  "Below fair price — check with the buyer" — because a fisher with
  melting ice cannot negotiate.
- **Checked by a crew, not an algorithm.** Four ghost agents check
  every notice on-device: Harbor Master (moderation), Translator
  (EN/ID), Price Watcher (fair price), and Packet Courier (carries
  Sync Packets between phones). Each listing shows its badges.
- **Bilingual, themed, and keyboard-first.** EN/ID toggle; CRT and
  High-Contrast Modern themes; a persistent BBS command bar
  (`[B]oard [P]ost [S]ync [T]heme [?] Help`) with shortcuts. No
  login, no server, no tracking, plain HTML/CSS/JS that runs on the
  cheapest Android phone.

It opens with 12 realistic listings from Jatirejo Harbor, Pasuruan,
Indonesia — including one catch priced far too low, so the warning is
visible in the first ten seconds.

## How Kiro was used (paste into Devpost)
See `KIRO_USAGE.md` (root) and `.kiro/kiro-usage.md` for the full
write-up. Summary: spec-driven development in Kiro IDE — v1 in
`.kiro/specs/ghostboard/`, v2 (Sync Packets) in
`.kiro/specs/sync-packet/` — steering docs for product/tech/structure,
four custom Crew agents (`.kiro/agents/`), an on-save hook that runs
syntax checks and the full test suite (66 tests), filesystem MCP, and
property-based testing for the fair-price rule, the sync merge
(idempotence, commutativity), and the QR encoder (standard tables,
independent Reed–Solomon syndromes). Kiro CLI/Web were not used for
this build. Kiro never touched accounts or the submission itself.

## Testing instructions for judges (paste into the private field)
- **Live app URL:** https://hasanasgap.github.io/ghostboard/
- **Repo:** https://github.com/HasanAsgap/ghostboard (MIT license, `.kiro/` at root)
- No login is needed. Open the URL and the board loads with 12
  listings from Jatirejo Harbor.
- Try this 60-second path:
  1. Note the green lantern ("Online"). Click a category chip
     (e.g. "Catch for Sale" → 6 listings) and search "cumi" (→ 1).
  2. Tick "Demo: simulate offline". The lantern dims.
  3. Post a catch: title "Test", species Tongkol, price 10000, your
     name. It appears with a "Waiting to sync" badge AND a
     below-fair-price warning.
  4. Untick the box. The lantern flickers, then turns green; the
     queued badge clears.
  5. Switch EN → ID: labels and listing titles change language.
  6. "Reset demo data" restores the 12 seed listings.
- Try the Sync Packet path (60 seconds):
  1. Click "Export board (.ghost)" — a file downloads.
  2. Open the board in a second browser and click "Import packet…",
     then pick the file. The result reads "0 new · 0 updated ·
     12 already had" — the content-hash dedupe.
  3. Post a new notice on the first phone, export again, import on
     the second: "1 new · 0 updated · 12 already had".
  4. Switch boards (top of the board): Emergency Board shows the
     blackout notices; Mutual Aid shows gotong royong.
  5. Toggle CRT → Modern in the header (or press `T`): the whole
     palette switches to high-contrast light.
- Or run it locally: `python3 -m http.server 8000`, open
  http://localhost:8000. Or just open `index.html` — everything
  works except the optional service-worker cache.
- Tests: `node tests/price-check.test.js`,
  `node tests/app-logic.test.js`, `node tests/wiring.test.js`,
  `node tests/sync-packet.test.js`, `node tests/qr.test.js`
  (66 tests, no framework, no network).

## Demo video script v2 (< 3 minutes, total ≈ 171 seconds / 2:51)
Upload to YouTube, public. Screen recording + voiceover, no music.
The v2 video replaces the v1 video (same YouTube slot if the entrant
re-uploads; the old link stays valid until then).
Local file (not yet uploaded): `ghostboard-demo-v2.mp4` — see the
entrant's handoff for the path.

| Time | Shot | Narration |
|---|---|---|
| 0:00–0:03 | Title card: "When the power dies, the board keeps working." | "When the power dies, the board keeps working." |
| 0:03–0:35 | Emergency Board open, 12 blackout notices, lantern green | "The power is out. The village has no signal — and still needs to know where the shelter is, who needs fuel, and who is missing. This is GhostBoard: three boards in one app. The Emergency Board — shelter, water, fuel, a missing neighbor. The daily harbor board, and a mutual-aid board for shared tools and shared work. Every notice is checked on the device by the crew: moderation, language, and a fair-price warning when a catch sells too cheap. No login, no server, no tracking." |
| 0:35–1:03 | DevTools: Offline + hard reload — board still loads | "Now I cut the network in DevTools and hard-reload. The board still opens — the service worker cached the whole app shell. Twelve notices, the post form, the fair-price table — everything is on the device. The lantern stays honest the whole time: green when online, dim when offline, flickering while it syncs. A fisher can read it at five in the morning on a boat, without reading anything at all. Offline is a feature here, not an error." |
| 1:03–1:18 | Tick "simulate offline", lantern dims, post an emergency notice | "Offline, the lantern dims — and posting still works. This emergency notice is saved on the phone, waiting to sync, with its queued badge. When the connection returns, the queue clears and the lantern turns green. Nothing was lost." |
| 1:18–1:39 | Export board (.ghost), file downloads | "The board travels without a network. One click exports it as a dot-ghost file — plain JSON with a content hash on every notice — carried on foot, on a memory card, to the next phone. The packet is plain JSON: any phone can read it, no app store, no account. The file name carries the board and the time, so a packet never gets confused with another." |
| 1:39–1:54 | Second window: import the packet — "1 new · 0 updated · 12 already had" | "On a second phone, I import it. One new notice, twelve already had — matched by content hash, so nothing is ever duplicated. When the same notice arrives edited, the newer copy wins. The merge report says so in plain words." |
| 1:54–2:23 | Kiro IDE: `.kiro/specs/sync-packet/`, Packet Courier agent | "It was built spec-first in Kiro: requirements, design, tasks — and a fourth crew agent, the Packet Courier, whose only job is carrying packets between phones. Sixty-five tests, no framework, no network — and the hook runs them on every save. The QR encoder was even written from scratch, and its own tests caught a real bug before the demo was recorded. The spec, the tests, and the hook that runs them are all in the repo, in the dot-kiro folder." |
| 2:23–2:44 | Toggle CRT → Modern; command bar at the bottom | "Two themes — CRT and High-Contrast Modern — and a command bar that never leaves the screen. The Modern theme is high-contrast light, built for bright sun on the pier and for readers who need stronger contrast. B for board, P for post, S for sync, T for theme, question mark for help. Every control works from the keyboard." |
| 2:44–2:51 | End card: repo URL, "No login · No server · No tracking" | "GhostBoard. When the power dies, the board keeps working — for places the algorithm forgot." |

Total: ≈ 171 seconds (2:51) including transitions. Under the 180-second limit.

## Blog outline (Bonus Blog Prize)
Title: **"I rebuilt the BBS with a crew of ghosts — Kiroween 2026"**
1. The dead tech: what a BBS was, and why a fishing village still needs one.
2. Why spec-first beat vibe coding for this build (requirements with
   numbers: 12 listings, 20%, 14.400 vs 14.399).
3. The crew: three agents, one job each — and why their verdicts are
   badges, not deletions.
4. The offline lantern: designing a status indicator fishermen can read
   at 5 a.m.
5. What the on-save hook caught (a wrong test, not wrong code).
6. What Kiro did not do (accounts, credits, submission — the human's job).
Mention in the post that it is written as part of the Kiroween 2026
hackathon. Publish on a third-party blog (Dev.to, Hashnode, Medium…)
during the submission period; paste the URL in the Devpost form.

## Social post draft (Social Blitz Prize)
Must start with the hashtag and be posted during the submission period.

```
#KiroweenHackathon26 My favorite thing about Kiro is that it made me
write the spec before the code. For GhostBoard — a BBS revived for
fishing villages — the spec forced real numbers: 12 seed listings, a
20% fair-price band, a boundary test at Rp14.400 vs Rp14.399. Vibe
coding would have given me a prettier demo; Kiro's spec-driven flow
gave me an offline queue and a price rule I can actually prove with
tests. That changed how I approach a build: the spec is the product
now, the code is just the second draft.
```

## Still to do (entrant, not the builder)
- [ ] Push this repo to a PUBLIC GitHub repo (MIT license visible,
      `.kiro/` at root, not in `.gitignore`) — entrant's account.
- [ ] Deploy the live URL (GitHub Pages: Settings → Pages → deploy
      from the main branch) and paste it above.
- [ ] Upload the v2 demo video (2:51, local file — see the video script
      above) to YouTube as public, paste the link in the Devpost form.
      It replaces the v1 link.
- [ ] Publish the blog post + the social post (drafts in
      BLOG-POST-DRAFT.md, updated for v2) during the submission
      period; paste both URLs in the form.
- [ ] Kiro credits: request 4,000 credits before **2 Dec 2026 03:00 WIB**
      (account / credit claim is the entrant's side — see the account
      note in the project research file).
- [ ] Submit on Devpost before **5 Dec 2026 05:00 WIB** (4 Dec 14:00 PT).
      Save a draft early; no edits after the deadline.
