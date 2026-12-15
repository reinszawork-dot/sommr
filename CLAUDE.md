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
- Keep the design language (chosen by the owner, 15 Dec 2026, replacing "Tropical summer"): "Somer festival poster", a retro beach-club and Ibiza flyer look printed on cream paper. Palette: Deep Teal `#006d6f` (`--color-sea-deep`), Turquoise `#3dbca8` (`--color-sea`), Sunshine Yellow `#ffc857` (`--color-lemon`), Coral `#ff6f61` (`--color-coral`), Tropical Pink `#ff4d8d` (`--color-pink`), Warm Cream `#fff4df` (`--color-cream`), plus jungle greens (`--color-jungle`, `--color-jungle-deep`) and very deep teal text (`#04302f`). Bright pink never carries text: use `--color-pink-deep` under cream words. No purple or blue gradients, no glassmorphism, no bento grids. Fonts: Knewave for headlines (`.display`; banners `.display-poster`, on cream `.display-print`), Anton for labels, buttons and dates (`.hand`), Mr Dafoe for the script line (`.script`), Schibsted Grotesk for body. Since 15 Dec 2026 the main pages use painted art (`public/art/painted/*.webp`): the home hero, event tickets (`PaintedTicket.tsx`), the event poster and the page banners (`PageHeader paint`). Other drawings come from the screen-printed SVG kit in `src/components/brand/Art.tsx` (Palm, Hibiscus, Sun, CurlWave, WaveBand, Surfboard, Camper, DiscoBall, Protea, Braai, TableMountain, Stamp, Sparkle, Swash): objects only, never people or scenes with people. Navigation is a top masthead (`SiteHeader`) on desktop and a teal scalloped bottom bar on phones. Each menu page has its own poster banner (`PageHeader scene`, drawn by `<SunsetScene>`): a solid colour with halftone dots, the page's drawing and a wave foot. Events are festival tickets with notches, a tear line, a coloured stub and a barcode (`.ticket`, colourway per event in `EventCard.tsx`); the event page is a poster with a booking ticket. Home (`Welcome.tsx`) is a painted coral hero with the Anton SOMER wordmark (letters drop on first load), painted tickets and an "All of summer" band. Photos only from licensed sources (Unsplash License), never tinted, never Pinterest. Don't highlight a single word in a headline. Respect `prefers-reduced-motion` (all art motion sits under `no-preference`). The logo (pink striped sun over two waves, 15 Dec 2026) lives in `src/lib/brand.ts`; don't change it without the owner.
- Check accessibility (WCAG AA) and the phone layout for UI changes.
- Times are South African (SAST, UTC+2).

## Owner's notes
SOMMR notes live in their own Obsidian vault at `C:\Users\RENGE\Downloads\NextWave\SOMMR` (not the NextWave vault). Read `SOMMR.md` there first, and when you finish add a log entry as `Logs/SOMMR log YYYY-MM-DD.md`.
