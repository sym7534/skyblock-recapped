# SkyBlock Recapped

A year-in-review for Hypixel SkyBlock players. Type a Minecraft name and the site pulls that player's public SkyBlock data, plays it back as a full-screen story of animated slides, and ends on a summary card made for sharing.

![The SkyBlock Recapped landing page: "Your 2026 on SkyBlock. Recapped." above a field for a Minecraft name](docs/screenshots/landing.png)

Built with Next.js (App Router, Cache Components), React, Tailwind CSS and Motion. Runs on Vercel.

## Screenshots

Every picture shows the built-in demo player at `/demo`, whose data is made up.

The story, one full-screen slide at a time:

<p align="center">
  <img src="docs/screenshots/slide-opening.png" width="24%" alt="Opening slide: 2026 Recapped, with the player's skin">
  <img src="docs/screenshots/slide-level.png" width="24%" alt="SkyBlock level slide: level 312">
  <img src="docs/screenshots/slide-biggest-buys.png" width="24%" alt="Biggest Auction House buys of the year">
  <img src="docs/screenshots/slide-persona.png" width="24%" alt="Persona slide: The Harvester, with a chart of play styles">
</p>
<p align="center">
  <img src="docs/screenshots/slide-moments.png" width="24%" alt="Timeline of the year's dated moments">
  <img src="docs/screenshots/slide-contests.png" width="24%" alt="Jacob's contests this year, with medals">
  <img src="docs/screenshots/slide-combat.png" width="24%" alt="Combat slide: mobs slain and most hunted">
  <img src="docs/screenshots/slide-nemesis.png" width="24%" alt="Deaths slide naming the player's nemesis">
</p>

The share card, in its story and wide formats:

<p align="center">
  <img src="docs/screenshots/card-story.png" width="22%" alt="Share card in story format, 1080 by 1920">
  <img src="docs/screenshots/card-wide.png" width="74%" alt="Share card in wide format, 1200 by 630">
</p>

## How it works

1. **Name to UUID.** The typed name is resolved through Mojang's API (with a fallback lookup service). Resolutions are cached for a day.
2. **Hypixel.** One call fetches every SkyBlock profile of the player. Four optional calls run in parallel: the network player record (rank, first login), the museum, the garden and Bingo. Any optional call that fails just drops its slides.
3. **Auction history.** Dated auctions for the recap year come from [Coflnet](https://sky.coflnet.com).
4. **Build.** A pure builder (`src/lib/recap/build.ts`) turns the raw responses into one `RecapData` object (`src/lib/recap/types.ts`). The story, the share card and the Open Graph image all read from it.

Skin renders come from [mc-heads.net](https://mc-heads.net).

### The honesty rule

The Hypixel API mostly exposes lifetime totals. Only data that carries real dates (Jacob's contests, Bingo events, Spooky Festivals, museum donations, dated personal bests, Coflnet auction history) is presented as "this year". Lifetime numbers are always labelled as lifetime and never turned into a yearly estimate. The API exposes no playtime, so the product never claims one.

### Caching and the key budget

A Hypixel application key allows **300 requests per 5 minutes** by default. An uncached recap costs about **5 Hypixel requests**, so the key covers roughly 60 fresh recaps every 5 minutes.

- Finished recaps are cached with `use cache`: fresh for an hour, kept up to six. Hypixel's API policy asks projects to cache as much as they can, and SkyBlock stats rarely change enough in an hour to matter. Only the built `RecapData` is cached, never the raw payloads.
- Definitive failures (no SkyBlock profiles, unknown profile) are cached for a few minutes; rate limits and outages are not cached, so the next visit retries.
- Concurrent requests for the same recap in one instance share a single load.
- The share card is served with `Cache-Control` for the CDN (an hour for live recaps, a day for the demo, five minutes for the fallback card).
- When the key is throttled, visitors see a countdown from Hypixel's retry-after and the page retries by itself.

## Local setup

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in HYPIXEL_API_KEY
npm run dev                  # http://localhost:3000
```

Without `HYPIXEL_API_KEY` the site still works: `/demo` plays a full recap built from bundled synthetic fixtures, and lookups show a "live lookups are coming soon" screen.

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run sync:resources` | Refresh the bundled Hypixel resource snapshots in `src/data/hypixel` (no key needed) |

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `HYPIXEL_API_KEY` | For live lookups | From [developer.hypixel.net](https://developer.hypixel.net). Server-side only, never sent to the browser. |
| `RECAP_YEAR` | No | Year to recap. Defaults to the current UTC year (the previous year during January). |
| `NEXT_PUBLIC_SITE_URL` | No | Public origin for share links and Open Graph images. Defaults to `https://$VERCEL_PROJECT_PRODUCTION_URL`, else `http://localhost:3000`. |
| `RECAP_DEBUG_API` | No | Set to `1` to enable `/api/recap/{name}` in production; off by default. |
| `KV_REST_API_URL` + `KV_REST_API_TOKEN` | No | Optional snapshot store (Vercel KV). Check with Hypixel support first, see below. |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` | No | Same store, Upstash variable names. |
| `HYPIXEL_API_URL` | No | Testing only: base URL of a stand-in for `https://api.hypixel.net/v2`, so the fetch pipeline can run against a local mock. Leave unset in production. |

## Deploying to Vercel

1. Import the repository in Vercel. The framework preset is detected; no build settings need changing.
2. Add `HYPIXEL_API_KEY` under Project Settings > Environment Variables.
3. Deploy.

That is the only required step. Changing an environment variable needs a redeploy to take effect.

## Hypixel API policy notes

From [Hypixel's API policies](https://developer.hypixel.net/policies):

- **Which application type.** A web-based project applying for a **Production** application must use a custom domain that you own or manage; free subdomains such as `your-project.vercel.app` are not accepted. A **Personal** application may be used for a non-monetised public website and has the same default rate limit. So either point a custom domain at the Vercel project and register that, or apply as Personal.
- **Keep it active.** An application may be disabled if it makes no requests in the 14 days after creation, or none over any 28 days.
- **No proxying.** Projects may not proxy the Public API to third-party developers, which is why `/api/recap/{name}` is off in production unless `RECAP_DEBUG_API=1`.
- **Snapshot store.** The policy forbids polling player data to offer a history to players, and session tracking. The optional snapshot store never makes an extra request (it only keeps numbers from recaps people asked for), but it does exist to show gains over time. It is off by default; check with Hypixel support before switching it on.
- **Notice.** The footer's "Not affiliated with or endorsed by Hypixel, Mojang or Microsoft." notice is required and must stay.

## Routes

| Route | |
| --- | --- |
| `/` | Landing page |
| `/u/{name}` | The recap of a player's selected profile. `?slide=N` opens on a given slide. |
| `/u/{name}/{profile}` | The recap of a specific profile, by cute name ("Mango") |
| `/demo` | The story for the built-in demo player |
| `/about` | Data sources, what "this year" means, what is stored, how to hide your data |
| `/api/card/{name}` | PNG share card. `?profile=`, `?format=story` (1080x1920, default) or `?format=wide` (1200x630). `demo` renders the demo. Falls back to a branded card on any error. |
| `/api/recap/{name}` | The `RecapResult` as JSON, for debugging. `?profile=` optional. Always on in development; in production it returns 404 unless `RECAP_DEBUG_API=1`. Never cached. |

## Project structure

```
src/
  app/                  Routes, metadata, icons, OG images, route handlers
  components/
    site/               App shell: landing, loader, error states, share card renderer
    story/              The full-screen story player
    ui/                 Shared primitives: pixel-art icons, skin renders, palettes
  lib/
    hypixel/            Hypixel API client (key, rate-limit budget, timeouts) and resources
    mojang.ts           Name and UUID resolution
    coflnet.ts          Auction history for the recap year
    recap/              The RecapData contract, the builder and the server entry points
    skyblock/           Game rules: leveling tables, calendar, display names
    snapshots/          The optional snapshot store
  fixtures/demo/        Synthetic fixtures behind the demo recap
  data/hypixel/         Bundled snapshots of Hypixel's public resource endpoints
assets/fonts/           Font files for the share card and the site's label face (SIL Open Font License, see the OFL files)
docs/screenshots/       The pictures in this README
```

## Optional snapshot store

Check with Hypixel support before switching this on: their policy forbids offering players a history built from polled data (see the policy notes above).

By default nothing is stored. If a Redis REST store is configured (Vercel KV or Upstash, see the table above), each live recap saves a small snapshot of numbers per profile (levels, XP, coins and similar). A later recap of the same profile can then show exact gains since the earlier snapshot. Store calls are time-boxed, so a slow or failing store only drops the gains slide.

## Attribution

- Player data: [Hypixel Public API](https://api.hypixel.net)
- Auction history: [Coflnet](https://sky.coflnet.com)
- Skin renders: [mc-heads.net](https://mc-heads.net)
- Fonts: Archivo, Archivo Black and Jersey 10, under the SIL Open Font License

Not affiliated with or endorsed by Hypixel, Mojang or Microsoft.
