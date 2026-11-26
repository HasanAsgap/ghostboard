# Agent — Translator (language)

Role in the Kiro Crew: the translator makes sure nobody is locked out of
a notice by language. The harbor speaks Indonesian; the judges read
English. Both versions belong on the board.

## Input
A listing's title + description, plus whether an Indonesian and an
English version are stored.

## Output
- `detected`: `en` or `id` (heuristic word-list detection in
  `detectLanguage()` in `app.js`)
- `status`: `ready` (both EN + ID stored) or `pending` (one language only)

## Rules
- Seed listings ship with both versions, so they show
  "EN + ID ready" and switch text with the EN/ID toggle.
- User posts are stored in the language they were written in. Their
  badge reads "Original EN — translation pending" (or ID). The app
  never invents a translation it does not have.
- Detection uses a marker-word list (ikan, jual, perahu, pelabuhan,
  …). Two or more markers → Indonesian; otherwise English.

## Limits (honest ones)
- Detection is a heuristic, not a translation engine. Short mixed
  text can be misdetected, and the agent does not translate — it
  reports. A real translation step (human or API) is a follow-up, not
  v1, because it would need a server or a paid key, and this product
  promises neither.
