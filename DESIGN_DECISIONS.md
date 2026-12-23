# Design Decisions — BookMyShow Map Redesign Prototype

## Problem Being Solved
BookMyShow shows a list of theaters for a movie, but no map — so it's hard to tell which theaters are actually nearby, or what's around them (food, parking) for before/after the movie.

## Look & Feel
- **Visual style**: BookMyShow's actual branding (red/white, their typography feel, card-based layout) — since this is a student/portfolio concept project, not a public claim to be their official app.
- An **info button next to the logo** opens a small modal saying this is a self-initiated classroom demo, not an official BookMyShow app, with dummy data only. It replaced a sticky "not affiliated" badge at the bottom of the screen, which looked heavy and covered the theater list and map credit.
- **Map style**: light, clean basemap (OpenFreeMap "Positron" style) — visually similar to Google Maps' default light look.
- **Mobile layout**: full-screen map with a bottom sheet (scrollable theater list) that slides up over it.
- **Desktop layout**: Google Maps-style split view — scrollable theater list as a left-side panel, map filling the right side, with small floating filter chips (Theaters / Food / Parking / Cafes) sitting on top of the map.

### Theater Card Design (TheaterCard component)
- **Chain + venue name**: the theater name is split on its colon (e.g. "PVR: Forum Mall, Koramangala") into a chain name, shown bold plus a small logo-initials badge (e.g. "PVR", "INOX"), and the venue, so the card reads like a real listing instead of a flat string.
- **Meta line**: distance and a static "Cancellation available" note sit directly under the name, mirroring BookMyShow's own card layout. "Cancellation available" is decorative (no backing data) — acceptable since all data here is dummy, per the project's scope.
- **Favorite heart & info icon**: local, presentational-only UI state (not persisted, not lifted to `App.tsx`) — they make the card feel complete without expanding the data model.
- **Showtime pills — booking status colors**: each pill is tinted green/yellow/red (available / filling fast / sold out) via a deterministic hash of theater id + time, so the grid shows a realistic mix of statuses without needing real booking data. Pills use a thicker colored left border and near-square (2px) corners rather than full rounding, to read as status chips rather than generic buttons.
- **Rejected: copy-to-clipboard action**: an earlier pass added a "Copy" chip (copies theater name + area to clipboard) next to the price range, matching a reference screenshot's action-icon row. Removed after review — it didn't add real value to the prototype, so the actions row now shows only the price-range chip.
- **Rejected: format/screen-type grouping**: the reference screenshot grouped showtimes under headings like "ENGLISH 3D" / "ENGLISH 4DX" with per-pill screen tags (GOLD/ATMOS/PXL). Deliberately not adopted — it would require extending `theaters.json`/`types.ts` with format/screen-type data; the flat `showtimes: string[]` list was kept and just restyled.

## Capabilities (Functional Scope)
- Shows theaters for one sample movie on a map, with pins.
- Shows nearby places (restaurants, cafes, parking) near a selected theater, toggleable by category.
- Clicking a theater card or map pin highlights/connects the two (select theater → map flies to it, nearby places appear).
- "Distance from me" — uses the device's location to sort theaters by how close they are, with a fallback if location access is denied.
- No login, no seat booking, no payments — purely the discovery/map experience.
- All data (theaters, places, showtimes) is dummy data, placed at real Bengaluru coordinates for authenticity.

## Tech Stack
- **Vite + React + TypeScript** — app framework/build tool.
- **MapLibre GL JS** — open-source map rendering engine.
- **OpenFreeMap** — free, open-source map tiles (no API key needed).
- **Plain CSS** (variables + flexbox/grid) — styling and responsiveness, no heavy UI framework.
- **Local JSON files** — dummy data source.
- **Browser Geolocation API** — for "distance from me".
- **GitHub Pages + GitHub Actions** — free hosting, auto-deployed on every push.

## Why This Stack
Everything is free, open-source, and needs no backend server or API keys — it builds to static files that GitHub Pages can host directly, which fits a no-cost student prototype that still needs to be live and shareable.
