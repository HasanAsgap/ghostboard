# Sync Packets — Requirements

Spec-driven build for GhostBoard v2 (Kiroween 2026, Resurrection).
Status: implemented; this spec is the record of what was decided and why.

The problem it answers: the board must travel when there is no network.
A fisher's phone cannot reach a server from the pier — but a `.ghost`
file on a memory card, or a QR code on paper, can walk to the next phone.
Sync Packets are the BBS "sneakernet": the board carried on foot.

## R1 — Export the board as a Sync Packet
- One action exports the whole current board as a `.ghost` file (plain
  JSON, `ghostboard-sync-packet` format, version 1).
- The file name carries the board and the time:
  `ghostboard-<board>-<YYYYMMDD-HHmm>.ghost`.
- The packet also copies to the clipboard as JSON.
- Acceptance: export the harbor board → a file with 12 stamped listings,
  each carrying its content hash; the clipboard holds the same JSON.

## R2 — Content hash per listing
- Every listing in a packet carries `_hash`: FNV-1a 32-bit over the
  canonical listing (fixed field order, never the `_hash` field itself).
- The hash is identical on every device for identical content.
- Acceptance: same listing → same hash on two runs; any changed field
  → a different hash; changing only `_hash` does not change the hash.

## R3 — Import merges, never duplicates
- Importing a packet merges it into the current board:
  - Same id + same hash → skipped ("already had").
  - Same id + different hash → the copy with the later `createdAt`
    wins (last-writer-wins).
  - New id → added.
  - Malformed listing → rejected (listed, never rendered).
- Timestamps are compared with `Date.parse`, never lexicographically:
  seeds use `+07:00` offsets, user posts use `Z`, and string order
  gets those wrong.
- The result is reported in plain words: "N new · M updated · K
  already had · L rejected", with the packet's board name.
- Acceptance: importing your own board back adds 0; merging the same
  packet twice adds 0 the second time; disjoint packets commute.

## R4 — One notice as a QR code
- Any single notice can be shown as a QR code (byte mode, EC level L,
  versions 1–10, from-scratch encoder in `qr.js`, no library).
- The payload is compact JSON with short keys. If the full notice
  (both languages) does not fit, the encoder retries without the
  second-language versions. If it still does not fit, the UI says so
  instead of emitting an unscannable code.
- Acceptance: a short notice encodes (version ≤ 10); a long seed
  notice is honestly refused; the encoder passes format-info,
  version-info, and Reed–Solomon syndrome checks in `tests/qr.test.js`.

## R5 — Three boards, one app
- Boards: Jatirejo Harbor (daily), Emergency Board — Blackout
  (shelter, water, fuel, missing neighbors), Mutual Aid — Gotong
  Royong (shared tools, boats, work).
- Each board seeds 12 realistic listings covering all 4 categories.
- Switching boards loads that board's seed; the choice persists.
- Acceptance: each board shows 12 listings; the emergency board shows
  the shelter notice; switching never mutates another board's seed.

## R6 — Display themes: CRT + High-Contrast Modern
- Two themes, persisted: CRT (default — scanlines, lantern glow) and
  Modern (light, high-contrast, no decorative effects).
- The theme toggle is in the header; the `T` key and the command bar
  also switch it.
- Acceptance: switching themes changes the theme attribute and the
  visible palette; the Modern theme keeps every control readable.

## R7 — Persistent BBS command bar
- A command bar is always visible at the bottom: `[B]oard [P]ost
  [S]ync [T]heme [?] Help`, with matching keyboard shortcuts (ignored
  while typing in a field).
- Acceptance: pressing `P` focuses the post form; `T` toggles the
  theme; `?` shows the help line; clicking works the same as keys.

## R8 — No login wall, no server, no regression
- Nothing in this feature adds an account, a server, or a network
  call. The board still opens with its seed and works from `file://`.
- All v1 tests still pass; the new modules have their own test files.
- Acceptance: full suite green (66 tests); the DOM smoke run passes
  (boards, themes, offline post, export/import, QR).

## Non-goals (v2)
Real-time multi-user sync, a server, accounts, image upload, chat,
live prices. A packet is a file, not a connection — that is the point.
