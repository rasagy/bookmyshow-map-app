# CLAUDE.md

Guidance for Claude Code (or any future contributor) working in this repo.

## What this is

A BookMyShow "redesign concept" prototype: adds a **map view** to the theater-selection flow (which BookMyShow's real app lacks), showing how close each theater is and what's nearby (food/cafes/parking) before/after a movie. It's a student/portfolio project (NID course + BookMyShow internship application) — not an official BookMyShow product. All data is dummy data placed at real Bengaluru coordinates. See [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md) and [PLAN.md](PLAN.md) for the original design rationale and build plan, and [DESIGN_REVIEW.md](DESIGN_REVIEW.md) for the redesign spec. Some details changed after review (the map pins, filter chip counts, header title and chosen showtime text), so where the code differs from the spec, keep the code.

Because this uses BookMyShow's real brand styling but is not affiliated with them, the info button next to the logo (`AboutDialog`) must stay visible on every screen — don't remove it or hide it at any size. It opens a modal explaining that this is a classroom demo with dummy data, not an official app. It replaced a sticky badge at the bottom, which covered the list; don't bring that back.

## Tech stack

- **Vite + React + TypeScript** — no router, no state library; app state lives in `App.tsx` with local `useState`/`useMemo`
- **MapLibre GL JS** (`maplibre-gl`) — map rendering, imported directly (no React wrapper library)
- **OpenFreeMap** — free vector tiles, no API key. Style URL is set in `MapView.tsx` (`MAP_STYLE` constant). Currently `positron` (light/minimal). Other options tried: `liberty`, `bright` (more detailed/labeled, warmer colors) — see git history for how to swap and compare styles locally.
- **Plain CSS** — one `.css` file per component, plus `src/styles/theme.css` for shared variables (colors, radius, shadows, motion, font stack). No CSS-in-JS, no Tailwind.
- **Icons** — [Maki](https://labs.mapbox.com/maki-icons/) (`@mapbox/maki`, CC0) is the only icon source; no hand-drawn SVGs or emoji. Icons are imported one by one in `src/icons.ts`. React components use `<MakiIcon>`; map markers use the `MAKI` strings directly.
- **Font** — Roboto, self-hosted through `@fontsource/roboto` (imported in `main.tsx`).
- **GitHub Pages + GitHub Actions** — static hosting, auto-deploys on push to `main` (see `.github/workflows/deploy.yml`)

## Project structure

```
src/
  App.tsx                # Top-level state (selected theater, showtime, date, filters, favourites, hover) + layout
  App.css                # Shell layout: flex column (header + main), mobile vs desktop split, "All theaters" button
  types.ts               # Movie / Theater / Place / PlaceType / SelectedShow
  icons.ts               # The Maki icons in use
  index.css              # Just imports styles/theme.css

  data/
    movie.json           # Single sample movie
    theaters.json        # 7 dummy Bengaluru theaters: id, name, area, lat, lng, showtimes, priceRange
    places.json          # 50 dummy places: id, theaterId (FK), name, type (restaurant|cafe|parking), lat, lng, rating

  components/
    Header.tsx / .css       # Ticket wordmark + movie title, runtime, certificate and genres
    DateStrip.tsx / .css    # Seven dates starting today
    TheaterList.tsx / .css  # Left panel (desktop) / draggable bottom sheet (mobile), legend, location note
    TheaterCard.tsx / .css  # Name, meta line, heart, showtimes, and the end time + nearby places block
    MapView.tsx / .css      # MapLibre map: theater + place markers, popups, camera, walking ring, user dot
    FilterChips.tsx / .css  # Food / Cafes / Parking toggles with counts, shown while a theater is selected
    MakiIcon.tsx            # Renders one icon from icons.ts
    AboutDialog.tsx / .css  # Info button in the header + "not an official app" modal (native <dialog>)

  utils/
    geolocation.ts          # haversineKm(), walkMinutes() and the useUserLocation() hook
    date.ts                 # Local-time YYYY-MM-DD key
    useIntro.ts             # State of the opening sequence
    useReorder.ts           # Slides cards to new places when the list re-sorts
    useSheetDrag.ts         # Drag and flick for the mobile sheet
```

## Known gotcha: styling map markers

MapLibre positions markers by writing an inline `transform` on the marker element, which overrides any `transform` set on that element in CSS. Put rotation, scale and transitions on a **child** element instead (`.theater-marker-pill`, `.place-marker-dot`).

A theater pin is a pill plus a rotated-square tail. The white outline is a `box-shadow` on both and the drop shadow is a `filter` on the pill, so they follow the whole shape. At city zoom (`.is-far`) the pill becomes a circle; the price and the rest of the chain name collapse with `max-width` rather than `display: none`, so the change can animate.

## Behaviour

- The app opens on the whole city with **no theater selected**: theater pins only, no places, ring or chips.
- Selecting a theater (card or pin) flies in, tilts (45° desktop, 30° mobile) and spreads a 1 km walking ring; place pins appear as the ring reaches them. `All theaters` or Escape goes back with a flat, animated flight. Escape is ignored while the About modal is open.
- Choosing a showtime selects its theater and unfolds `Ends around …` and the nearest food, cafe and parking. Changing theater or date clears it. On mobile it also opens the sheet.
- Availability (green / amber / sold out) is a hash of theater, date and time.
- **Opening sequence**, once per page load: pins drop and cards rise, nearest first. The delay is written twice and must match (`MapView.css`, `TheaterCard.css`); both read `--i`.
- A user more than 60 km from central Bengaluru gets distances from the city centre.
- Favourites are saved in `localStorage` under `bms-map-favourites`.
- `prefers-reduced-motion` removes movement and keeps short fades (`theme.css`).

## Data flow (how a click propagates)

1. `App.tsx` loads `theaters.json` + `places.json` as static imports, computes `distanceKm` for every theater and sorts the list.
2. Selecting a theater sets `selectedTheaterId` → `TheaterList` highlights and scrolls to the card; `MapView` moves the camera and shows that theater's places, filtered by the active chips.
3. Hovering a card sets `hoveredTheaterId`, which lifts its pin.
4. `MapView` keeps the first `onSelectTheater` it is given (marker click handlers aren't rebuilt), so that function must only use state setters.

## Responsive layout strategy

One component tree, no separate mobile/desktop code paths — layout is CSS, switched at `900px`:

- **`< 900px` (mobile)**: `TheaterList` is a `72dvh` sheet translated so that `--sheet-peek` (208px) shows. It drags, flicks or toggles by its handle (`useSheetDrag`). While collapsed the date strip and legend are hidden. Zoom buttons are hidden and the attribution sits above the sheet.
- **`>= 900px` (desktop)**: split view — the list is a `--panel-width` column, the map fills the rest.

The sheet's peek height is written in three places that must agree: `--sheet-peek` in `theme.css`, and `SHEET_PEEK` in `MapView.tsx` and `useSheetDrag.ts`.

If you add a new overlay element, check both breakpoints.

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
npm run lint     # oxlint (one existing set-state-in-effect warning is expected)
npm run preview  # preview the production build locally
```

## Deployment

- Push to `main` → GitHub Actions (`.github/workflows/deploy.yml`) builds and deploys to GitHub Pages automatically. No manual steps needed.
- Live at the account's custom domain: `https://rasagy.in/bookmyshow-map-app/` (and `rasagy.github.io/bookmyshow-map-app/`, which redirects there).
- `vite.config.ts` sets `base: '/bookmyshow-map-app/'` — required for assets to resolve correctly under the `/bookmyshow-map-app/` subpath. If the repo is ever renamed, update this to match.

## Likely next changes (and where they'd go)

- **More cities / movies**: extend `src/data/*.json` — no code changes needed unless adding new fields (then also update `src/types.ts`).
- **New place category** (e.g. "ATM"): add to `PlaceType` in `types.ts`; import its Maki icon in `icons.ts` under the same key; add a `--color-*` in `theme.css` with matching `.place-*` (`MapView.css`), `.chip-*` (`FilterChips.css`) and `.nearby-*` (`TheaterCard.css`) rules; add its label in `MapView.tsx` (`PLACE_LABELS`), a chip in `FilterChips.tsx` (`OPTIONS`), a count and default filter in `App.tsx`, and it to `PLACE_TYPES` in `TheaterCard.tsx`.
- **A movie-picker screen before the map**: would introduce routing/state beyond `App.tsx`'s current single-screen model — consider whether it's worth adding a router at that point, or just a simple screen-state toggle given the small scope.
- **Map style change**: edit `MAP_STYLE` in `MapView.tsx`. Options already evaluated: `positron` (current, minimal), `liberty`, `bright` (both more detailed/labeled).
