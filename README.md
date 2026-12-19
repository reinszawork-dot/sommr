# Somer — Make this summer count ☀️

Somer is a South African summer lifestyle and discovery app. It helps people find beaches, braai spots, markets and what's on near them, take on a small summer challenge every day, keep a bucket list and save their best summer memories.

It's a complete web app: accounts, a real database, an interactive map with real places, automatic event imports, daily challenges, photo memories and an admin dashboard. It works on phones (bottom navigation) and desktops (sidebar).

---

## What's inside

| Section | What it does |
| --- | --- |
| **Home** | Personal greeting, live weather and tonight's sunset for your location, summer countdown (1 December → end of February), today's and this week's challenge, points and streak, bucket-list progress, events in the next three weeks, places around you and ideas matched to your interests. |
| **Explore** | Interactive map of real places across South Africa: beaches, restaurants, braai spots, bars & beer, coffee shops, markets, festivals, scenic spots, outdoors and entertainment. Search any town or suburb, filter by category, "near me", tap a place for hours, website, phone, **directions** (Google Maps, Waze, Apple Maps), save it, mark it visited, or add it to your bucket list. Every kind of place has its own summer colour and icon, with a tap-to-hide key. **Moods** (Sundowners with friends, Braai day, Lazy beach day, Coffee & markets, Kids day out, Night out) filter the map and have their own pages at `/moods/<slug>`. |
| **Day plans** | Build a day on the map. Start with one sentence ("A lazy beach day on Sat 19 Dec around Muizenberg, starting at 08:00, with up to 15 min between stops") and fill it with real nearby places, or start on an empty map. Tap a place, an event that day or any empty spot (a dropped pin) to add it where it fits best. Lock a stop so its time and place stay put, swap one for another nearby, reshuffle the unlocked ones, drag to reorder, undo; times adjust by themselves (`src/lib/planner.ts`). Stops are joined along real roads (`/api/route-leg`). "Add to plan" on every place and event page finds the best gap in a plan. Share it on WhatsApp (with its own link-preview card); friends can open it without an account, tap "I'm in" or copy it to their own plans. `/plans`, `/plans/new`, `/plans/<id>` (public by link, not indexed). |
| **What's On?** | Events for Johannesburg, Cape Town, Pretoria and Durban (and anywhere near a listed town), filtered by city, date, type, price and distance, as a list or a map. Event pages have tickets, add-to-calendar (.ics), share, directions and a "listed by … checked … ago" source line. |
| **Challenges** | A daily and a weekly challenge picked for your city (no beach challenges inland), the month and your interests — mostly free. Swap up to twice. Points, streaks, 16 badges and a history. |
| **My Summer** | A timeline of memories (photos + notes), completed challenges, visited places and ticked-off bucket-list items; the bucket list with a sun-arc progress visual and suggestions; and everything you've saved. |
| **Profile** | Name, city or shared location, interests, password, sign out, delete account. |
| **Admin** | Overview and configuration health, **Insights** (daily visitors, visitor → sign-up → onboarded funnel, weekly active members, top events by ticket clicks, referrers, pages, devices), event sources and import history, events (create, correct, feature, hide), places, challenges, categories (including the OpenStreetMap tags each map category imports), featured picks, member submissions (approve/reject) and users. |

### Honest data, by design

- **Places** come from **OpenStreetMap** (free, open data — © OpenStreetMap contributors) via the Overpass API, cached per map area for 14 days. Areas already downloaded show at once and refresh in the background; a failed download is retried after 30 minutes, not on every visit. Nothing is invented; places without a name are skipped.
- **Events** come only from configured sources — **Ticketmaster**, **Quicket**, **iCalendar feeds**, **web pages with schema.org event data** — or from admins and approved member suggestions. There is no sample or placeholder event data anywhere.
- **Finished events are never shown as current**: every query filters by end time (or start + 6 hours), and the daily import also archives them. Events removed from a complete feed are archived; cancellations are flagged.
- **Admin corrections stick**: if an admin edits an imported event or place, those fields are locked against future imports.
- Member suggestions are **hidden until an admin approves them**.

---

## Status: what works now, and what needs credentials

Everything below was built and tested (see *Testing*). Some parts need accounts or keys that only you can create:

| Feature | Status |
| --- | --- |
| Accounts, onboarding, dashboard, challenges, bucket list, memories, profile, admin | ✅ Works with any PostgreSQL database |
| Map tiles | ✅ OpenFreeMap — free, no key |
| Places | ✅ OpenStreetMap via Overpass — free, no key. Tested here on real Cape Town data (via the Nominatim fallback, because this build environment couldn't reach Overpass) |
| Location search & venue geocoding | ✅ OpenStreetMap Nominatim — free, no key, rate-limited to 1 request/second |
| Road routes between plan stops | ✅ Geoapify when `GEOAPIFY_API_KEY` is set, else the public OpenStreetMap routing server (one request a second, set `ROUTING_URL` to change it). When neither answers, plans show a straight line and an estimated time. |
| Weather | ✅ Open-Meteo — free, no key. *Free tier is for non-commercial use; a commercial launch needs their paid plan.* |
| **Ticketmaster events** | 🔑 Needs `TICKETMASTER_API_KEY` (free). The importer is built and was tested against the live API (it correctly reports a rejected key). Ticketmaster's Discovery API has **limited South African coverage**, so expect few events from it. |
| **Quicket events** | 🔑 Needs `QUICKET_API_KEY` from [developer.quicket.co.za](https://developer.quicket.co.za). Mapped to Quicket's documented `GET /api/events` format and tested against the live endpoint without a key (401). Field mapping should be checked against real responses once you have a key. |
| iCal / schema.org sources | ✅ Add any trusted feed or page URL in **Admin → Imports** (no key) |
| Daily automatic imports | 🔑 Needs `CRON_SECRET` on Vercel (see `vercel.json`) |
| Password-reset emails | 🔑 Needs `RESEND_API_KEY`. Without it, development prints the link to the server log; production tells the user email isn't set up |
| Photo storage | ✅ In Postgres by default; optional private Supabase Storage bucket |

> **Getting events on day one:** other South African ticketing sites (Computicket, Howler, Webtickets) don't offer open public APIs. Ask venues and organisers for iCal feeds, add event pages that publish schema.org data in **Admin → Imports**, or use **Admin → Events → Add event → Import details from an event page** to pre-fill a form from a single listing.

---

## Run it locally

Requires **Node.js 20.9+**.

```bash
cd sommr
npm install
cp .env.example .env.local     # optional for local development
npm run dev                    # http://localhost:3000
```

With no `DATABASE_URL`, development uses an embedded PostgreSQL (**PGlite**) stored in `sommr/.data/` — migrations and seed data are applied automatically. To make yourself an admin, set `ADMIN_EMAILS=you@example.com` before signing up, or run `npm run make-admin -- you@example.com`.

To use a real PostgreSQL locally instead, set `DATABASE_URL` and run `npm run db:setup`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit + integration tests (Vitest, uses a temporary embedded database) |
| `npm run typecheck` | TypeScript check |
| `npm run db:setup` | Apply migrations and seed categories, challenges and event sources (safe to re-run) |
| `npm run import:events` | Run every enabled event source now |
| `npm run make-admin -- email` | Give an existing account admin access |

---

## Deploy on Vercel (free to start)

Production deploys set up the database themselves: before each build, `scripts/predeploy.ts` applies migrations and seeds default data (safe to repeat). No command line needed.

1. **Merge SOMMR into `main`** (or set the Vercel project's production branch to the SOMMR branch).
2. **Vercel → Add New → Project →** import `nextwave-digital` and set **Root Directory** to `sommr`. Vercel detects Next.js. Leave the build command as is.
3. **Database:** in the new project open **Storage → Connect Database** and add **Neon** (recommended — free, doesn't pause) or **Supabase**. Vercel adds the connection string (`DATABASE_URL` or `POSTGRES_URL`) automatically. Prefer your own? Paste any Postgres URL as `DATABASE_URL`.
4. **Environment variables** (Settings → Environment Variables):
   - `ADMIN_EMAILS` — your email, so your account becomes admin when you sign up
   - `CRON_SECRET` — any long random string (e.g. PowerShell: `[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')`)
   - optional: `QUICKET_API_KEY`, `TICKETMASTER_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `NOMINATIM_EMAIL`
   - `APP_URL` — the public address, `https://mysomer.co.za`. It drives canonical links, the sitemap, link previews and email links, and turns on the permanent redirect from `sommr.vercel.app` (everything except `/api/*`, so agents and cron keep working on the old address).
5. **Deploy** (or *Redeploy* after adding the database). The build log shows `predeploy: database ready`.
6. Sign up with your admin email and check **Admin → Overview → Configuration**.

The daily event import runs at 03:17 UTC (05:17 SAST) via Vercel Cron (`vercel.json`); admins can also run it from **Admin → Imports**. Every push to the production branch redeploys.

> **Plans:** Vercel's free Hobby plan is for personal, non-commercial projects; a commercial launch needs Vercel Pro. Open-Meteo's free weather tier is also non-commercial.

To run migrations by hand instead (for example against Supabase from your computer): `DATABASE_URL="postgres://…" npm run db:setup`.

Photos stay in the database by default. To use Supabase Storage instead, create a **private** bucket named `sommr-media`, then set `STORAGE_DRIVER=supabase`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

---

## How it's built

- **Next.js 16** (App Router, React 19, Server Components and Server Actions) with **TypeScript** and **Tailwind CSS 4**; **Framer Motion** (`motion`) for layout animations.
- **PostgreSQL** through `pg`, with a tiny injection-safe SQL builder (`src/server/sql.ts`) and plain SQL migrations (`migrations/`). PGlite for zero-setup development and tests.
- **MapLibre GL** with **OpenFreeMap** vector tiles, restyled to SOMMR's light, soft-blue palette.
- SOMER uses Coastal Summer, Golden Hour and Tropical Escape. Shared tokens and controls live in src/app/globals.css. The six covers use SummerDeck.module.css and section compositions use summer.css. Use Schibsted Grotesk for reading and controls, Anton for poster type and Knewave for brush lettering. Check both motion preferences.
- **Photography:** curated, verified photos from Unsplash under the Unsplash License, bundled in `public/photos` (see `src/lib/photos.ts`). Photos of Camps Bay, Clifton, Muizenberg, Boulders Beach, Durban, Cape Town, Johannesburg and Blyde River Canyon are labelled with their real locations; the rest are used as generic summer imagery.

### Motion

Motion follows one vocabulary (tokens in `src/app/globals.css`): entrances ease out, ambient motion eases in-out, interactive returns use a gentle spring, and only `transform`/`opacity`/`filter` animate. Everything respects *prefers-reduced-motion*.

| Effect | How to use it |
| --- | --- |
| Page transitions | Automatic via React `<ViewTransition>` in `Page` (`src/components/shell/AppShell.tsx`). Add `transitionTypes={['nav-forward']}` / `['nav-back']` to links into and out of detail pages. Shared elements morph with `<ViewTransition name=… share="morph">`. |
| Navigation feedback | `NavProgress` (slim top bar) — the current page stays visible while the next one loads. |
| Scroll reveals | Add `data-reveal` (or `="fade"`, `"scale"`, `"image"`) and stagger with `style={{ '--i': n }}`. Handled by one IntersectionObserver in `MotionEffects`. Put it on a wrapper, not on an element that also lifts on hover. |
| Headlines | `<WordReveal>` (word-by-word, on load) or `<WordReveal trigger="scroll">`. |
| Floating | `<Float>` — gentle drift with a breathing shadow. Use one or two per screen. |
| Cinematic scroll | `.parallax` (photo drifts as it crosses the screen; `--depth`, default 6%; wrap the photo in an oversized box), `.parallax-hero` (drifts with the first screen of scroll), `.hero-tile` (unmasks on load, stagger with `--i`), `.wave-rule` dividers draw in on their own. Native scroll-driven animations: no JS, still layout where unsupported or reduced motion. |
| Hover | `data-tilt` (+ `data-tilt-glare`) for photo cards, `data-magnetic` for primary buttons, `icon-wiggle` / `icon-spin` / `icon-nudge` on icons inside a `.group`. Fine pointers only. |
| Layout & presence | Framer Motion (`motion`, lazily loaded `m` components) for sliding indicators (`Segmented`, navigation), toasts, the confirm dialog (`useConfirm()`), dropdowns and the bucket list. |

### Security and privacy

- Passwords hashed with **scrypt** (N=2¹⁵); sessions are random tokens stored only as SHA-256 hashes, in `httpOnly`, `SameSite=Lax`, `Secure` (in production) cookies.
- Rate limiting on sign-in, sign-up, password resets, submissions and third-party API proxies (database-backed, works across serverless instances).
- Server Actions get Next.js's built-in origin checks; every page, action and API route verifies the session on the server (`src/proxy.ts` only adds a fast redirect).
- **Public pages:** What's On, event pages, Explore, place pages, mood pages and shared day plans (`/plans/<id>`, read-only for anyone with the link, `noindex`) (and the read-only `/api/places`, `/api/places/:id`, `/api/geocode` and event calendar download) are open to visitors without an account, so shared links and search engines work. Visitors get a light guest frame (`GuestShell`); saving, "I've been" and the bucket list open a sign-up prompt (`useSignUpPrompt()`), and `?next=` carries them back to the page after sign-up and onboarding. Public APIs are rate-limited per IP for visitors. Everything else still needs sign-in.
- All API keys and secrets are server-only (`src/server/env.ts`); the browser never sees them.
- Admin-supplied URLs are fetched through an SSRF guard (public addresses only, limited redirects, size and time limits).
- Strict security headers and a Content-Security-Policy (`next.config.ts`).
- Uploaded photos are re-encoded on the server, which **removes EXIF data including GPS location**; photos are only ever served to their owner. Shared device locations are stored rounded to ~100 m. Account deletion removes everything.

### Search and link previews

- **Link previews** (WhatsApp, Facebook, X, iMessage): every event gets a 1200×630 card with its photo (or date), title, when, where and price in rand (`src/app/(app)/events/[id]/opengraph-image.tsx`, drawn by `src/server/og.tsx` and saved as a ~50 KB JPEG so WhatsApp shows it). Other pages use the Somer card (`src/app/opengraph-image.tsx`). Event photos are fetched through the SSRF guard; drafts and pending submissions never appear in a preview.
- **Google:** event pages carry schema.org `Event` data (`src/server/seo.ts`) in South African time (+02:00) with ZAR prices, so they can appear in Google's event listings. `/sitemap.xml` lists upcoming and recent events, places with something to read, and the public pages; `/robots.txt` keeps accounts, admin and APIs out and blocks preview deployments entirely.
- Previews and Google only see pages visitors can open without signing in. Links are built from `APP_URL` (`https://mysomer.co.za`; Vercel's production URL if unset). After deploying, add the sitemap in Google Search Console and test an event with the [Rich Results Test](https://search.google.com/test/rich-results).
- Fonts for the cards are in `src/assets/fonts` (Schibsted Grotesk regular and extra bold, SIL Open Font License). The cards use the summer look: white, black type, stickers, the wave and a line-drawn date block when an event has no photo. The site card uses the bundled Clifton photo.

### Visit statistics (Insights)

Two cookie-free trackers, both POPIA-friendly:

- **Somer's own log** (`analytics_events`, migration `006`) powers **Admin → Insights**. The browser sends page views and ticket, share, calendar and directions clicks to `/api/t`; saves are recorded on the server. Visitors are counted as `sha256(daily random salt + IP + browser)`; the salt is deleted after two days and no IP, browser string, query string or full referrer URL is stored. Signed-in members' rows carry their user id (for weekly active members) and are deleted with the account. Admins, bots, the admin area and browsers sending Do Not Track / Global Privacy Control are not counted. Rows older than ~13 months are pruned by the daily cron.
- **Vercel Web Analytics** (`@vercel/analytics`, production builds only, admin pages and query strings stripped). Turn it on once in **Vercel → your project → Analytics → Enable**; it adds countries, browsers and Web Vitals.
- **Vercel Speed Insights** (`@vercel/speed-insights`, same rules): real loading-speed scores (LCP, INP, CLS) from visitors' phones, per page. Turn it on once in **Vercel → your project → Speed Insights → Enable**.

### Project map

```
sommr/
  migrations/                 SQL schema
  scripts/                    migrate, seed, make-admin, import-events, copy-vendor
  src/app/(auth)/             sign in, sign up, password reset
  src/app/(focus)/onboarding  city + interests
  src/app/(app)/              home, explore, whats-on, challenges, my-summer, profile, places, events, submit
  src/app/(admin)/admin/      admin dashboard
  src/app/api/                places, geocode, media, calendar files, cron import
  src/components/             UI by feature (ui/, shell/, home/, explore/, events/, challenges/, summer/, admin/ …)
  src/lib/                    shared logic: time (SAST), season, sun times, cities, interests, achievements, photos
  src/server/                 database, auth, env, services, places (OSM), events (providers + importer), actions
  tests/                      Vitest unit/integration tests and an end-to-end smoke test
```

### Adding things

- **A new map category:** *Admin → Categories → Add a category*, with OpenStreetMap tag filters such as `amenity=ice_cream` or `leisure=swimming_pool|water_park`.
- **A new challenge:** *Admin → Challenges → Add challenge* (choose interests, cost, coastal-only and months).
- **A new event provider:** add a module in `src/server/events/providers/` that returns `ImportedEvent[]`, then add its `kind` to `fetchSource()` in `src/server/events/importer.ts` and to the `event_sources.kind` check in a new migration.

---

## Testing

```bash
npm test                         # 37 unit + integration tests
npm run build                    # production build with type checking
# End-to-end smoke test against a running server (production build recommended):
ADMIN_EMAILS=e2e-admin@sommr.test npm start &
BASE_URL=http://localhost:3000 node tests/e2e/smoke.mjs
```

The smoke test (16 checks) signs up real accounts, completes and swaps challenges, manages a bucket list, uploads a photo and confirms another user can't see it, loads the map, creates and approves events as an admin, checks members can't reach admin, verifies the phone layout has no sideways scroll and deletes an account. It creates clearly labelled `TEST` data, so run it against a development or staging database. Sign-ups are rate-limited to 8 per hour per IP; clear the `auth_attempts` table between repeated runs.

---

## Known limitations

- Ticketmaster's Discovery API has little South African inventory; Quicket and venue feeds will matter more.
- Recurring iCal events (`RRULE`) import only their first date.
- OpenStreetMap coverage varies by town; admins can add missing places, and fixing them on OpenStreetMap helps everyone.
- The public Overpass and Nominatim services are free community resources with fair-use limits. For heavy traffic, point `OVERPASS_URLS` / `NOMINATIM_URL` at a paid or self-hosted instance.
- English only for now.

### Quality checks

Use Node 24 and run `npm ci`. Run `npm run lint` for ESLint, including TypeScript, Next.js Core Web Vitals and React Hooks checks. Warnings fail the command. Run `npm run verify` to lint, generate route types, check TypeScript and run Vitest. Then run `npm run build` against a local environment without production migration flags.

GitHub Actions runs verification and a build for pull requests and pushes to main or codex branches. Vercel runs lint before the existing build and predeploy script. Keep production promotion under owner control.
