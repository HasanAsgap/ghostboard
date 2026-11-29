# Sync Packets — Design

## Architecture (still a static PWA, no backend)
```
Browser
  index.html  ── loads ──► price-check.js (fair price, unchanged)
              ├─ loads ──► sync-packet.js (packet format, hash, merge)
              ├─ loads ──► qr.js (QR encoder, byte mode, level L)
              └─ loads ──► app.js (state + DOM glue + sync UI)
  localStorage "ghostboard:v1" — { lang, board, theme, listings[] }
```
No server was added. "Sync" in v2 still means: data moves as a file
or a QR code, carried by a person. That is honest about what a static
app can do, and it is the correct trade-off for a community that
cannot pay for — or reach — a server.

## Packet format
```json
{
  "format": "ghostboard-sync-packet",
  "version": 1,
  "board": "Jatirejo Harbor",
  "boardId": "harbor",
  "exportedAt": "2026-11-29T12:00:00+07:00",
  "count": 12,
  "listings": [ { "...listing fields...", "_hash": "a1b2c3d4" } ]
}
```
`count` is recomputed on parse — a lying count is ignored. The parser
rejects non-JSON, wrong format, wrong version, and a missing listings
array before any listing is looked at.

## Content hash
FNV-1a 32-bit over the canonical listing: a fixed field list in a
fixed order, serialized as JSON, hashed over UTF-16 code units (the
same string on every JS engine, so the same hash on every phone).
The `_hash` field is never part of its own input. Eight hex chars is
enough for tens of notices; a collision would need two different
notices with the same id AND the same hash, and the id check runs
first anyway.

## Merge rules (deterministic, tested as properties)
1. Build an id → index map of the current board.
2. For each incoming listing: validate the shape first (id, valid
   category, non-empty title/description/name, parseable `createdAt`,
   sane price). Invalid → `rejected`, never rendered.
3. Unknown id → `added`.
4. Known id: recompute both hashes. Equal → `skipped`. Different →
   compare `Date.parse(createdAt)`; the later copy wins (`updated`),
   the earlier is `skipped`.
5. Result sorted newest-first, like the board.
Properties proven in `tests/sync-packet.test.js`: importing your own
board back adds nothing; merging twice adds nothing the second time
(idempotent); disjoint packets commute (A then B == B then A).

## QR encoding (qr.js)
From-scratch encoder, byte mode, EC level L, versions 1–10, no
library — the app's "no dependencies" rule left no other option.
- Data: mode `0100`, character count (8 bits v1–9, 16 bits v10),
  UTF-8 bytes, terminator, `0xEC`/`0x11` pad bytes.
- ECC: Reed–Solomon over GF(256) (poly `0x11D`), generator built
  iteratively; blocks interleaved per the standard tables.
- Matrix: finders, timing, alignment, dark module, format info
  (BCH `0x537`, XOR `0x5412`), version info (BCH `0x1F25`, v7+),
  zigzag data placement, all 8 masks evaluated with the 4 penalty
  rules, best mask wins.
- Payload: compact single-notice JSON with short keys (`f/i/c/t/d/
  n/a`, optional `ti/di/s/q/p/k/l`). Full notice first; if it does
  not fit, retry without translations; if it still does not fit,
  refuse with a message. A QR code that cannot be scanned is worse
  than no QR code.
- Verification (tests/qr.test.js): format-info words for all 8 masks
  and version-info words for v7–v10 equal the standard values;
  Reed–Solomon syndromes are zero for v1, v6, and v10 payloads,
  recomputed with an independent GF(256) in the test (shift-and-xor,
  no log/exp tables); the matrix structure (finders, timing, dark
  module, no unset cells) and the format bits read back from the
  matrix are checked.

## Boards
`SEED_BOARDS` maps `harbor` / `emergency` / `mutual` to a seed of 12
listings each. `boardSeed(id)` returns a deep copy — switching boards
or resetting can never mutate another board's seed. The choice is
persisted in localStorage; old saves without a board default to the
harbor. The emergency board is the reframe made concrete: the same
app, the same offline queue, but the notices are shelter, water,
fuel, and a missing neighbor — the board as infrastructure that
keeps a village coordinated when the power dies.

## Themes
CSS variables on `:root` define the CRT palette; `body[data-theme=
"modern"]` overrides them with a light, high-contrast set (dark ink
on white, stronger borders, no decorative effects). CRT adds a
fixed scanline overlay and a lantern glow. The theme is a body
attribute, so a screenshot can prove it and a judge can toggle it
in one click. Nothing about the themes touches the data model.

## Command bar
A fixed bottom bar (`#cmd-bar`) with five commands and keyboard
shortcuts (`B/P/S/T/?`). The key handler ignores events from inputs,
textareas, and selects, and ignores modified keys. Commands scroll
to and focus their target; `T` toggles the theme; `?` toggles the
help line. The bar is `position: fixed` with `body { padding-bottom:
64px }` so it never covers the footer.

## Key decisions
1. **Packets are files, not a protocol.** No server, no pairing, no
   accounts. A file can be carried on any memory card and read by
   any phone — the lowest common denominator is the feature.
2. **Hash, then id, then time.** The merge order (shape → id → hash
   → time) is the whole correctness argument, and each step has a
   test that fails if the order changes.
3. **The QR encoder is from scratch, and it proves itself.** No
   dependency was acceptable, so the tests carry the proof instead:
   standard tables, independent syndromes, matrix read-back.
4. **Themes are an attribute, not a rebuild.** One body attribute
   flips the palette; the DOM and the data are untouched.
5. **Boards are seeds, not accounts.** Three boards are three seed
   sets in one file, not three apps and not three logins.

## Testing strategy
- `tests/sync-packet.test.js` — hash, packet round-trip, parse
  rejections, all merge rules, idempotence, commutativity, QR
  payload round-trip, base64url.
- `tests/qr.test.js` — standard tables, capacities, version
  selection, matrix structure, format read-back, independent RS
  syndromes, SVG output.
- `tests/app-logic.test.js` — boards (3 × 12, categories, seed
  independence), i18n key-set equality, `fmt`.
- `tests/wiring.test.js` — script load order, new ids, new files.
- DOM smoke (kept outside the repo): real Chromium, real HTTP —
  boards, themes, offline post, export/import across two pages, QR
  fit/refusal, zero page errors.
