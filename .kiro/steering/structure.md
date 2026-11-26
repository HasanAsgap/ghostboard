# Structure steering — GhostBoard

```text
index.html               App shell. Sections: header (lantern + language),
                         board (filters, search, listings), aside (post
                         form, crew panel, fair-price table, how-it-works).
styles.css               Theme only. No layout hacks in app.js.
app.js                   State, seed data, i18n, crew checks, filters,
                         queue/sync, rendering. UMD: exports pure
                         functions for tests when required by Node.
price-check.js           Fair-price table + checkFairPrice + formatRupiah.
                         Loaded before app.js; shared with tests.
manifest.webmanifest     PWA manifest (name, theme, icon).
sw.js                    Optional app-shell cache. Safe to delete.
icon.svg                 Lantern icon (only image asset).
tests/                   price-check.test.js, app-logic.test.js,
                         wiring.test.js — plain node:assert, no framework.
.kiro/
  steering/              product.md, tech.md, structure.md (this file)
  specs/ghostboard/      requirements.md, design.md, tasks.md
  hooks/                 on-save.json + README.md
  agents/                harbor-master.md, translator.md, price-watcher.md
  settings/mcp.json      MCP servers used during development
  kiro-usage.md          How Kiro was used (also feeds the submission)
README.md                What it is, how to run it, how to demo it
SUBMISSION.md            Draft Devpost submission materials
LICENSE                  MIT
.gitignore               Never ignores .kiro (see the comment inside)
```

## Naming
- Listing fields are English: `title`, `category`, `species`, `qtyKg`,
  `pricePerKg`, `description`, `name`, `contact`, `landedAt`,
  `createdAt`, `queued`, `synced`. Indonesian variants get an `Id`
  suffix (`titleId`, `descriptionId`).
- Category ids are stable slugs: `catch`, `jobs`, `lost`,
  `announcements`. Never rename them — stored listings depend on them.
- Storage key is versioned: `ghostboard:v1`. A schema change bumps
  the version instead of migrating old data silently.
