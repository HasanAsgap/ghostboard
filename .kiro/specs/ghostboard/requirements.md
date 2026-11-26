# GhostBoard — Requirements

Spec-driven build for Kiroween 2026 (Resurrection). Status: implemented;
this spec is the record of what was decided and why.

## R1 — Read the board without logging in
- The board loads with listings visible. No account, no login screen.
- Acceptance: open `index.html` fresh → 12 seed listings visible.

## R2 — Four categories
- Categories: Catch for Sale, Jobs & Help, Lost & Found, Announcements.
- Filter chips (All + 4) and a text search narrow the board.
- Acceptance: filter `catch` → 6 seed listings; search `cumi` → 1.

## R3 — Post a notice
- Form fields: title, category, description, name (required); species,
  quantity (kg), price (Rp/kg), contact (optional).
- A catch post with a price but no species is rejected.
- Acceptance: valid post appears at the top immediately; invalid post
  shows an error and saves nothing.

## R4 — Offline-first
- The app works with no network (airplane mode / `file://`).
- Connection state is visible: lantern green (online), dim (offline),
  flickering (syncing); status text in the active language.
- Posts made offline are stored on-device, shown with a "Waiting to
  sync" badge, and counted in a queue banner.
- On reconnect, queued posts sync (badge clears, banner hides).
- A "Demo: simulate offline" checkbox reproduces the flow without
  touching the device's network — for judges and for the demo video.
- Acceptance: offline post → queued; back online → synced within ~1s.

## R5 — Fair-price check
- Reference table for 8 common species (Rp/kg, Pasuruan harbor, Nov 2026)
  in `price-check.js`.
- A catch priced more than 20% below the fair low shows a warning on the
  card: "Below fair price — check with the buyer", with the fair range.
- Prices inside the range, above it, or for unknown species never warn.
- Acceptance: seed-05 (Tongkol Rp12.000/kg) warns; seed-01 (Rp22.000) does
  not. Boundary: Rp14.400 (exactly 0.8 × 18.000) does not warn; Rp14.399 does.

## R6 — Kiro Crew checks (visible, on-device)
- Every listing shows three badges: Harbor Master (moderation),
  Translator (language), Price Watcher (fair price).
- Moderation flags links, "transfer first", and prize/loan bait.
- Translator detects EN/ID and states whether both versions exist.
- The Crew panel shows live counts (checked / flagged / below fair).
- Acceptance: a post containing a link is flagged; a seed listing shows
  "EN + ID ready"; a user post shows "translation pending".

## R7 — Bilingual EN/ID, default EN
- Toggle switches all main labels and listing titles/descriptions that
  have both versions.
- Acceptance: every `data-i18n` key exists in both dictionaries (wiring
  test); toggling to ID shows the Indonesian seed titles.

## R8 — Demo data
- 12 realistic seed listings ("Jatirejo Harbor"), covering all categories,
  including exactly one below-fair-price catch.
- "Reset demo data" restores the seed.
- Acceptance: fresh load → 12 listings; reset after posting → 12 again.

## R9 — Light and safe
- No build step, no runtime dependency, no network call, no API key,
  no login, no tracking. Works from `file://`.
- All user-typed text is escaped before rendering.
- Acceptance: `node --check` passes; no `fetch(`/`http` in app code
  other than the spam-pattern list; tests green.

## Non-goals (v1)
Accounts, payments, chat, multi-user sync, live prices, image upload,
notifications. See steering/product.md.
