# GhostBoard — The BBS Is Back

**For places the algorithm forgot.** GhostBoard revives the community bulletin
board (BBS) — the local, text-first, community-owned board of 1978–1995 — as
an offline-first board for fishing villages and rural communities with weak
connectivity. First harbor: Jatirejo, Pasuruan, East Java, Indonesia.

Built for **Kiroween 2026** (Devpost × Kiro), category **Resurrection**.
No login. No server. No API keys. No tracking.

## The problem

Small-scale fishers and villagers have nowhere reliable to announce today's
catch, a fair price, a job, a lost net, or a village meeting. Group chats
bury announcements within minutes, marketplaces need stable internet, and
prices are set one-sidedly by middlemen. A fisher who must sell before noon
— with the ice gone — takes whatever price is offered.

## What it does

- **Community board** — post and read notices in four categories: Catch for
  Sale, Jobs & Help, Lost & Found, Announcements. No account needed to read.
- **Offline-first** — works in airplane mode. The lantern in the header
  shows the connection state (green = online, dim = offline, flickering =
  syncing). Posts made offline are saved on the device and marked as queued;
  when the connection returns they sync and the queued badge clears.
- **Fair-price check** — every catch listing is checked against a reference
  table of harbor prices (Rp/kg, Pasuruan, November 2026, in
  `price-check.js`). A price more than 20% below the fair low shows a
  **"Below fair price — check with the buyer"** warning. The table is a
  starting guide, not a live market feed, and the app says so on screen.
- **Kiro Crew on Duty** — three ghost agents check every notice, on-device:
  **Harbor Master** (moderation: links, "transfer first", prize bait),
  **Translator** (detects EN/ID, marks whether both versions exist), and
  **Price Watcher** (the fair-price check). Each listing shows its three
  badges, and the Crew panel shows live counts.
- **Bilingual** — EN/ID toggle, English by default. All main labels switch.
- **Demo data** — the board opens with 12 realistic listings from
  "Jatirejo Harbor", including one deliberately below-fair-price catch so
  the warning is visible immediately. A "Reset demo data" button restores
  the seed.
- **Light by design** — plain HTML/CSS/JS, system fonts, no images except
  one small SVG icon. Built for cheap Android phones and slow connections.

## Run it

No build step. No `npm install`.

**Option 1 — open the file:**

```sh
open index.html        # macOS
xdg-open index.html    # Linux
```

**Option 2 — serve it (recommended; enables the service worker):**

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

The service worker (`sw.js`) only registers over HTTP(S). Over `file://`
the app still works fully; the offline cache is simply skipped.

## Demo the offline flow (60 seconds)

1. Open the board — 12 seed listings, lantern green.
2. Tick **"Demo: simulate offline"** (or switch on airplane mode). The
   lantern dims and the status reads "Offline".
3. Post a catch with a very low price (e.g. Tongkol, Rp10.000/kg). It
   appears with a "Waiting to sync" badge and the fair-price warning.
4. Untick the box (or switch airplane mode off). The lantern flickers
   while syncing, then turns green and the queued badge clears.

## Tests

```sh
node tests/price-check.test.js   # 11 tests, incl. property-style checks
node tests/app-logic.test.js     # 17 tests: seed, filters, queue, crew, i18n
node tests/wiring.test.js        # 5 tests: HTML/JS wiring
```

No test framework — plain `node:assert`, runnable with stock Node 18+.

## Repo structure

```text
index.html               App shell (board, post form, crew panel, price table)
styles.css               Haunted-harbor theme (lantern, fog, high contrast)
app.js                   Board logic + DOM glue (UMD: also required by tests)
price-check.js           Fair-price table + check (shared by app and tests)
manifest.webmanifest     PWA manifest
sw.js                    Optional app-shell cache (HTTP(S) only)
icon.svg                 Lantern icon
tests/                   Node tests (no framework)
.kiro/                   Specs, steering, hooks, agents, MCP, Kiro usage notes
SUBMISSION.md            Draft Devpost submission (description, video script, …)
LICENSE                  MIT
```

## How Kiro was used

Full write-up in `.kiro/kiro-usage.md`. In short: spec-driven development
(requirements → design → tasks in `.kiro/specs/ghostboard/`), steering docs
for product/tech/structure, three custom Crew agents
(`.kiro/agents/harbor-master.md`, `translator.md`, `price-watcher.md`), a
save hook that runs syntax checks and tests, filesystem MCP, and
property-based testing for the fair-price rule. The `.kiro/` directory is
part of the repo by design — see `.gitignore`, which deliberately does not
ignore it.

## License

MIT — see [LICENSE](LICENSE).
