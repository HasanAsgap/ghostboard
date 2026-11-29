# How Kiro was used — GhostBoard (Kiroween 2026)

This file is the root-level write-up of how Kiro was used to build
GhostBoard. The detailed version lives in `.kiro/kiro-usage.md`; this
file is the short, judge-facing summary, kept at the root so it is
found in one click.

## The workflow: spec first, code second

GhostBoard was not vibe-coded. Every feature started as a spec in
`.kiro/specs/` — requirements with acceptance criteria and concrete
numbers, then design, then a task log with the verification for each
step — and only then as code.

- **v1** (`.kiro/specs/ghostboard/`): the board itself — 12 seed
  listings, a 20% fair-price band, a boundary test at Rp14.400 vs
  Rp14.399, an offline queue, three crew agents. 33 tests.
- **v2** (`.kiro/specs/sync-packet/`): Sync Packets — export/import
  the board as a `.ghost` file, deduplicate by content hash, share
  one notice as a QR code. 32 more tests (65 total).

The spec forced the numbers before the UI existed, and it forced the
honest sentences: "sync" in v1 means the on-device queue is marked
synced when the connection returns; "sync" in v2 means a file carried
by a person, not a connection. Writing that down kept the demo honest
instead of letting a nice animation imply a backend that does not
exist.

## The crew: four agents, one job each

The product's "Crew on Duty" is also the development crew's shape.
Agent definitions live in `.kiro/agents/`:

- **Harbor Master** — moderation: links, "transfer first", prize bait.
- **Translator** — language detection (EN/ID) and whether both
  versions exist.
- **Price Watcher** — the fair-price rule and its 20% tolerance.
- **Packet Courier** (v2) — carry a Sync Packet between phones
  without losing or duplicating a notice.

In the running app each agent's verdict is visible on screen — the
crew is not a claim in the submission, it is on the board. This
project is also submitted for the **Best Kiro Crew App** bonus prize.

## Steering, hooks, MCP

- **Steering** (`.kiro/steering/`): product (who it is for, five
  principles, in/out scope), tech (no network, no secrets, pure logic
  stays pure, every string through `I18N`, escape user input), and
  structure (repo map, storage key). The v2 scope names Sync Packets
  as the deliberate substitute for real-time sync.
- **Hooks** (`.kiro/hooks/on-save.json`): on saving any `.js` file,
  run the syntax checks and the full test suite (65 tests). The hook
  caught real mistakes in both versions: a wrong property test in v1
  (the test, not the code, was wrong) and a Reed–Solomon generator
  bug in the from-scratch QR encoder in v2 (caught by the
  independent syndrome check in the test).
- **MCP** (`.kiro/settings/mcp.json`): filesystem MCP scoped to the
  repo — the only server this static project needed.

## Property-based testing

The two places where a subtle bug costs a real person something got
property-style checks, not just examples:

- **Fair price** (`tests/price-check.test.js`): for every species,
  50% of the low price always warns, any in-range price never warns,
  25% below low always warns.
- **Sync merge** (`tests/sync-packet.test.js`): merging is
  idempotent (same packet twice adds nothing the second time) and
  disjoint packets commute (A then B == B then A).
- **QR encoding** (`tests/qr.test.js`): format-info and
  version-info words equal the ISO/IEC 18004 values, and every
  block's Reed–Solomon syndromes are zero — recomputed with an
  independent GF(256) in the test.

## Kiro powers / CLI / Web

- **Kiro IDE** was the main workspace (specs, steering, hooks,
  agents).
- **Kiro CLI / Web** were not used for this build — the work was file
  work in one repo, and the IDE covered it. The submission says so
  plainly rather than claiming tools that were not used.
- No third-party Kiro powers were needed: the stack is deliberately
  dependency-free.

## What Kiro did not do

Kiro never touched accounts, credentials, or the submission itself.
Account registration, the Kiro credit claim, the GitHub push, the
video recording, and the Devpost form are done by the entrant. The
tooling wrote the specs, the agents, and the tests with me. The
judgment — whose price is fair, whose village this is for — stayed
human.
