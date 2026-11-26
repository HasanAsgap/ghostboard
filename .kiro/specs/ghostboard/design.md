# GhostBoard — Design

## Architecture (static PWA, no backend)
```
Browser
  index.html  ── loads ──► price-check.js (pure logic)
              └─ loads ──► app.js (state + DOM glue)
              └─ links ──► styles.css, manifest, icon.svg
  sw.js (optional, HTTP(S) only) — caches the app shell
  localStorage "ghostboard:v1" — { lang, listings[] }
```
There is no server. "Sync" in v1 means: queued posts stored on-device
are marked synced when connectivity returns, with a visible flicker.
That is honest about what a static app can do, and it is the correct
trade-off for a community that cannot pay for — or reach — a server.

## Data model
```js
listing = {
  id, category,            // 'catch' | 'jobs' | 'lost' | 'announcements'
  species, qtyKg, pricePerKg,   // catch only, else null
  title, titleId,          // titleId null for user posts
  description, descriptionId,
  name, contact,           // contact optional
  landedAt,                // '05:30' for catch, else ''
  createdAt,               // ISO string, newest first
  queued, synced           // offline queue state
}
```

## Key decisions
1. **localStorage, not IndexedDB.** Tens of notices; localStorage is
   enough and has far less failure surface on old Android WebViews.
2. **price-check.js is a separate, shared module.** The browser loads it
   before app.js; Node tests `require()` it. One source of truth for the
   fair-price rule — the test cannot drift from the app.
3. **app.js is UMD-shaped.** Pure functions (seed, filters, crew checks,
   queue) are exported for Node tests; DOM code only runs when
   `document` exists. This is what makes the offline/queue behavior
   testable without a browser.
4. **Crew checks are deterministic heuristics, labeled as such.** The
   demo must never pretend a live AI is running. Moderation is a
   pattern list; translation is language detection + a stored second
   version; the price check is arithmetic on a visible table. The UI
   says "runs on this device".
5. **The theme is functional.** Lantern = connectivity. Fog bar =
   syncing. Dashed card border = queued. The spooky elements are the
   status indicators, not decoration.
6. **Service worker is optional.** It registers only over HTTP(S) and
   registration failure is swallowed. Deleting `sw.js` loses only the
   offline cache, never the app.

## UI layout
- Header: brand + lantern status + EN/ID toggle.
- Board (left/main): harbor name, count, filter chips, search, cards.
- Aside: post form (with simulate-offline + reset), Crew panel,
  fair-price table, how-it-works.
- Mobile: single column, aside below the board; 48px minimum touch
  targets; 17px base font.

## Fair-price rule
`below` iff `pricePerKg < 0.8 × low` for a known species and a valid
positive price. Otherwise `ok` (inside/above range) or `unknown`
(no reference / no price). The 20% band is the tolerance for a
starting guide that is not a live feed.

## Testing strategy
- `tests/price-check.test.js` — targeted cases + property-style checks
  over every species (50% of low always warns; in-range never warns;
  25% below always warns).
- `tests/app-logic.test.js` — seed, filters, posting, queue/sync,
  moderation, language, i18n.
- `tests/wiring.test.js` — HTML/JS agreement (ids, i18n keys, files).
- A DOM smoke script (kept outside the repo) runs the real `init()`,
  rendering, language toggle, search, offline post, and the sync cycle
  against a minimal fake DOM.
