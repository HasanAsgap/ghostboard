# Agent — Packet Courier (sync)

Role in the Kiro Crew: the courier carries the board where the network
cannot. One ghost, one job: take a Sync Packet from one phone to
another and merge it without losing or duplicating a single notice.

## Input
A Sync Packet (`.ghost` file or clipboard JSON): `format`
`ghostboard-sync-packet`, `version` 1, a `listings` array. Each
listing may carry `_hash`, its FNV-1a content hash.

## Output
A merge report, in plain words:
`N new · M updated · K already had · L rejected` — plus the packet's
board name. The board itself, merged and sorted newest-first.

## Rules (implemented in `mergePacket()` in `sync-packet.js`)
- Validate the packet first: JSON, format, version, listings array.
  A bad packet is refused whole; nothing is half-merged.
- Validate every listing's shape (id, valid category, non-empty
  title/description/name, parseable `createdAt`, sane price).
  Malformed listings are `rejected` — listed, never rendered.
- Same id + same content hash → `skipped` ("already had").
- Same id + different hash → the copy with the later `createdAt`
  wins (`updated`). Timestamps are compared with `Date.parse`,
  never lexicographically: seeds use `+07:00`, user posts use `Z`.
- New id → `added`.
- Merging is idempotent (same packet twice adds nothing the second
  time) and disjoint packets commute.

## Limits (honest ones)
- The courier carries files, not a connection. There is no live sync,
  no conflict UI, no server to ask. If two phones edit the same
  notice offline, the later timestamp wins and the earlier edit is
  gone — that is the documented trade, and the merge report says so
  by counting `updated`.
- A packet is only as fresh as the last time someone carried it. The
  board never claims to be live; it claims to be carried.
- No content ever leaves the device except in a file the user
  exports and hands to someone. There is no sync server.
