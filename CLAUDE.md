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
- Keep the design language (chosen by the owner, 14 Dec 2026, replacing the earlier white-and-black look): "Pink tide": pink leads, fading to golden orange over a blue sea. Cream page (#fff6ec) with plum ink (#3b0f2e / #6d1d55); the landing page opens on the drawn Table Mountain (`public/art/cape-town.svg`) with a deep pink Shrikhand headline with an orange and blue shadow (`.display.retro`, landing page only, one line on laptops), above two sunset photos; page headers sit on the sunset gradient (pink at the top to golden orange at the bottom) with a different drawing for every menu page (`<SunsetScene scene>`, SVGs in `public/art/scenes`): What's On beach party (DJ set, crowd, two palms, words centred), Day plans kombi, Challenges surfer, My Summer beach huts, Profile penguins, Explore lighthouse; weekend pages keep the striped sun and palms, with Table Mountain for Cape Town only. Never reuse one drawing across menu pages; big headlines on the sunset are Schibsted Grotesk ExtraBold in cream with a plum outline and small offset shadow (`.display-sunset`); Pacifico (`.script`) only for short accent phrases; pill buttons (deep pink `#d61f69` with cream text, or cream with plum text); cream event cards with lemon date blocks; lemon for dates and "free"; plum is for type, outlines and drawings only, never a filled button or chip (the owner finds it too deep): selected filters are sea blue `--color-sea-deep`, map clusters deep pink; sea blue (`--color-sea*`) for water, links, selected filters, focus rings and cool tints, never for main buttons. Section dividers are three waves, pink, orange and blue (`.wave-rule`); the landing sign-up panel is a drawn sunset over the sea (`.sunset-sea`). The logo is the badge the owner picked (orange sun with rays, three blue waves getting lighter, pale pink circle) and SOMER in wide letters (`src/lib/brand.ts`, `src/components/ui/Logo.tsx`); regenerate icons with `npx tsx scripts/make-brand-art.ts`. Bright pink `#ff4f8f` is too light under cream text, so it stays decorative. Don't highlight a single word in a headline. Real South African photos. Respect `prefers-reduced-motion`.
- Check accessibility (WCAG AA) and the phone layout for UI changes.
- Times are South African (SAST, UTC+2).

## Owner's notes
If the Obsidian "Claude Brain" vault is available (see the owner's user-level `CLAUDE.md`), read `Projects/SOMMR.md` there and add a log entry when you finish.
