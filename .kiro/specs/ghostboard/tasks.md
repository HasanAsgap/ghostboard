# GhostBoard — Tasks

Spec-driven build log. All items done; checkboxes record the order the
work happened and the verification for each.

- [x] 1. Fair-price module (`price-check.js`)
  - Reference table (8 species, Rp/kg, Pasuruan Nov 2026), `checkFairPrice`
    with the 20% rule, `formatRupiah`. UMD for browser + Node.
  - Verified: `tests/price-check.test.js` (11 tests, incl. property checks).
- [x] 2. App core (`app.js`)
  - Seed data (12 Jatirejo listings), categories, i18n EN/ID, crew checks
    (moderation / language / price), filters + search, post form with
    validation, offline queue + sync, localStorage persistence.
  - Verified: `tests/app-logic.test.js` (17 tests).
- [x] 3. App shell (`index.html`) + theme (`styles.css`)
  - Header with lantern, board, aside (form, crew, price table, how-to),
    responsive single-column on mobile, high contrast, 48px targets.
  - Verified: `tests/wiring.test.js` (5 tests) + DOM smoke run.
- [x] 4. PWA shell (`manifest.webmanifest`, `sw.js`, `icon.svg`)
  - Manifest + lantern SVG; service worker caches the shell over
    HTTP(S) only and never blocks the app.
  - Verified: wiring test (files exist, manifest linked); `node --check sw.js`.
- [x] 5. Crew agents (`.kiro/agents/`)
  - Harbor Master (moderation), Translator (language), Price Watcher
    (fair price) — role, input, output, limits. Mirrors the badges.
- [x] 6. Steering + hooks + MCP (`.kiro/steering/`, `.kiro/hooks/`, `.kiro/settings/`)
  - Product/tech/structure steering; on-save hook running syntax checks
    and all three test files; filesystem MCP config.
- [x] 7. Docs (`README.md`, `SUBMISSION.md`, `LICENSE`, `.gitignore`)
  - README: run/demo/test instructions. SUBMISSION: draft Devpost
    materials incl. <3-min video script. `.gitignore` explicitly does
    NOT ignore `.kiro`.
- [x] 8. Full verification pass
  - `node --check` on all JS; all 33 tests green; DOM smoke (9 checks:
    12 seed cards, warning, i18n toggle, search, offline post, sync);
    HTTP serve + curl 200 for the shell; repo grep for forbidden
    content clean; `.kiro` present at root and not ignored.

## Deferred (not v1)
- Real multi-user sync (needs a server + accounts — out of scope by design).
- Live market prices (needs a data source + network).
- Image upload, chat, payments, notifications.

## v2 — Sync Packets (built 29 Nov 2026, spec in `.kiro/specs/sync-packet/`)
- Sync Packet export/import (`.ghost` JSON, content-hash dedupe,
  last-writer-wins merge) + single-notice QR (from-scratch encoder).
- Three boards (harbor / emergency-blackout / mutual-aid), CRT +
  High-Contrast Modern themes, persistent BBS command bar.
- New modules `sync-packet.js`, `qr.js`; new tests
  `tests/sync-packet.test.js`, `tests/qr.test.js`; suite now 65 tests.
- New agent: Packet Courier (`.kiro/agents/packet-courier.md`).
- See `.kiro/specs/sync-packet/tasks.md` for the v2 build log.
