# BookMyShow Map Redesign — Prototype Plan

## Context
This is a student concept project (NID course exercise, also intended as a design-portfolio piece for a BookMyShow internship application). The current BookMyShow app lists theaters for a movie but gives no spatial sense of which ones are actually close, or what's nearby (food, parking, etc.) before/after the film. The goal is a functional, data-dummy prototype that adds a **map view** to this flow, styled in BookMyShow's actual branding (since this is a non-commercial educational/portfolio redesign, not an attempt to pass as their official app — we'll add a small "Concept Prototype" footer badge so it's never mistaken for the real app if the link is shared).

Deliverable: a responsive (mobile + desktop) static web app, hosted free on GitHub Pages, under a new public GitHub repo `bookmyshow-map-app` on the `rasagy` account.

## Tech Stack
- **Vite + React + TypeScript** — app scaffold, component structure
- **MapLibre GL JS** — open-source vector map rendering
- **OpenFreeMap "Positron" style** (free, no API key, no usage limits) — a clean light basemap, visually close to Google Maps' default light style
- **Plain CSS (CSS Modules or a single stylesheet with CSS variables)** — BookMyShow-style theming (red `#C4242B`-ish primary, white, dark text, rounded cards), responsive via flexbox/grid + media queries — no heavy UI framework needed for this scope
- **Local JSON file** — dummy data: movie info, theaters, and nearby places (restaurants/cafes/parking), all with real Bengaluru coordinates
- **Browser Geolocation API** — "distance from me" sorting (with a manual fallback location if permission is denied)
- **GitHub Actions → GitHub Pages** — build-and-deploy workflow, auto-publishes on push to `main`

## Steps

1. **Scaffold the project**
   - `npm create vite@latest . -- --template react-ts` in the project folder
   - Clean default boilerplate, set up folder structure: `src/components`, `src/data`, `src/styles`, `src/utils`
   - Set `vite.config.ts` `base: '/bookmyshow-map-app/'` (required for GitHub Pages project sites)

2. **Build dummy data** (`src/data/theaters.json`, `src/data/places.json`, `src/data/movie.json`)
   - One sample movie (title, poster placeholder, genre, duration)
   - 6–8 theaters across Bengaluru (Forum Mall Koramangala, Orion Mall Malleshwaram, Phoenix Marketcity Whitefield, PVR Nexus, INOX Garuda Mall, etc.) with real lat/lng, name, showtimes, price range
   - 10–15 nearby places (restaurants, cafes, parking) near a couple of the theaters, tagged by type and linked to a theaterId

3. **BookMyShow-style theming** (`src/styles/theme.css`)
   - CSS variables for BookMyShow red, white, near-black text, card shadows, rounded corners, their typical font stack (system sans-serif approximating their look)
   - Recreate the wordmark in text/CSS (no scraped logo image) in their red, bold, sentence-case style
   - Small fixed-position "Concept Prototype — not affiliated with BookMyShow" badge, subtle, bottom corner

4. **Layout shell & responsiveness**
   - Mobile: bottom-sheet style list (map fills screen, draggable/scrollable sheet with theater cards slides up from bottom)
   - Desktop: **Google Maps-style split view** — scrollable theater list as a fixed-width left panel (~400px), map filling the remaining right side; a small floating filter bar (pill-shaped chips: "Theaters", "Food", "Parking", "Cafes") sits on top of the map near its top-left, like Google Maps' category chips
   - One shared React component tree, CSS media queries switch layout (no separate codepaths)

5. **Map integration** (`src/components/MapView.tsx`)
   - Initialize MapLibre GL JS with the OpenFreeMap "Positron" light style, centered on Bengaluru
   - Render theater markers (one icon/color) and nearby-place markers (different icon/color, shown only when a theater is selected or toggled)
   - Clicking a marker opens an info popup/card with name, type, distance
   - Floating filter chips control which marker layers are visible (toggle nearby-place categories on/off)

6. **Theater list + selection** (`src/components/TheaterList.tsx`)
   - Card per theater: name, distance, showtimes, price
   - Selecting a card highlights/flies-to the marker on the map and shows its nearby places
   - Toggle/filter for nearby place types (food, parking, cafes)

7. **"Distance from me"** (`src/utils/geolocation.ts`)
   - Request `navigator.geolocation.getCurrentPosition`
   - Haversine distance calc, sort theater list by distance
   - Graceful fallback (default city-center point + a small "enable location" prompt) if permission is denied/unavailable

8. **Polish pass**
   - Loading states, empty states, smooth transitions, touch-friendly tap targets
   - Verify responsive behavior at common breakpoints (375px, 768px, 1280px)

9. **Create GitHub repo & push**
   - `gh repo create rasagy/bookmyshow-map-app --public --source=. --remote=origin`
   - Initial commit + push to `main`

10. **GitHub Pages deployment**
    - Add `.github/workflows/deploy.yml` (Vite build → upload artifact → deploy to Pages via `actions/deploy-pages`)
    - Enable Pages in repo settings (source: GitHub Actions) via `gh api` or guide the user to toggle it once (one-time repo setting change)
    - Confirm live URL: `https://rasagy.github.io/bookmyshow-map-app/`

## Verification
- `npm run dev` locally, check in browser pane at mobile (375px) and desktop (1280px) widths via `resize_window`
- Click through: load map → see theater pins → click a theater card → map flies to it + nearby places appear → toggle location → list re-sorts by distance
- After deploy, open the live GitHub Pages URL and re-check the same flow works in production build (paths/base URL often break here — this is the main thing to verify post-deploy)
