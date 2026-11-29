# Technical steering — GhostBoard

## Stack (deliberate, boring, dependable)
- Plain HTML / CSS / JavaScript. No framework, no bundler, no npm
  dependency at runtime. The app must run by opening `index.html`.
- `localStorage` for persistence (seed + user posts). IndexedDB was
  considered and rejected for v1: localStorage covers the data volume
  (tens of notices) with far less failure surface.
- Service worker (`sw.js`) caches the app shell — but only over HTTP(S),
  and registration failure is caught and ignored. The app must never
  break because the service worker did.
- Node (stock, 18+) for tests only. Tests use `node:assert`, no framework.

## Rules for every change
1. **No network calls.** No fetch to any API, no fonts, no CDN. If a
   feature needs a server, it does not ship in v1.
2. **No secrets, no API keys, no accounts.** Nothing in the repo may
   contain credentials, emails of other people, or tokens.
3. **Pure logic stays pure.** Pricing, moderation, language detection,
   filtering, queue transitions, packet hashing/merging, and QR
   encoding live in functions that run in Node as well as the browser
   (`price-check.js`, `sync-packet.js`, `qr.js`, and the UMD export of
   `app.js`). If a rule cannot be tested in Node, it is written wrong.
4. **DOM code is guarded.** `app.js` only touches `document`/`window`
   when they exist, so `node --check` and `require()` in tests work.
5. **Every user-visible string goes through `I18N`.** No hardcoded
   English (or Indonesian) in render code. The wiring test fails the
   build if a `data-i18n` key is missing from either language.
6. **Escape everything user-typed** before it reaches `innerHTML`
   (`esc()` in `app.js`). A notice board that renders raw HTML is a
   stored-XSS hole.
7. **Keep files small and named for what they do.** A file a judge
   opens should be understandable in one read.
8. **A feature that cannot be scanned, imported, or merged is not
   shipped.** The QR encoder proves itself with standard tables and
   independent Reed–Solomon syndromes; the packet merge proves
   itself with idempotence and commutativity. No unverified claim
   about sync or QR reaches the demo.

## Quality gates (run before every commit)
```sh
node --check app.js && node --check price-check.js && node --check sync-packet.js && node --check qr.js && node --check sw.js
node tests/price-check.test.js
node tests/app-logic.test.js
node tests/wiring.test.js
node tests/sync-packet.test.js
node tests/qr.test.js
```
All six commands must exit 0. See `.kiro/hooks/on-save.json`.
