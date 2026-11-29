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
  Three boards in one app: **Jatirejo Harbor** (daily), **Emergency Board —
  Blackout** (shelter, water, fuel, missing neighbors), and **Mutual Aid —
  Gotong Royong** (shared tools, boats, work).
- **Offline-first** — works in airplane mode. The lantern in the header
  shows the connection state (green = online, dim = offline, flickering =
  syncing). Posts made offline are saved on the device and marked as queued;
  when the connection returns they sync and the queued badge clears.
- **Sync Packets — the board travels without a network.** Export the board
  as a `.ghost` file (plain JSON), carry it to another phone on a memory
  card, and import it there. Notices are matched by content hash, so
  nothing is ever duplicated; when the same notice arrives edited, the
  newer copy wins. One notice can also be shared as a QR code (from-scratch
  encoder, no library) — or honestly refused, when it is too long for a
  QR code to hold.
- **Fair-price check** — every catch listing is checked against a reference
  table of harbor prices (Rp/kg, Pasuruan, November 2026, in
  `price-check.js`). A price more than 20% below the fair low shows a
  **"Below fair price — check with the buyer"** warning. The table is a
  starting guide, not a live market feed, and the app says so on screen.
- **Kiro Crew on Duty** — four ghost agents check every notice, on-device:
  **Harbor Master** (moderation: links, "transfer first", prize bait),
  **Translator** (detects EN/ID, marks whether both versions exist),
  **Price Watcher** (the fair-price check), and **Packet Courier** (carries
  Sync Packets between phones without losing or duplicating a notice).
  Each listing shows its badges, and the Crew panel shows live counts.
- **Two display themes** — **CRT** (default: scanlines, lantern glow) and
  **High-Contrast Modern** (light, strong contrast, no decorative effects),
  switchable in the header, from the command bar, or with the `T` key.
- **Persistent BBS command bar** — always at the bottom: `[B]oard [P]ost
  [S]ync [T]heme [?] Help`, with matching keyboard shortcuts.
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

## Demo the Sync Packet flow (60 seconds)

1. Click **Export board (.ghost)** — a file downloads.
2. Open the board in a second browser (or a second phone) and click
   **Import packet…**, then pick the file. The result reads
   "0 new · 0 updated · 12 already had" — the hash dedupe at work.
3. Post a new notice on the first phone, export again, import on the
   second: "1 new · 0 updated · 12 already had".
4. Pick a short notice in **Share one notice as a QR code** and click
   **Show QR** — any phone camera can read it. Pick a long seed
   notice and the app honestly says it is too long for a QR code.

## Tests

```sh
node tests/price-check.test.js   # 11 tests, incl. property-style checks
node tests/app-logic.test.js     # 22 tests: seed, boards, filters, queue, crew, i18n
node tests/wiring.test.js        # 6 tests: HTML/JS wiring
node tests/sync-packet.test.js   # 14 tests: hash, merge rules, idempotence, commutativity
node tests/qr.test.js            # 12 tests: standard tables, matrix, independent RS syndromes
```

No test framework — plain `node:assert`, runnable with stock Node 18+.
66 tests total.

## Repo structure

```text
index.html               App shell (board, post form, sync panel, crew panel, price table, command bar)
styles.css               Haunted-harbor theme + CRT / High-Contrast Modern themes
app.js                   Board logic + DOM glue (UMD: also required by tests)
price-check.js           Fair-price table + check (shared by app and tests)
sync-packet.js           Sync Packet format, content hash, merge rules (shared by app and tests)
qr.js                    QR encoder, byte mode, EC level L, v1–10 (shared by app and tests)
manifest.webmanifest     PWA manifest
sw.js                    Optional app-shell cache (HTTP(S) only)
icon.svg                 Lantern icon
screenshots/              4 screenshots: hero CRT, sync flow, accessible mode, Kiro IDE
tests/                   Node tests (no framework)
.kiro/                   Specs, steering, hooks, agents, MCP, Kiro usage notes
KIRO_USAGE.md            How Kiro was used (root-level summary for judges)
SUBMISSION.md            Draft Devpost submission (description, video script, …)
LICENSE                  MIT
```

## Judge Verification Map

| Criterion (Kiroween, 20% each) | Where to see it | Video timestamp |
|---|---|---|
| Potential Impact | Emergency Board (blackout) + Sync Packets: the board works when the power dies | 0:00–0:25, 1:05–1:45 |
| Technological Implementation (Kiro) | `.kiro/specs/sync-packet/`, `KIRO_USAGE.md`, 4 crew agents | 1:45–2:10 |
| Design | CRT + High-Contrast Modern themes, command bar, lantern status | 0:00–0:25, 2:10–2:25 |
| Innovation / Idea | Sync Packets: the board carried on foot, deduped by content hash | 1:05–1:45 |
| Presentation | This README, the demo video (< 3 min), 4 screenshots | 2:25–2:45 |

## How Kiro was used

Full write-up in `KIRO_USAGE.md` (root) and `.kiro/kiro-usage.md`. In short:
spec-driven development — v1 in `.kiro/specs/ghostboard/`, v2 (Sync Packets)
in `.kiro/specs/sync-packet/` — steering docs for product/tech/structure,
four custom Crew agents (`.kiro/agents/`), a save hook that runs syntax
checks and the full test suite (66 tests), filesystem MCP, and
property-based testing for the fair-price rule, the sync merge, and the
QR encoder. The `.kiro/` directory is part of the repo by design — see
`.gitignore`, which deliberately does not ignore it.

## License

MIT — see [LICENSE](LICENSE).
