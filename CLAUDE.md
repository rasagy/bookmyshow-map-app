# CLAUDE.md

Guidance for Claude Code (or any future contributor) working in this repo.

## What this is

A BookMyShow "redesign concept" prototype: adds a **map view** to the theater-selection flow (which BookMyShow's real app lacks), showing how close each theater is and what's nearby (food/cafes/parking) before/after a movie. It's a student/portfolio project (NID course + BookMyShow internship application) — not an official BookMyShow product. All data is dummy data placed at real Bengaluru coordinates. See [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md) and [PLAN.md](PLAN.md) for the original design rationale and build plan.

Because this uses BookMyShow's real brand styling but is not affiliated with them, the info button next to the logo (`AboutDialog`) must stay visible on every screen — don't remove it or hide it at any size. It opens a modal explaining that this is a classroom demo with dummy data, not an official app. It replaced a sticky badge at the bottom, which covered the list; don't bring that back.

## Planned redesign

[DESIGN_REVIEW.md](DESIGN_REVIEW.md) is the current work plan: 16 ordered tasks, each with exact values and a check, plus ready-to-use code in its appendices. Where it conflicts with this file or `DESIGN_DECISIONS.md`, follow `DESIGN_REVIEW.md`, except that the `AboutDialog` button must always stay visible.

The rest of this file describes the app **as it is now**. Task 16 updates it once the redesign is done.

## Tech stack

- **Vite + React + TypeScript** — no router, no state library; everything lives in one `App.tsx` with local `useState`/`useMemo`
- **MapLibre GL JS** (`maplibre-gl`) — map rendering, imported directly (no React wrapper library)
- **OpenFreeMap** — free vector tiles, no API key. Style URL is set in `MapView.tsx` (`MAP_STYLE` constant). Currently `positron` (light/minimal). Other options tried: `liberty`, `bright` (more detailed/labeled, warmer colors) — see git history for how to swap and compare styles locally.
- **Plain CSS** — one `.css` file per component, plus `src/styles/theme.css` for shared variables (colors, radius, shadows, font stack). No CSS-in-JS, no Tailwind.
- **Icons** — use [Maki](https://labs.mapbox.com/maki-icons/) (`@mapbox/maki`, CC0) for all new icons; no hand-drawn SVGs or emoji. It gets installed in Task 3 of `DESIGN_REVIEW.md`; until then the code still has the old emoji and inline SVGs.
- **GitHub Pages + GitHub Actions** — static hosting, auto-deploys on push to `main` (see `.github/workflows/deploy.yml`)

## Project structure

```
src/
  App.tsx                # Top-level state + layout wiring (selected theater, filters, geolocation)
  App.css                # Shell layout: flex column (header + main), mobile vs desktop split via media query
  types.ts                # Movie / Theater / Place / PlaceType shared types
  index.css               # Just imports styles/theme.css

  data/
    movie.json             # Single sample movie (title, genre, rating, etc.)
    theaters.json           # 8 dummy Bengaluru theaters: id, name, area, lat, lng, showtimes, priceRange
    places.json             # Dummy nearby places: id, theaterId (FK), name, type (restaurant|cafe|parking), lat, lng, rating

  components/
    Header.tsx / .css       # Top bar: BookMyShow wordmark + movie info strip
    TheaterList.tsx / .css   # Left panel (desktop) / bottom sheet (mobile): renders TheaterCard list, location status note
    TheaterCard.tsx / .css   # Single theater row: name, distance, showtimes, price
    MapView.tsx / .css      # MapLibre map: theater + place markers, popups, flyTo on selection, user location dot
    FilterChips.tsx / .css  # Floating pill buttons over the map (Food / Cafes / Parking) — toggles place visibility
    AboutDialog.tsx / .css  # Info button in the header + "not an official app" modal (native <dialog>)

  utils/
    geolocation.ts          # haversineKm() distance calc + useUserLocation() hook (handles permission/fallback)
```

## Known gotcha: styling map markers

MapLibre positions markers by writing an inline `transform` on the marker element, which overrides any `transform` set on that element in CSS. Put rotation, scale and transitions on a **child** element instead. The current `.map-pin` breaks this rule, which is why the pins look wrong (fixed by Task 3).

## Data flow (how a click propagates)

1. `App.tsx` loads `theaters.json` + `places.json` as static imports, computes `distanceKm` for every theater via `haversineKm(userCoords, theater)`, sorts the list.
2. On first load, the **closest** theater is auto-selected (`useEffect` keyed on `sortedTheaters.length`).
3. Selecting a theater (card click or map pin click) sets `selectedTheaterId` in `App.tsx` → passed down to both `TheaterList` (highlights the card) and `MapView` (flies to it + filters `places.json` to that theater's `theaterId`, respecting the active filter chips).
4. Filter chips toggle a `Set<PlaceType>` in `App.tsx`; `MapView` only renders place markers whose `type` is in that set.

## Responsive layout strategy

One component tree, no separate mobile/desktop code paths — layout is pure CSS, switched at `900px`:

- **`< 900px` (mobile)**: `TheaterList` is `position: absolute`, bottom-anchored, rounded top corners, collapsed to a ~22vh peek by default; tapping the handle toggles `expanded` (→ 72vh). Map is `position: absolute; inset: 0` behind it.
- **`>= 900px` (desktop)**: Google Maps-style split view — `TheaterList` becomes a static 400px-wide left column, map fills the rest via flexbox (`App.css` `.app-main` is a flex row).

If you add a new overlay element (like `FilterChips`), check both breakpoints — mobile tends to need extra z-index/positioning care since the bottom sheet overlaps the map.

## Known gotcha: MapLibre + Vite production builds

MapLibre GL JS loads a web worker at runtime via an internal URL that Vite's static analysis doesn't detect, so **it gets silently dropped from the production build** (works in `npm run dev`, 404s after `npm run build` → blank map, console says "Worker failed to load"). This is already fixed in `MapView.tsx`:

```ts
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
maplibregl.setWorkerUrl(maplibreWorkerUrl)
```

Don't remove this. If you upgrade `maplibre-gl`, re-check that `dist/assets/maplibre-gl-worker-*.mjs` still appears after `npm run build` (`ls dist/assets | grep worker`).

Also note `vite.config.ts` has `worker: { format: 'es' }` and `optimizeDeps: { exclude: ['maplibre-gl'] }` — both needed for the dev server (not just production) to avoid a similar worker-loading error.

## Commands

```bash
npm run dev      # local dev server (Vite base path is /bookmyshow-map-app/, matches GitHub Pages)
npm run build    # tsc -b && vite build -> dist/
npm run lint     # oxlint (two existing set-state-in-effect warnings are expected)
npm run preview  # preview the production build locally
```

## Deployment

- Push to `main` → GitHub Actions (`.github/workflows/deploy.yml`) builds and deploys to GitHub Pages automatically. No manual steps needed.
- Live at the account's custom domain: `https://rasagy.in/bookmyshow-map-app/` (and `rasagy.github.io/bookmyshow-map-app/`, which redirects there).
- `vite.config.ts` sets `base: '/bookmyshow-map-app/'` — required for assets to resolve correctly under the `/bookmyshow-map-app/` subpath. If the repo is ever renamed, update this to match.

## Likely next changes (and where they'd go)

- **More cities / movies**: extend `src/data/*.json` — no code changes needed unless adding new fields (then also update `src/types.ts`).
- **New place category** (e.g. "ATM"): add to `PlaceType` in `types.ts`, add a color/icon in `MapView.tsx` (`PLACE_COLORS`, `PLACE_ICONS`), add a chip in `FilterChips.tsx` (`OPTIONS`).
- **A movie-picker screen before the map**: would introduce routing/state beyond `App.tsx`'s current single-screen model — consider whether it's worth adding a router at that point, or just a simple screen-state toggle given the small scope.
- **Map style change**: edit `MAP_STYLE` in `MapView.tsx`. Options already evaluated: `positron` (current, minimal), `liberty`, `bright` (both more detailed/labeled).
