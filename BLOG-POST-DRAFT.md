# I rebuilt the BBS with a crew of ghosts — Kiroween 2026

> DRAFT — written as part of the Kiroween 2026 hackathon. Publish on a
> third-party blog (Dev.to, Hashnode, or Medium) during the submission
> period, then paste the published URL in the Devpost form.
> Before publishing, replace the three placeholders: repo URL, live app
> URL, and YouTube demo URL.
>
> - Repo: https://github.com/HasanAsgap/ghostboard
> - Live app: https://hasanasgap.github.io/ghostboard/
> - Demo video: https://youtu.be/r-FhGDmgzc0?si=ro5dy824B05Sj20W

## The dead tech: a bulletin board for a village the algorithm forgot

The BBS — Bulletin Board System — died in the 1990s. You dialed a
phone number, and a local board answered: text-only notices from
people nearby, owned by the community, readable by everyone. No feed,
no ranking, no ads. Then the web ate it, and group chats buried what
was left.

I live near a fishing village in Pasuruan, Indonesia, and that village
still needs a board. A fisher's catch is perishable: 120 kg of tongkol
has to sell before the ice melts. There is nowhere durable to announce
it. A WhatsApp group buries the message in minutes. A marketplace
needs stable internet the pier does not have. And the price is set by
whoever shows up first — which is how a fisher with melting ice loses
a negotiation he never got to have.

So for Kiroween 2026 I rebuilt the BBS as **GhostBoard**: an
offline-first community board for fishing villages and rural places.
Four categories, no login, no server, no tracking — plain HTML, CSS,
and JavaScript that runs on the cheapest Android phone. It opens with
12 realistic listings from Jatirejo Harbor, including one catch priced
far too low, so the fair-price warning is visible in the first ten
seconds.

## Why spec-first beat vibe coding for this build

I did not start with a prompt like "build me a board". I started with
a spec, in Kiro: requirements, then design, then tasks — all in
`.kiro/specs/ghostboard/`. The spec forced real numbers before a line
of UI existed: exactly 12 seed listings, a fair-price band of 20%, and
a boundary test at Rp14.400 vs Rp14.399. That last number is the whole
story. A price of Rp14.400 per kilo is fine; Rp14.399 warns. Vibe
coding would have given me a prettier demo. The spec gave me a price
rule I can actually prove — for every species, half the fair price
always warns, and a fair price never does. Thirty-three tests, no
framework, no network.

The spec also forced the honest sentence: "sync" in version one means
the on-device queue is marked synced when the connection returns. It
is not multi-user sync — that needs a server, and this board
deliberately has none. Writing that down in the spec kept the demo
honest instead of letting a nice animation imply a backend that does
not exist.

## The crew: three agents, one job each

GhostBoard has a "Crew on Duty": three ghost agents that check every
notice on the device. Harbor Master does moderation. Translator
handles Indonesian and English. Price Watcher checks the catch
against the harbor price guide. Each listing shows their verdicts as
badges.

Two decisions matter here. First, the agents have one job each, so
their verdicts are legible — a listing is not "approved by AI", it is
"clear on moderation, translated, fair price" or it is not. Second,
their verdicts are badges, not deletions. A flagged price is a
warning the reader can see, not a post that silently disappears. For
a community board, that difference is the product: the crew advises,
the village decides.

## The offline lantern

The most important UI element is a lantern in the header. Green means
online. Dim means offline. Flickering means syncing. A fisher can
read it at 5 a.m. on a boat, without reading anything at all.

That came from designing for the actual user instead of the demo.
Posting has to work in airplane mode, because the pier has no signal.
The notice is saved on the phone, visibly queued, and the queue
clears when the connection returns. If the lantern cannot be
understood at a glance, the whole board fails — so the spooky theme
is not decoration. The lantern *is* the connection state, the fog
*is* the sync, and the ghosts *are* the crew. The haunting earns its
keep.

## What the on-save hook caught

Kiro's on-save hook runs the syntax checks and the full test suite on
every save. During the build it caught exactly one failure — and the
failure was in my test, not my code. I had written a test claiming a
price 10% below fair should warn; the rule is 20%. The code was
right, the test was wrong, and the hook made me fix the test instead
of shipping a confident lie. That is the unglamorous version of
"AI-assisted development" that actually matters: a small, automatic
check that stops a small, human mistake from becoming a demo-day
embarrassment.

## What Kiro did not do

Kiro did not touch accounts, credits, or the submission. The Kiro
account and the 4,000-credit claim belong to the human side of this
project, as does the Devpost form, the video recording, and the
decision of what counts as fair. The tooling wrote the spec, the
agents, and the tests with me. The judgment — whose price is fair,
whose village this is for — stayed human.

That is my favorite thing about Kiro, and the reason I would build
spec-first again: it made me write the numbers before the code, and
then it held me to them.

*GhostBoard was built for Kiroween 2026 (Devpost × Kiro), category:
Resurrection. Repo, live app, and demo video linked at the top.*
