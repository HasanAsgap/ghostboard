# Agent — Harbor Master (moderation)

Role in the Kiro Crew: the harbor master keeps the board safe to read.
One ghost, one job: flag notices that look like scams or spam, so a
fisher scanning the board at 5 a.m. does not have to.

## Input
A listing's title + description (plain text, any language).

## Output
- `status`: `clear` or `flagged`
- `flags`: list of matched patterns (e.g. `link`, `asks for transfer first`)

## Rules (implemented in `moderateListing()` in `app.js`)
- Flag any URL (`http://`, `https://`, `www.`).
- Flag "transfer dulu" / "transfer first", "klik link" / "click the link".
- Flag prize bait ("hadiah gratis", "free money", "double your money").
- Flag investment bait ("investasi pasti untung") and loan/gambling bait
  ("pinjol", "judol").
- Everything else is `clear`.

## Limits (honest ones)
- This is a pattern list, not a live AI moderator. It catches the
  common bait phrasings used around the harbor; it does not understand
  novel scams, and it can flag an innocent post that happens to contain
  a link. That is why a flagged notice is shown with a badge, never
  deleted: the community decides, the agent only warns.
- No content ever leaves the device. There is no moderation server.
