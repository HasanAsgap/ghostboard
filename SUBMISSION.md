# GhostBoard — Draft Devpost Submission (Kiroween 2026)

> DRAFT — copy its fields into the Devpost form; do not submit this file
> itself.
> - Repo: https://github.com/HasanAsgap/ghostboard
> - Live app: https://hasanasgap.github.io/ghostboard/
> - Demo video: <PASTE YOUTUBE URL> (JIN records, AL posts to YouTube)
> Contact for the submission: aldyfitry67@gmail.com

## Title
**GhostBoard — The BBS Is Back for Places the Algorithm Forgot**

## Tagline
The village bulletin board, back from the dead: an offline-first board
for fishing villages and rural communities.

## Category
**Resurrection** — bringing the BBS (Bulletin Board System, 1978–1995)
back to life with today's needs: offline-first, fair prices, bilingual.

## Bonus prizes targeted
- **Best Kiro Crew App** — the board's "Crew on Duty" (Harbor Master,
  Translator, Price Watcher) is a Kiro Crew app; agent definitions in
  `.kiro/agents/`, usage write-up in `.kiro/kiro-usage.md`.
- **Bonus Blog Prize** — outline below; publish on a third-party blog
  during the submission period and paste the URL in the form.
- **Social Blitz Prize** — draft post below (starts with
  `#KiroweenHackathon26`).
- **Best Demo** — no extra steps; the video script below is built for it.

## Description (paste into Devpost)
Small-scale fishers feed hundreds of millions of people, and their
work is perishable: the catch must sell before the ice melts. But there
is nowhere durable to announce "120 kg tongkol, pier 2, before noon".
Group chats bury it in minutes, marketplaces need stable internet, and
the price is set by whoever shows up first.

GhostBoard revives the dead technology that solved exactly this — the
community bulletin board (BBS): local, text-first, community-owned,
readable by everyone. Rebuilt for 2026, it is:

- **Offline-first.** It works in airplane mode. A lantern in the header
  shows the connection state; posts made offline are saved on the
  device and visibly sync when the connection returns.
- **Fair by design.** Every catch is checked against a harbor price
  guide. A price more than 20% below the fair low shows a warning —
  "Below fair price — check with the buyer" — because a fisher with
  melting ice cannot negotiate.
- **Checked by a crew, not an algorithm.** Three ghost agents check
  every notice on-device: Harbor Master (moderation), Translator
  (EN/ID), Price Watcher (fair price). Each listing shows its badges.
- **Bilingual and light.** EN/ID toggle, no login, no server, no
  tracking, plain HTML/CSS/JS that runs on the cheapest Android phone.

It opens with 12 realistic listings from Jatirejo Harbor, Pasuruan,
Indonesia — including one catch priced far too low, so the warning is
visible in the first ten seconds.

## How Kiro was used (paste into Devpost)
See `.kiro/kiro-usage.md` for the full write-up. Summary: spec-driven
development in Kiro IDE (requirements → design → tasks in
`.kiro/specs/ghostboard/`), steering docs for product/tech/structure,
three custom Crew agents (`.kiro/agents/`), an on-save hook that runs
syntax checks and the full test suite, filesystem MCP, and
property-based testing for the fair-price rule (for every species:
50% of the fair low always warns; any in-range price never warns).
Kiro CLI/Web were not used for this build. Kiro never touched accounts
or the submission itself.

## Testing instructions for judges (paste into the private field)
- **Live app URL:** https://hasanasgap.github.io/ghostboard/
- **Repo:** https://github.com/HasanAsgap/ghostboard (MIT license, `.kiro/` at root)
- No login is needed. Open the URL and the board loads with 12
  listings from Jatirejo Harbor.
- Try this 60-second path:
  1. Note the green lantern ("Online"). Click a category chip
     (e.g. "Catch for Sale" → 6 listings) and search "cumi" (→ 1).
  2. Tick "Demo: simulate offline". The lantern dims.
  3. Post a catch: title "Test", species Tongkol, price 10000, your
     name. It appears with a "Waiting to sync" badge AND a
     below-fair-price warning.
  4. Untick the box. The lantern flickers, then turns green; the
     queued badge clears.
  5. Switch EN → ID: labels and listing titles change language.
  6. "Reset demo data" restores the 12 seed listings.
- Or run it locally: `python3 -m http.server 8000`, open
  http://localhost:8000. Or just open `index.html` — everything
  works except the optional service-worker cache.
- Tests: `node tests/price-check.test.js`,
  `node tests/app-logic.test.js`, `node tests/wiring.test.js`
  (33 tests, no framework, no network).

## Demo video script (< 3 minutes, total ≈ 175 seconds)
Upload to YouTube, public. Screen recording + voiceover, no music.

| Time | Shot | Narration |
|---|---|---|
| 0:00–0:15 | Board open, 12 listings, lantern green | "This is GhostBoard. It brings the bulletin board — the BBS — back to life for fishing villages the algorithm forgot. No login, no server." |
| 0:15–0:35 | Click "Catch for Sale" (6), search "cumi" (1), open seed-05 | "Twelve notices from Jatirejo Harbor. And this one — tongkol at 12,000 rupiah — is flagged below fair price, before anyone gets hurt." |
| 0:35–0:55 | Crew panel + badges on a card | "Three ghost agents check every notice on the device: moderation, language, and price. You can see their verdicts on every card." |
| 0:55–1:20 | Tick "simulate offline", lantern dims, post a catch | "Now offline. The lantern dims — and posting still works. The notice is saved on the phone, waiting to sync." |
| 1:20–1:45 | Untick, lantern flickers then green, badge clears | "Back online, the queue syncs and the lantern turns green. Nothing was lost." |
| 1:45–2:05 | Toggle EN → ID | "It speaks the harbor's language — Indonesian and English, one tap." |
| 2:05–2:30 | Fair-price table + `price-check.js` in the editor | "Prices come from a visible table, checked by tests — for every fish, half the fair price always warns, and a fair price never does." |
| 2:30–2:45 | `.kiro/` folder: specs, agents, hooks | "And it was built spec-first in Kiro: requirements, three crew agents, and a hook that runs the tests on every save." |
| 2:45–2:55 | Closing shot: board, lantern green | "GhostBoard. The BBS is back — for places the algorithm forgot." |

Total: ≈ 175 seconds including transitions. Keep it under 180.

## Blog outline (Bonus Blog Prize)
Title: **"I rebuilt the BBS with a crew of ghosts — Kiroween 2026"**
1. The dead tech: what a BBS was, and why a fishing village still needs one.
2. Why spec-first beat vibe coding for this build (requirements with
   numbers: 12 listings, 20%, 14.400 vs 14.399).
3. The crew: three agents, one job each — and why their verdicts are
   badges, not deletions.
4. The offline lantern: designing a status indicator fishermen can read
   at 5 a.m.
5. What the on-save hook caught (a wrong test, not wrong code).
6. What Kiro did not do (accounts, credits, submission — the human's job).
Mention in the post that it is written as part of the Kiroween 2026
hackathon. Publish on a third-party blog (Dev.to, Hashnode, Medium…)
during the submission period; paste the URL in the Devpost form.

## Social post draft (Social Blitz Prize)
Must start with the hashtag and be posted during the submission period.

```
#KiroweenHackathon26 My favorite thing about Kiro is that it made me
write the spec before the code. For GhostBoard — a BBS revived for
fishing villages — the spec forced real numbers: 12 seed listings, a
20% fair-price band, a boundary test at Rp14.400 vs Rp14.399. Vibe
coding would have given me a prettier demo; Kiro's spec-driven flow
gave me an offline queue and a price rule I can actually prove with
tests. That changed how I approach a build: the spec is the product
now, the code is just the second draft.
```

## Still to do (entrant, not the builder)
- [ ] Push this repo to a PUBLIC GitHub repo (MIT license visible,
      `.kiro/` at root, not in `.gitignore`) — entrant's account.
- [ ] Deploy the live URL (GitHub Pages: Settings → Pages → deploy
      from the main branch) and paste it above.
- [ ] Record the demo video from the script above (< 3 min), upload
      to YouTube as public, paste the link in the Devpost form.
- [ ] Publish the blog post + the social post (drafts above) during
      the submission period; paste both URLs in the form.
- [ ] Kiro credits: request 4,000 credits before **2 Dec 2026 03:00 WIB**
      (account / credit claim is the entrant's side — see the account
      note in the project research file).
- [ ] Submit on Devpost before **5 Dec 2026 05:00 WIB** (4 Dec 14:00 PT).
      Save a draft early; no edits after the deadline.
