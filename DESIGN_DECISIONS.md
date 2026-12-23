# Design Decisions — BookMyShow Map Redesign Prototype

## Problem Being Solved
BookMyShow shows a list of theaters for a movie, but no map — so it's hard to tell which theaters are actually nearby, or what's around them (food, parking) for before/after the movie.

## Look & Feel
- **Visual style**: BookMyShow's actual branding (red/white, their typography feel, card-based layout) — since this is a student/portfolio concept project, not a public claim to be their official app.
- An **info button next to the logo** opens a small modal saying this is a self-initiated classroom demo, not an official BookMyShow app, with dummy data only. It replaced a sticky "not affiliated" badge at the bottom of the screen, which looked heavy and covered the theater list and map credit.
- **Map style**: light, clean basemap (OpenFreeMap "Positron" style) — visually similar to Google Maps' default light look.
- **Mobile layout**: full-screen map with a bottom sheet (scrollable theater list) that can be dragged up over it.
- **Desktop layout**: Google Maps-style split view — scrollable theater list as a left-side panel, map filling the right side, with small floating filter chips (Food / Cafes / Parking) on the map once a theater is selected.

### Theater Card Design (TheaterCard component)
- **Name and logo**: the full theater name on one line, with a small chain-initials tile in the chain's colour.
- **Meta line**: `distance | price range | Cancellation available`, in grey. "Cancellation available" is decorative (no backing data), which is acceptable for dummy data.
- **Showtimes**: four equal buttons on one row, with a coloured left bar (green available, amber filling fast) and a legend above the list. A chosen time is filled with its colour and uses white text, and unfolds the end time plus the nearest food, cafe and parking.
- **Favourite heart**: saved in the browser.
- **Removed: the `ENG` tag.** The movie has one language, so it repeated on every pill and pushed the fourth time onto its own line.
- **Removed: the price chip.** It looked like a button but did nothing, and its ₹ icon repeated the ₹ in the text. The range is now part of the meta line.
- **Removed: red for sold out.** Red is kept for the brand and the selected state. Sold-out times are grey, struck through and disabled.
- **Rejected: copy-to-clipboard action, and format/screen-type grouping** (e.g. "ENGLISH 3D"): neither added value to a prototype about location.

## Capabilities (Functional Scope)
- Shows theaters for one sample movie on a map, with pins.
- Shows nearby places (restaurants, cafes, parking) near a selected theater, toggleable by category.
- Opens on a city overview. Selecting a theater card or pin flies in, tilts the map and shows nearby places inside a 1 km walking ring.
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
