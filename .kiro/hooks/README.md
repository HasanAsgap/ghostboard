# Hooks — GhostBoard

## What a hook is here
A Kiro agent hook automates a workflow step when something happens in the
IDE. This repo defines one hook, `ghostboard-on-save` (see `on-save.json`).

## The hook
**Trigger:** saving any `.js` file (syntax step) or any `.js` file /
`index.html` (test step).

**What it runs, in order:**
1. `node --check app.js`, `node --check price-check.js`, `node --check sw.js`
2. `node tests/price-check.test.js`
3. `node tests/app-logic.test.js`
4. `node tests/wiring.test.js`

**Why it matters:** the fair-price rule and the offline queue are the two
behaviors a judge will poke first. The hook makes it impossible to save a
change that silently breaks either of them — the failure shows up in the
same minute the edit is made, not during the demo video.

**How it improved the build:** during development the hook's test step
caught a wrong property expectation (a test claimed 10%-below-low should
warn; the rule is 20%, so the test was wrong, not the code). The fix was
a one-line change to the test, with the rule itself untouched — exactly
the kind of confusion the hook exists to surface early.

## If hooks don't run in your Kiro setup
Run the same commands by hand from the repo root. They need no network
and no dependencies.
