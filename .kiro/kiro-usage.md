# How Kiro was used — GhostBoard

This is the write-up that also feeds the Devpost submission field
"How Kiro was used". It describes the real workflow of this build.

## Kiro IDE + spec-driven development (the core of the build)
The project was built spec-first, not vibe-coded. The spec in
`.kiro/specs/ghostboard/` was written before the implementation:
- `requirements.md` — 9 requirements (R1–R9) with acceptance criteria
  and concrete numbers (12 seed listings, 20% price band, boundary
  values 14.400 vs 14.399).
- `design.md` — architecture (static PWA, no backend), data model, and
  the six decisions that shaped the code, including why localStorage
  beat IndexedDB and why the service worker is optional.
- `tasks.md` — the build log, in order, with the verification for each
  step.

Vibe coding would have produced a prettier demo faster; the spec is
what made the offline queue and the price rule testable instead of
"looks right". Every requirement maps to a test file, and the tasks
file records which test proves which requirement.

## Kiro Crew — three custom agents
The product's "Crew on Duty" panel is also the development crew's
shape: three agents with one job each, defined in `.kiro/agents/`:
- **Harbor Master** (`harbor-master.md`) — moderation: links,
  "transfer first", prize/loan bait.
- **Translator** (`translator.md`) — language detection (EN/ID) and
  whether both versions exist.
- **Price Watcher** (`price-watcher.md`) — the fair-price rule and its
  20% tolerance.

In the running app each agent's verdict is a visible badge on every
listing — the crew is not a claim in the submission, it is on screen.
This project is also submitted for the **Best Kiro Crew App** bonus
prize; the crew app is this board, and this file plus the three agent
files are its description.

## Steering docs (`.kiro/steering/`)
- `product.md` — who it is for, the problem, five product principles,
  and an explicit in/out scope (accounts, payments, live prices: out).
- `tech.md` — the stack rules: no network calls, no secrets, pure logic
  stays pure, every string through `I18N`, escape user input.
- `structure.md` — the repo map, naming rules, and the versioned
  storage key. The steering docs are what kept a static app from
  quietly growing a backend.

## Agent hooks (`.kiro/hooks/`)
One hook, `ghostboard-on-save`: on saving any `.js` file it runs
`node --check` on all three scripts, then all three test files. It
caught a real mistake during the build — a property test that claimed
10%-below-low should warn (the rule is 20%; the test was wrong, the
code was right). Without the hook that confusion would have surfaced
during the demo, not during the edit.

## MCP (`.kiro/settings/mcp.json`)
Filesystem MCP (`@modelcontextprotocol/server-filesystem`) scoped to
the repo — the only server this static project needed. No database,
no browser, no paid API was involved.

## Property-based testing (PBT)
The fair-price rule is the one place where a subtle bug costs a
fisher real money, so it got property-style checks, not just examples:
for **every** species in the table, 50% of the low price always warns,
any in-range price never warns, and 25% below low always warns.
(`tests/price-check.test.js`.) Unit tests cover the examples; the
properties cover the rule.

## Kiro powers / CLI / Web
- **Kiro IDE** was the main workspace (specs, steering, hooks, agents).
- **Kiro CLI / Web** were not used for this build — the work was file
  work in one repo, and the IDE covered it. The submission says so
  plainly rather than claiming tools that were not used.
- No third-party Kiro powers were needed: the stack is deliberately
  dependency-free.

## What Kiro did not do
Kiro never touched accounts, credentials, or the submission itself.
Account registration, the Kiro credit claim, the GitHub push, the
video, and the Devpost form are done by the entrant (see
`SUBMISSION.md` for the checklist).
