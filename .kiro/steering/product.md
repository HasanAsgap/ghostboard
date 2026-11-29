# Product steering — GhostBoard

## Who it is for
Small-scale fishers, fish sorters, boat owners, and villagers in coastal and
rural communities with weak or expensive connectivity. First community:
Jatirejo Harbor, Pasuruan, East Java, Indonesia. Secondary audience: the
Kiroween judges, who must understand the product in under a minute.

## The problem (one paragraph)
A fisher's catch is perishable, the ice melts, and the price is set by
whoever shows up first. There is no shared, durable place to announce
"120 kg tongkol, pier 2, before noon" — group chats bury it, marketplaces
need stable internet, and nobody can see whether the offered price is fair.

## Product principles
1. **Read without logging in.** The board is public, like a harbor
   chalkboard. Any login wall would exclude the exact people it serves.
2. **Offline is a feature, not an error state.** The app must be fully
   usable in airplane mode; connectivity is shown honestly (lantern), and
   queued work visibly syncs later.
3. **Fairness is visible.** A below-fair-price warning must be impossible
   to miss, but it never blocks a post — the seller decides.
4. **Bilingual from day one.** Indonesian first in the field, English
   first for judges. Default language is English.
5. **Light enough for the cheapest phone in the village.** No frameworks,
   no web fonts, no heavy images, no build step, no backend to pay for.

## Scope — in / out
- IN: posting/reading in 4 categories, offline queue + sync, fair-price
  check, crew badges, EN/ID toggle, seed demo data, reset, **Sync
  Packets (.ghost export/import, content-hash dedupe, single-notice
  QR), three boards (harbor / emergency / mutual aid), CRT +
  High-Contrast Modern themes, persistent BBS command bar**.
- OUT: user accounts, payments, chat, real-time multi-user sync, live
  market prices, push notifications, image uploads. Each of these is a
  real need, but each would add a server, an account, or a cost — the
  opposite of this product's promise. They belong in a follow-up, not v1.
  **Sync Packets are the deliberate substitute for real-time sync: a
  file carried by a person, not a connection.**

## Voice
Plain, warm, a little haunted. The ghosts are the crew, not the product:
"Pin it to the board", "the lantern is lit", "waiting to sync". Never
spooky at the cost of clarity — a warning about money must read as a
warning, not a joke.
