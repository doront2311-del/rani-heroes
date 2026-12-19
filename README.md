# הגיבורים של רני

Learning game for a 4-year-old on an Android tablet with a stylus. Static Next.js PWA; all data stays on the tablet (IndexedDB). See `docs/SPEC.md`, `docs/TASKS.md` and `CLAUDE.md`.

```
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # Vitest (pure logic, voice files)
pnpm build      # static export to out/ + precache list
pnpm e2e        # Playwright against out/
```
