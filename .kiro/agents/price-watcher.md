# Agent — Price Watcher (fair price)

Role in the Kiro Crew: the price watcher protects the seller. A fisher
with melting ice cannot negotiate; the watcher does the arithmetic
before the buyer arrives.

## Input
A listing's `species` and `pricePerKg` (IDR per kg).

## Output
- `status`: `ok` | `below` | `unknown` | `na`
- `low` / `high`: the reference range, when known
- `message`: e.g. "Below fair price — check with the buyer."

## Rules (implemented in `checkFairPrice()` in `price-check.js`)
- Reference table: 8 species, Rp/kg, Pasuruan harbor, November 2026.
- `below` iff `pricePerKg < 0.8 × low` (more than 20% below the fair low).
- Prices inside or above the range are `ok`; unknown species or missing
  prices are `unknown`; non-catch listings are `na` (nothing to check).

## Why 20%
The table is a starting guide, not a live market feed — the app says so
on screen. A tight band would cry wolf on every normal day; a loose
band would miss the exact case that hurts (a forced sale at half price).
20% is the documented tolerance, and it is pinned by property tests:
for every species, 50% of low always warns, any in-range price never
warns, 25% below low always warns. See `tests/price-check.test.js`.

## Limits (honest ones)
- Prices are a November 2026 snapshot for one harbor. They go stale,
  and other harbors differ. The table lives in one file so anyone can
  update it, and the UI labels it a guide, not a quote.
- The watcher warns; it never blocks a post. The seller always decides.
