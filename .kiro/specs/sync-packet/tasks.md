# Sync Packets — Tasks

Spec-driven build log for GhostBoard v2. All items done; checkboxes
record the order the work happened and the verification for each.

- [x] 1. Sync packet module (`sync-packet.js`)
  - Packet format v1, FNV-1a content hash (fixed field order),
    `createPacket` / `packetToText` / `parsePacket` / `mergePacket`
    (dedupe by hash, last-writer-wins by `Date.parse`), shape
    validation, compact single-notice payload, base64url helpers.
    UMD for browser + Node, no dependencies.
  - Verified: `tests/sync-packet.test.js` (14 tests, incl. the
    idempotence and commutativity properties and the timezone
    trap: `+07:00` vs `Z` compared by `Date.parse`, never by string).
- [x] 2. QR encoder (`qr.js`)
  - Byte mode, EC level L, versions 1–10, from scratch: GF(256),
    Reed–Solomon, format/version info (BCH), zigzag placement,
    8-mask evaluation, SVG + canvas output.
  - One real bug caught by the tests: the RS generator polynomial
    was built lowest-first (the two terms of `(x - a^i)` were
    swapped). The independent syndrome check in the test caught it;
    the fix was a two-line swap. Format info, version info, and
    matrix structure were already correct.
  - Verified: `tests/qr.test.js` (12 tests, incl. independent RS
    syndromes for v1/v6/v10 and the standard format/version tables).
- [x] 3. App integration (`app.js`, `index.html`, `styles.css`)
  - Three seed boards (harbor / emergency-blackout / mutual-aid,
    12 listings each, all categories), board switcher (persisted),
    sync panel (export `.ghost`, copy JSON, import file, QR per
    notice with honest too-long refusal), CRT + High-Contrast
    Modern themes (persisted), persistent BBS command bar with
    keyboard shortcuts, EN/ID strings for every new label.
  - Verified: `tests/app-logic.test.js` (22 tests), `tests/wiring.
    test.js` (6 tests), DOM smoke run (18 checks, zero page errors).
- [x] 4. Specs + Kiro evidence (`.kiro/specs/sync-packet/`)
  - This spec (requirements → design → tasks), the Packet Courier
    agent (`.kiro/agents/packet-courier.md`), steering updates
    (product scope, tech rules, quality gates), the on-save hook
    extended to the new files and tests, and `KIRO_USAGE.md` at the
    repo root documenting the v2 build.
  - Verified: `.kiro` present at root and not ignored; spec files
    committed with the code they describe.
- [x] 5. Screenshots (`screenshots/`)
  - 4 new screenshots from the live app: hero CRT, sync flow,
    accessible (Modern) mode, Kiro IDE (GitHub `.kiro` tree).
  - Verified: files exist in the repo; each shows the named state.
- [x] 6. Demo video v2 (2:45, local file, not uploaded)
  - Re-recorded per the new script: blackout hook → live demo →
    DevTools Offline + hard reload → emergency post → export packet
    → import in a second window → Kiro IDE → CRT/Modern toggle.
    Playwright stills + TTS narration + ffmpeg assembly.
  - Verified: duration < 180 s; file at
    `~/workspace/video-build/ghostboard-v2/ghostboard-demo-v2.mp4`.
- [x] 7. Full verification pass
  - `node --check` on all JS; all 66 tests green; DOM smoke green;
    HTTP serve + curl 200; LICENSE present; `.kiro` at root and not
    ignored; live GitHub Pages URL reachable.

## Deferred (not v2)
- Real-time multi-user sync (needs a server + accounts — out of
  scope by design; packets are the sync).
- QR for a whole packet (a 12-notice packet is ~10 KB; no QR version
  holds it — the `.ghost` file is the packet's transport).
- Image upload, chat, payments, notifications.
