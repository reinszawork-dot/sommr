@AGENTS.md

# SOMMR — notes for Claude

SOMMR is a South African summer lifestyle and discovery app (Next.js 16, React 19, Tailwind 4, PostgreSQL). Start with `README.md` for features, setup, deployment and what still needs API keys.

## Commands
- `npm run dev` — dev server on http://localhost:3000. Without `DATABASE_URL` it uses an embedded PGlite database in `.data/` (migrated and seeded automatically).
- `npm test` — Vitest unit + integration tests (37). `npm run typecheck`. `npm run build` — production build (runs `scripts/predeploy.ts` first; it only touches the database on Vercel production deploys or with `RUN_MIGRATIONS=true`).
- End-to-end smoke test against a running server: `BASE_URL=http://localhost:3000 node tests/e2e/smoke.mjs` (the server needs `ADMIN_EMAILS=e2e-admin@sommr.test`). Sign-ups are rate-limited to 8/hour per IP — clear the `auth_attempts` table between repeated runs.

## Where things are
- Pages: `src/app/(app)` (signed-in), `(auth)`, `(focus)/onboarding`, `(admin)/admin`; JSON routes in `src/app/api`.
- Server code (never imported by the browser): `src/server` — `db.ts` + `sql.ts` (tagged-template SQL, always parameterised), `auth.ts`, `env.ts` (all configuration), `services/`, `places/` (OpenStreetMap), `events/` (providers + importer), `actions/` (Server Actions).
- Shared logic: `src/lib` (South African time helpers in `time.ts` — always use these, never raw `Date` maths for days/weeks).
- Database schema: `migrations/*.sql` — add a new numbered file for changes; never edit an applied migration.
- Motion system: see the "Motion" section in `README.md` (`data-reveal`, `<WordReveal>`, `<Float>`, `data-tilt`, `data-magnetic`, `Segmented`, `useConfirm()`).

## Rules for this project
- **Never invent data.** No sample events, places or listings shown as real. Missing integrations get a clear empty state and a note in the README.
- Secrets stay server-side in `src/server/env.ts`; document new settings in `.env.example`.
- Keep the design language (chosen by the owner, 15 Dec 2026, replacing "Pink tide"): "Tropical summer". Palette: Teal Green `#006d6f` (`--color-sea-deep`), Turquoise `#3dbca8` (`--color-sea`), Sunshine Yellow `#ffc857` (`--color-lemon`), Coral `#ff6f61` (`--color-coral`/`--color-sun`) and Tropical Pink `#ff4d8d` (`--color-pink`) on cream paper (`#fff7ea`), with very deep teal text (`#04302f`). Bright coral and pink never carry text: use `--color-coral-deep`/`--color-brick` for coral words and `--color-pink-deep` under cream text; link text is `--color-sea-ink`. No yellow or sand tints for panels or the active nav item: those are pale turquoise (`--color-sand`, `--color-sea-soft`). The page has a faint pattern of coconuts, palms, waves and suns (`public/art/kit/pattern.svg`) and a drifting neon pink and blue glow (`body::before`, capped at 45% so text keeps 4.5:1). Banners (`<SunsetScene scene>`, `.sunset`) are real licensed photos, one per menu page (What's On festival at dusk, Challenges golden surf, Day plans sunset picnic, Profile penguins, Explore Camps Bay palm), under a turquoise-yellow-pink wash, with the title on a torn sheet of poster paper (`.poster-sheet`) and a band of small suns, palms, coconuts, waves and surfboards along the foot (`.tribal-band`, `public/art/kit/tribal.svg`). Never draw people, stages or scenes: the owner rejected drawn scenes. Headlines are Luckiest Guy (`.display`); banner headlines (`.display-poster`) run deep coral to deep pink with a turquoise shadow, and swap one O for a sun, I for a palm, M for a wave (`<PosterGlyph>`, `glyphs` on `<WordReveal>`). Labels, buttons and dates use Londrina Solid (`.hand`). Event cards are tickets with a tear line and a coloured date stub (`.ticket`). Regenerate the art kit with `node scripts/make-poster-kit.mjs`. Photos only from licensed sources (Unsplash License), never Pinterest. Don't highlight a single word in a headline. Respect `prefers-reduced-motion`. The logo stays as is (`src/lib/brand.ts`).
- Check accessibility (WCAG AA) and the phone layout for UI changes.
- Times are South African (SAST, UTC+2).

## Owner's notes
SOMMR notes live in their own Obsidian vault at `C:\Users\RENGE\Downloads\NextWave\SOMMR` (not the NextWave vault). Read `SOMMR.md` there first, and when you finish add a log entry as `Logs/SOMMR log YYYY-MM-DD.md`.
