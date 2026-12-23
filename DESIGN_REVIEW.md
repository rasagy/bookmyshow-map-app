# Design review and change list

Reviewed 23 Dec 2026 against a desktop screenshot of BookMyShow's live theater listing, at 1440×900, 1024×768 and 375×812, with location access denied.

## Verdict

The idea is stronger than the execution. A map is the right addition to this flow, but the map is currently the weakest part of the screen: broken pins, no city overview, and no nearby places for most theaters. The list borrows BookMyShow's parts without its restraint. Fix the map first, then the brand details, then add polish.

## What is wrong

### Broken

| # | Finding | Evidence |
|---|---|---|
| F1 | Pins are not teardrops, and their icons are tilted 45° | MapLibre writes its own inline `transform` on the marker element, which overrides `rotate(-45deg)` in `MapView.css:9`. The icon's counter-rotation still applies. |
| F2 | The selected theater's pin is not highlighted on first load | 0 `.map-pin-active` elements after load. The highlight effect runs before the markers exist. |
| F3 | 5 of 8 theaters show no nearby places | `places.json` only covers t1, t3 and t4. The product's main promise is empty most of the time. |
| F4 | The same mall is listed twice | "PVR: Forum Mall" (t1) and "PVR: Nexus Mall" (t8). The live site calls it "Nexus (Formerly Forum), Koramangala". |
| F5 | On mobile, the zoom buttons and map attribution are hidden under the sheet | Both sit below the sheet's top edge. OpenStreetMap attribution must be visible. |
| F6 | On mobile, the concept badge covers showtimes when the sheet is open; on desktop it covers the attribution | **Already fixed:** the badge was replaced by an info button next to the logo, which opens a modal (`AboutDialog`). |
| F7 | Clicking a pin does not scroll the list to its card | Clicking Royal Meenakshi left its card at y=1137 in a 900px viewport. |
| F8 | A blue "you are here" dot appears when location is denied | It is drawn at the fallback city centre, which is false. |

### Weak design

- **No overview.** The app opens zoomed into one street, so you can't compare theaters by location, which is the reason for having a map.
- **The wordmark is inverted.** BookMyShow uses dark "book" and "show" with a white "my" on a red ticket. The app uses red "book/Show" and a black "My".
- **Red means too many things.** It marks the brand, distance, selection, links and sold-out shows. BookMyShow keeps it for the brand and the selected state.
- **Showtimes are noisy.** "ENG" repeats on all 32 pills and pushes the fourth showtime onto its own line on every card. There is no legend for the colours.
- **Showtimes look clickable but aren't.** They are `<span>`s styled as buttons.
- **The price chip looks like a button and has a malformed ₹ icon** next to text that already contains ₹.
- **The movie is an afterthought**, at 15px. On mobile the runtime and certificate disappear and leave a trailing "•".
- **No date selector.** The red date tile is the most recognisable element of the reference.
- **The font is San Francisco on a Mac.** The reference is set in Roboto.
- **Active and inactive filter chips look nearly the same**, and food uses the same amber as "filling fast".
- **The mobile sheet cannot be dragged** despite showing a grab handle, and its resting height cuts the first card off above the showtimes.
- **Almost no micro-interaction:** no list-to-map hover link, press states, marker entrance or reduced-motion handling.
- **The favicon is the default purple Vite logo.**

### Keep

The split layout, the Positron basemap, the coloured left bar on showtimes, distance sorting, the honest location message, and the brand red `#f84464`. The red looks slightly different in the reference screenshot, but screenshots shift colour with the display profile, so don't re-sample it.

---

## Instructions for the model doing the work

1. Do the tasks **in order**, one commit per task. Later tasks assume earlier ones.
2. After every task run `npm run build` and `npm run lint`. The build must pass, and lint must show no warnings beyond the two existing `set-state-in-effect` ones.
3. Then do that task's **Check** in the browser at 1440×900 and 375×812, with no errors in the console.
4. Never remove or hide the `AboutDialog` info button in the header, don't change its modal text, and don't add a sticky disclaimer. Never remove the `setWorkerUrl` lines in `MapView.tsx`.
5. No new dependencies except the font (Task 1) and Maki (Task 3). No CSS framework.
   All icons come from [Maki](https://labs.mapbox.com/maki-icons/), Mapbox's CC0 map icon set. Don't draw SVG icons by hand and don't use emoji. If you need another icon, import it from `@mapbox/maki/icons/` and add it to `src/icons.ts`.
6. Use the tokens from Task 1. Don't write new hex values in component CSS.
7. If a check fails and you can't fix it in two attempts, stop and report it. Don't work around it.

---

## Phase 1: Foundations

### Task 1. Tokens and font
**Files:** `package.json`, `src/main.tsx`, `src/styles/theme.css`

- Run `npm i @fontsource/roboto`. In `main.tsx`, above `./index.css`, import `@fontsource/roboto/400.css`, `500.css` and `700.css`.
- In `theme.css`, set or add these values:

```css
--bms-red: #f84464;            /* brand fills, borders, icons, theater map pins */
--bms-red-dark: #d92b4b;       /* red text, or red behind white text (4.8:1) */
--bms-ink: #2d2d2d;
--bms-grey: #666666;           /* all secondary text */
--bms-grey-light: #a5a5a5;     /* icons and disabled only, never readable text */
--bms-bg-soft: #f3f5f9;
--bms-border: #d9dce5;
--bms-green: #1ea83c;
--bms-amber: #f0ad00;
--bms-radius: 8px;
--bms-radius-sm: 4px;
--bms-font: Roboto, -apple-system, "Segoe UI", Arial, sans-serif;
--color-restaurant: #c2410c;
--color-cafe: #7c3aed;
--color-parking: #0369a1;
--panel-width: 400px;
--sheet-peek: 208px;
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);       /* things entering, leaving or responding */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);   /* things moving across the screen */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);    /* the mobile sheet */
```

- Replace every `font-weight: 800` and `600` in `src/components/*.css` with `700` or `500` respectively.
- At the end of `theme.css`, add a global focus ring and a reduced-motion rule, which removes movement but keeps short fades:

```css
:focus-visible { outline: 2px solid var(--bms-red-dark); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0s !important;
    transition-property: opacity, color, background-color, border-color !important;
  }
}
```

**Check:** in the console, `document.fonts.check('500 14px Roboto')` is `true`, and the computed `font-family` of an `h3` starts with `Roboto`. `grep -rE "font-weight: (600|800)" src` returns nothing.

### Task 2. Fix the data
**Files:** `src/data/theaters.json`, `src/data/places.json`

- Delete theater `t8`. Rename `t1` to `PVR: Nexus (Formerly Forum), Koramangala`.
- Replace all of `places.json` with **Appendix A**. It has 50 places: 3 restaurants, 3 cafes and at least 1 parking spot for every theater, spread across the 1 km around it so the pins don't overlap each other or the theater's label, and appear at different moments as the ring spreads (Task 3).

**Check:** the list shows 7 theaters. Click each one: every theater shows at least 7 place pins (Phoenix Marketcity has 8). Pins may bunch up until Task 3 is done.

### Task 3. Rebuild the map: markers, tilt and walking ring
**Files:** `package.json`, new `src/icons.ts`, new `src/components/MakiIcon.tsx`, new `src/utils/useIntro.ts`, `src/utils/geolocation.ts`, `src/components/MapView.tsx`, `src/components/MapView.css`, `src/App.tsx`

- Run `npm i @mapbox/maki`, then create `src/icons.ts` and `src/components/MakiIcon.tsx` from **Appendix B**. Maki icons are solid shapes on a 15px grid: colour them with `fill`, not `stroke`, and show them at 15px so they stay sharp.
- Add to `theme.css`:

```css
.maki { display: inline-flex; flex-shrink: 0; }
.maki svg { display: block; width: 15px; height: 15px; fill: currentColor; }
```

- Append `walkMinutes` from **Appendix C** to `geolocation.ts`.
- Create `src/utils/useIntro.ts` from **Appendix G**. `MapView` only needs its type for now; Task 15 puts it to use.
- Replace `MapView.tsx` with **Appendix D** and `MapView.css` with **Appendix E**.
- In `App.tsx`:
  - Delete the `useEffect` that auto-selects the closest theater, and its unused import. The app now opens on the whole city with nothing selected.
  - Add `const [hoveredTheaterId, setHoveredTheaterId] = useState<string | null>(null)`.
  - Pass `hoveredTheaterId={hoveredTheaterId}` and `userCoords={status === 'granted' ? coords : null}` to `MapView`.
  - Render `<FilterChips>` only when `selectedTheaterId` is set.
- Add to `App.css`, so the chips (and Task 4's button) don't just snap in:

```css
.filter-chips,
.all-theaters {
  transition: opacity 0.18s var(--ease-out), transform 0.18s var(--ease-out);
}
@starting-style {
  .filter-chips,
  .all-theaters { opacity: 0; transform: translateY(-6px); }
}
```

- Fixes F1, F2 and F8.

**How it should behave** (Appendices D and E already do all of this; don't change the timings):

| Moment | What happens |
|---|---|
| Nothing selected | Flat view of the city, straight down. Red theater pins only: no nearby places, no ring, no chips. |
| Select a theater | The camera flies in and tilts over 1.1s: 45° on desktop, 30° on mobile. No 3D buildings. It frames the full 1 km around the theater. |
| Camera lands | A soft red circle spreads from the theater to 1 km over 0.9s, fast then slowing. |
| Ring passes a place | That place's pin pops in, so the nearest appear first. |
| Turn a filter off | Its pins fade out over 120ms. The other pins don't move or replay. |
| Turn a filter on | Its pins pop back in. The ring does not replay. |
| Click a place pin | Its popup grows from the pin over 150ms. |
| Deselect, or pick another theater | The ring disappears, the place pins fade out, and the camera moves on. Deselecting also flattens the tilt. |

**Check:**
- On load all 7 theaters are visible on the map, in BookMyShow red (`--bms-red`) with white text and a thin white outline. On desktop they are labels such as "PVR ₹220"; on mobile, small circles.
- Click a card: the map flies in and tilts. That label stays red and grows, while any other theater in view turns white with red text. Then the ring spreads and the round icon pins pop in, nearest first. The whole ring fits on screen at both sizes.
- Turn off Food: only the orange pins fade out, and the others stay perfectly still.
- Click a second card while the map is still flying: only the second theater ends up with a ring and pins.
- The place pins show Maki's fork and knife, cup and P in white, upright and centred.
- Click a place pin: the popup reads like `Food · 7 min walk · ★ 4.4`, always with one decimal.
- With location denied, `document.querySelectorAll('.user-dot').length` is `0`.

### Task 4. Handle far-away users, and a way back to the overview
**Files:** `src/utils/geolocation.ts`, `src/components/TheaterList.tsx`, `src/App.tsx`, `src/App.css`

- Add `'far'` to `LocationStatus`. In the success callback, if the user is more than 60 km from `BENGALURU_CENTER`, set coords to `BENGALURU_CENTER` and status to `'far'`. Otherwise someone opening this from Mumbai sees every theater at 800+ km.
- Location messages, each on one line, with the action as a plain red-dark button and no underline:
  - granted: `Sorted by distance from you`
  - far: `You're outside Bengaluru. Distances are from the city centre.`
  - denied or unsupported: `Distances from city centre ·` then a button `Use my location`
- When a theater is selected, show an `All theaters` button (class `all-theaters`) at the top right of the map: white, 36px high, radius 8px, `--bms-shadow`. It sets `selectedTheaterId` to `null`. Pressing Escape does the same, except while the About modal is open: check `document.querySelector('dialog[open]')` first, because there Escape should only close the modal. On mobile, put it at `top: 60px; right: 12px`, below the filter chips, because they don't fit side by side at 375px.

**Check:** override the browser location to Mumbai (19.07, 72.87): the "outside Bengaluru" message appears and no distance is above 30 km. Select a theater, then press Escape: the map returns to all 7 theaters and the chips disappear. Select one again, open the info modal and press Escape: only the modal closes.

---

## Phase 2: Brand

### Task 5. Wordmark and header
**Files:** `src/components/Header.tsx`, `Header.css`, `src/data/movie.json`

- Markup: `<span class="brand">book<i class="brand-ticket">my</i>show</span>`, all lowercase. Keep `<AboutDialog />` directly after it, and don't change `AboutDialog.tsx` or its CSS.
- `.brand`: `500 22px/1 var(--bms-font)`, ink, `letter-spacing: -0.5px`, flex, centred.
- `.brand-ticket`: white on `--bms-red`, not italic, `padding: 4px 5px 5px`, `margin: 0 2px`, `transform: rotate(-8deg)`, and these torn edges:

```css
clip-path: polygon(0 8%,12% 0,24% 8%,36% 0,50% 8%,64% 0,76% 8%,88% 0,100% 8%,100% 92%,88% 100%,76% 92%,64% 100%,50% 92%,36% 100%,24% 92%,12% 100%,0 92%);
```

- Header: 64px high on desktop, 56px on mobile, bottom border only, no shadow.
- Title: `Zero Gravity - (English)` on desktop at `500 20px`; `Zero Gravity` on mobile at `500 16px`. Set `language` in `movie.json` to `English`.
- Desktop: to the right of the title, show runtime, certificate and each genre as separate outlined pills: 24px high, `1px solid var(--bms-grey)`, fully rounded, 12px grey text. Split genre on ` / `. Drop the star rating.
- Mobile: replace the pills with one grey 12px line, `2h 18m · UA · Sci-Fi`. Delete the `nth-child` rule.

**Check:** the wordmark has dark "book" and "show" with a white "my" on a tilted red ticket. At 375px the runtime and certificate are visible, nothing is cut off, and no separator trails at the end.

### Task 6. Date strip
**Files:** new `src/components/DateStrip.tsx` and `.css`, `src/App.tsx`, `TheaterList.tsx`, `TheaterCard.tsx`

- Seven dates starting today, from `new Date()`. Each is a button with three centred lines: `WED` (11px), `23` (700 18px), `DEC` (11px).
- Tile: 48px wide, 60px high, radius 8px. Selected: `--bms-red-dark` background, white text. Hover: `--bms-bg-soft`.
- Keep `selectedDate` (a `YYYY-MM-DD` string in local time, not `toISOString()`) in `App.tsx`. Place the strip at the top of the list panel on a white background with a bottom border.
- Add the date to the key passed to `bookingStatus()`, so availability changes by day.
- On mobile, hide the strip while the sheet is collapsed.

**Check:** today is selected on load, exactly one tile is red, and choosing another date changes some showtime colours. All seven tiles fit at 375px without horizontal scrolling.

---

## Phase 3: Theater list

### Task 7. Simplify the card
**Files:** `src/components/TheaterCard.tsx`, `TheaterCard.css`

- The root becomes a plain `<div>` with `onClick`: remove `role`, `tabIndex` and `onKeyDown`. Put the name in a real `<button>` inside the `h3` that calls `onSelect` and stops propagation. Buttons nested inside a `role="button"` are invalid for screen readers.
- Remove the price chip row, its SVG and the ⓘ icon.
- Line 1: the full name, `500 15px`, ink, one line with ellipsis, with the full name in `title`.
- Line 2: `4.5 km | ₹220–₹480 | Cancellation available`, 12px grey. Distance is ink at weight 500, **not red**. Use an en dash in the price. On overflow, truncate from the right.
- Logo tile: 36×36, white, `--bms-border`, radius 8px, `700 10px` text. PVR `#b98900`, INOX `#1d4f91`, Cinepolis `#0b63b0`. These three may be hard-coded.
- Card: padding 12px, radius 8px. Hover: border `--bms-grey-light`. Selected: border and a 1px ring in `--bms-red`, with no layout shift.

**Check:** all cards are the same height, no name wraps, and the only red in the list is the selected card, the selected date, favourite hearts and the location button. Tab reaches the name, then the heart, and Enter on the name selects the theater.

### Task 8. Showtimes and legend
**Files:** `TheaterCard.tsx`, `TheaterCard.css`, `TheaterList.tsx`, `TheaterList.css`

- Remove the `ENG` tag and `languageTag`.
- Lay showtimes out with `display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px`, so all four share one row.
- Each is a `<button>`: 32px high, `500 12px`, `--bms-grey` text, centred, `1px` border with a `4px` left border, radius 3px, no wrapping.
- Available: green border. Filling fast: amber border. Sold out: `disabled`, `--bms-border` border, `--bms-grey` text with a line through it, and no red.
- Hover on enabled: a 10% tint of the status colour, using `color-mix(in srgb, var(--bms-green) 10%, white)`. Active: `transform: scale(0.97)`.
- Add an `aria-label` with the status, for example `5:00 PM, filling fast`.
- In the list heading, add a right-aligned legend: an 8px green dot with `AVAILABLE` and an amber dot with `FAST FILLING`, 10px grey. Hide it on mobile while the sheet is collapsed.

**Check:** every card shows its four times on one row at both sizes with no clipped text. Sold-out times can't be clicked or focused.

### Task 9. Choosing a showtime
**Files:** `App.tsx`, `TheaterList.tsx`, `TheaterCard.tsx`, `TheaterCard.css`

- Keep `selectedShow: { theaterId: string; time: string } | null` in `App.tsx`. Clicking a showtime selects its theater and stores the show; clicking it again clears the show. Changing theater or date also clears it.
- Selected showtime: filled with its status colour and `--bms-ink` text.
- When the selected card has a selected show, show a line below the times: `Ends around 7:18 PM`, 12px ink. Compute it from the start time plus the runtime parsed from `movie.duration`, wrapping past midnight.
- Below that, show a `Before or after` row listing that theater's single nearest food, cafe and parking place: icon (`<MakiIcon name={place.type} />` in the category colour), name, `7 min`. One row each, 12px. This ignores the filter chips.
- Put the end time and the `Before or after` rows together in one block that unfolds when a showtime is chosen and folds when it is cleared. It stays closed until then, even on the selected card:

```tsx
<div className="card-details" data-open={isOpen} inert={!isOpen}>
  <div>{/* end time and nearby rows */}</div>
</div>
```

```css
.card-details {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 0.18s var(--ease-out), opacity 0.18s var(--ease-out);
}
.card-details[data-open='true'] {
  grid-template-rows: 1fr;
  opacity: 1;
  transition-duration: 0.24s;
}
.card-details > div { min-height: 0; overflow: hidden; }
```

  Put any spacing inside the inner `<div>`, or a gap stays visible when it is closed. Keep the last chosen time in state in the card, so the text doesn't go blank while it folds.
- On mobile, choosing a showtime opens the sheet, because the details would otherwise be below the screen. Selecting only a theater still closes it.

**Check:** selecting 5:00 PM shows `Ends around 7:18 PM`, and 9:45 PM shows `Ends around 12:03 AM`. Only one card is ever expanded, and its nearby rows match its map pins. The block opens and closes smoothly, and the cards below move with it instead of jumping.

### Task 10. Keep the list and map in step
**Files:** new `src/utils/useReorder.ts`, `App.tsx`, `TheaterList.tsx`, `TheaterCard.tsx`

- Card `onMouseEnter` and `onMouseLeave` set `hoveredTheaterId`. The styles already exist in Appendix E.
- Set `position: relative` on `.theater-list-scroll`, give it a ref, and give each card a `data-theater-id`. When `selectedId` changes, scroll that card into view inside the list only. Don't use `scrollIntoView`, which can also shift the page behind the mobile sheet:

```ts
useEffect(() => {
  // Wait for card details to finish folding (240ms), because that moves the cards
  const timer = setTimeout(() => {
    const list = listRef.current
    const card = list?.querySelector<HTMLElement>(`[data-theater-id="${selectedId}"]`)
    if (!list || !card) return
    const top = card.offsetTop - 4
    const isMobile = window.matchMedia('(max-width: 899px)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isVisible =
      top >= list.scrollTop &&
      card.offsetTop + card.offsetHeight <= list.scrollTop + list.clientHeight
    if (isMobile || !isVisible) list.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
  }, 260)
  return () => clearTimeout(timer)
}, [selectedId])
```

- When the user's location arrives after the page has loaded, the distances change and the list re-sorts. Make the cards slide to their new places instead of jumping: create `useReorder.ts` from **Appendix H** and call `useReorder(listRef, theaters.map((t) => t.id).join(), true)` in `TheaterList`.
- Fixes F7.

**Check:** hovering a card lifts its map label. With the list scrolled to the top, click the Royal Meenakshi pin: its card scrolls fully into view. For the re-sort, load with location denied, run `navigator.geolocation.getCurrentPosition = (cb) => cb({ coords: { latitude: 12.9, longitude: 77.6 } })` in the console, then click `Use my location`: Royal Meenakshi slides to the top and the other cards slide down.

---

## Phase 4: Mobile

### Task 11. A sheet you can drag
**Files:** new `src/utils/useSheetDrag.ts`, `TheaterList.tsx`, `TheaterList.css`, `App.css`

- Create the hook from **Appendix F**. In `TheaterList`, put `ref={panelRef}` and `{...handlers}` on the `<section>`. Change the `onToggleExpanded` prop to `setExpanded: (next: boolean) => void`.
- Wrap the handle and heading in `<div data-sheet-grip>`. The handle button still toggles on tap.
- Replace the mobile `max-height` rules with:

```css
.theater-list-panel {
  height: 72dvh;
  transform: translateY(calc(100% - var(--sheet-peek)));
  transition: transform 0.36s var(--ease-drawer);
  touch-action: none;
  /* the solid part fills the gap when the sheet is pulled past its top */
  box-shadow: 0 24px 0 var(--bms-bg-soft), 0 -4px 24px rgba(0, 0, 0, 0.18);
}
.theater-list-panel.expanded { transform: none; touch-action: auto; }
.theater-list-panel:not(.expanded) .theater-list-scroll { overflow: hidden; }
[data-sheet-grip] { touch-action: none; }
[data-sheet-grip],
.theater-list-panel:not(.expanded) { user-select: none; -webkit-user-select: none; }
.sheet-handle { width: 100%; }
```

- In `App.css`, add `height: 100dvh` after `100vh`.

**Check:** at 375×812 the collapsed sheet shows the first card **including its showtimes**. Dragging or flicking up opens it, dragging the header down closes it, the list scrolls when open, and a drag never selects a card. Pulling past either end gives a little (24px at most) and springs back, without showing the map underneath.

### Task 12. Attribution and controls
**Files:** `TheaterList.css`, `MapView.css`

- Use `--panel-width` for the desktop list width instead of the hard-coded `400px`.
- Mobile map: hide the zoom buttons (pinch works) and lift the attribution:

```css
.map-view .maplibregl-ctrl-group { display: none; }
.map-view .maplibregl-ctrl-bottom-right { bottom: var(--sheet-peek); }
```

- Fixes F5.

**Check:** on mobile, the attribution button is visible and tappable while the sheet is collapsed, and there are no zoom buttons. On desktop, the zoom buttons and attribution are both fully visible.

---

## Phase 5: Polish

### Task 13. Filter chips
**Files:** `FilterChips.tsx`, `FilterChips.css`

- Replace the dot with `<MakiIcon name={opt.key} />`. It inherits the chip's text colour.
- On: background in the category colour, white text and icon, no border. Off: white, grey text and icon, `--bms-border`.
- 36px high, `500 13px`. Active: `scale(0.96)`.
- Add a count, for example `Food 3`, for the selected theater regardless of filters.

**Check:** you can tell on from off at a glance. Toggling Food adds or removes only the orange pins, and the counts match the map.

### Task 14. Favourites
**Files:** `App.tsx`, `TheaterList.tsx`, `TheaterCard.tsx`, `TheaterCard.css`

- Make the hit area 40×40 without making the card taller (use negative margins), and replace the lopsided hand-drawn heart with `<MakiIcon name="heart" />`. Maki only has a filled heart, so make the outline version in CSS:

```css
.favorite-btn .maki svg { width: 20px; height: 20px; overflow: visible; fill: none; stroke: currentColor; stroke-width: 1.1; }
.favorite-btn-active .maki svg { fill: currentColor; }
```

- On favouriting, scale 1 → 1.25 → 1 over 250ms.
- Lift the state to `App.tsx` as a `Set<string>`, saved to `localStorage` under `bms-map-favourites` in a `try/catch`.

**Check:** the heart is symmetrical, animates once when added, survives a reload, and doesn't select the theater.

### Task 15. Opening sequence
**Files:** `App.tsx`, `TheaterList.tsx`, `TheaterCard.tsx`, `TheaterCard.css`

The theater pins drop onto the map from nearest to farthest while the matching cards rise in the same order. It shows, before anyone clicks, that the list and the map are the same theaters. It plays once per page load, starts within about a second and lasts about a second.

- In `App.tsx`, call `const { intro, start } = useIntro()`. Pass `intro={intro}` and `onReady={start}` to `MapView`, and `intro={intro}` to `TheaterList`. The map side is already in Appendices D and E.
- In `TheaterList`, put `data-intro={intro}` on `.theater-list-scroll` and pass each card its `index`. Change `useReorder`'s last argument to `intro === 'done'`, so a re-sort can't collide with the opening.
- In `TheaterCard`, set `style={{ '--i': index } as React.CSSProperties}` on the root element.
- Add to `TheaterCard.css`. The delay must stay identical to the pins' delay in `MapView.css`:

```css
[data-intro='pending'] .theater-card { opacity: 0; }
[data-intro='playing'] .theater-card {
  animation: card-in 0.42s var(--ease-out) backwards;
  animation-delay: calc(120ms + var(--i) * 60ms);
}
@keyframes card-in {
  from { opacity: 0; transform: translateY(16px); }
}
```

- The header, date strip and sheet show immediately and don't animate. Don't replay the sequence when the date, filters, sorting or selection change.

**Check:**
- Reload: each card and its pin arrive together, nearest first.
- In the Network panel, block `tiles.openfreemap.org` and reload: cards and pins still appear within about 2 seconds, even with no map behind them. Unblock it afterwards.
- Change the date, then select and deselect a theater: the sequence does not replay.
- With reduced motion on, reload and select a theater: cards, pins, ring and places all appear without moving. Short fades are fine.

### Task 16. Page details and docs
**Files:** `index.html`, `public/favicon.svg`, `public/icons.svg`, `CLAUDE.md`, `DESIGN_DECISIONS.md`

- Replace the favicon with a red (`#f84464`) rounded square containing Maki's `marker` in white (copy the path from `node_modules/@mapbox/maki/icons/marker.svg`). Don't copy BookMyShow's logo.
- Delete `public/icons.svg` if `grep -r "icons.svg" src index.html` finds nothing.
- Add `<meta name="theme-color" content="#ffffff">` and a description that includes "Unofficial concept".
- In `CLAUDE.md`, remove the "Planned redesign" section and the "until then" and "fixed by Task 3" notes.
- Update `CLAUDE.md` for the new behaviour: Maki as the only icon source (its "new place category" steps should now point to `icons.ts`), no theater selected at load, the new files, 7 theaters, the tilt and 1 km walking ring, the opening sequence, and the drag sheet. In `DESIGN_DECISIONS.md`, update the card section and note why `ENG`, the price chip and the red sold-out state were removed.

**Check:** the tab icon is red. Run `npm run build`, confirm `ls dist/assets | grep worker` prints a file, then open `npm run preview` and see the map load.

---

## Final acceptance

- [ ] At 1440×900: load, hover a card, select it, pick a showtime, toggle a filter, press Escape. Every step responds visibly on both the list and the map.
- [ ] At 375×812: the same, using the sheet.
- [ ] At 899px and 900px wide, the layout switches cleanly with no overlaps.
- [ ] Keyboard only: every control is reachable with a visible focus ring.
- [ ] Selecting a theater feels like one continuous move: fly, tilt, ring, pins.
- [ ] With reduced motion on, nothing moves or scales. Short fades are fine.
- [ ] The info button next to the logo is visible at both sizes and opens the About modal.
- [ ] Next to the reference screenshot, the wordmark, date tile, card and showtimes look like the same product.

## Deliberately left out

3D buildings (building height data for Bengaluru is unreliable), a custom map palette, and a ticket-shaped card were considered and dropped. Don't add them.

Search, sign-in, the category navigation, price and time filters, and seat booking. They're in the reference, but non-working controls would weaken a prototype about location.

---

## Appendices

All the appendix code was run in a test copy of this app on desktop and mobile, including dragging the sheet with a mouse and a simulated reduced-motion setting. It has not been tried on a real phone.

### Appendix A. `src/data/places.json`

```json
[
  { "id": "p1", "theaterId": "t1", "name": "Truffles", "type": "restaurant", "lat": 12.9334, "lng": 77.6151, "rating": 4.4 },
  { "id": "p2", "theaterId": "t1", "name": "Third Wave Coffee", "type": "cafe", "lat": 12.9305, "lng": 77.6110, "rating": 4.2 },
  { "id": "p3", "theaterId": "t1", "name": "Nexus Mall Parking", "type": "parking", "lat": 12.9333, "lng": 77.6075, "rating": 3.9 },
  { "id": "p4", "theaterId": "t1", "name": "Hosur Road Roasters", "type": "cafe", "lat": 12.9403, "lng": 77.6165, "rating": 4.4 },
  { "id": "p5", "theaterId": "t1", "name": "Meghana Foods", "type": "restaurant", "lat": 12.9276, "lng": 77.6154, "rating": 4.3 },
  { "id": "p6", "theaterId": "t1", "name": "Koramangala Social Kitchen", "type": "restaurant", "lat": 12.9286, "lng": 77.6066, "rating": 4.1 },
  { "id": "p7", "theaterId": "t1", "name": "The Reading Room Cafe", "type": "cafe", "lat": 12.9414, "lng": 77.6101, "rating": 4.0 },

  { "id": "p8", "theaterId": "t2", "name": "Rasovara", "type": "restaurant", "lat": 13.0103, "lng": 77.5594, "rating": 4.3 },
  { "id": "p9", "theaterId": "t2", "name": "Orion Lakeside Cafe", "type": "cafe", "lat": 13.0066, "lng": 77.5564, "rating": 4.2 },
  { "id": "p10", "theaterId": "t2", "name": "Orion Mall Parking", "type": "parking", "lat": 13.0089, "lng": 77.5514, "rating": 4.0 },
  { "id": "p11", "theaterId": "t2", "name": "West of Chord Coffee", "type": "cafe", "lat": 13.0175, "lng": 77.5579, "rating": 4.3 },
  { "id": "p12", "theaterId": "t2", "name": "Rajajinagar Dosa House", "type": "restaurant", "lat": 13.0059, "lng": 77.5612, "rating": 4.4 },
  { "id": "p13", "theaterId": "t2", "name": "Lakeside Grill", "type": "restaurant", "lat": 13.0040, "lng": 77.5514, "rating": 4.1 },
  { "id": "p14", "theaterId": "t2", "name": "Brigade Bakehouse", "type": "cafe", "lat": 13.0171, "lng": 77.5515, "rating": 4.0 },

  { "id": "p15", "theaterId": "t3", "name": "Empire Restaurant", "type": "restaurant", "lat": 12.9690, "lng": 77.6103, "rating": 4.1 },
  { "id": "p16", "theaterId": "t3", "name": "Starbucks MG Road", "type": "cafe", "lat": 12.9678, "lng": 77.6057, "rating": 4.3 },
  { "id": "p17", "theaterId": "t3", "name": "Garuda Mall Parking", "type": "parking", "lat": 12.9711, "lng": 77.6029, "rating": 3.8 },
  { "id": "p18", "theaterId": "t3", "name": "Church Street Coffee House", "type": "cafe", "lat": 12.9764, "lng": 77.6128, "rating": 4.5 },
  { "id": "p19", "theaterId": "t3", "name": "Nagarjuna", "type": "restaurant", "lat": 12.9642, "lng": 77.6095, "rating": 4.2 },
  { "id": "p20", "theaterId": "t3", "name": "Residency Road Tandoor", "type": "restaurant", "lat": 12.9667, "lng": 77.6011, "rating": 4.0 },
  { "id": "p21", "theaterId": "t3", "name": "Brigade Road Bakes", "type": "cafe", "lat": 12.9786, "lng": 77.6068, "rating": 4.1 },

  { "id": "p22", "theaterId": "t4", "name": "Chili's", "type": "restaurant", "lat": 12.9957, "lng": 77.6994, "rating": 4.0 },
  { "id": "p23", "theaterId": "t4", "name": "Cafe Coffee Day", "type": "cafe", "lat": 12.9924, "lng": 77.6961, "rating": 3.9 },
  { "id": "p24", "theaterId": "t4", "name": "Phoenix Marketcity Parking", "type": "parking", "lat": 12.9951, "lng": 77.6915, "rating": 4.0 },
  { "id": "p25", "theaterId": "t4", "name": "Costa Coffee", "type": "cafe", "lat": 13.0030, "lng": 77.6988, "rating": 4.1 },
  { "id": "p26", "theaterId": "t4", "name": "Punjab Grill", "type": "restaurant", "lat": 12.9903, "lng": 77.6996, "rating": 4.4 },
  { "id": "p27", "theaterId": "t4", "name": "Whitefield Curry Kitchen", "type": "restaurant", "lat": 12.9903, "lng": 77.6909, "rating": 4.2 },
  { "id": "p28", "theaterId": "t4", "name": "Mahadevapura Brew Bar", "type": "cafe", "lat": 13.0032, "lng": 77.6924, "rating": 4.3 },
  { "id": "p29", "theaterId": "t4", "name": "Open Parking Lot 2", "type": "parking", "lat": 12.9977, "lng": 77.7033, "rating": 3.7 },

  { "id": "p30", "theaterId": "t5", "name": "Bannerghatta Biryani", "type": "restaurant", "lat": 12.8978, "lng": 77.5999, "rating": 4.1 },
  { "id": "p31", "theaterId": "t5", "name": "Hulimavu Coffee Bar", "type": "cafe", "lat": 12.8957, "lng": 77.5952, "rating": 4.0 },
  { "id": "p32", "theaterId": "t5", "name": "Meenakshi Mall Parking", "type": "parking", "lat": 12.8978, "lng": 77.5910, "rating": 3.9 },
  { "id": "p33", "theaterId": "t5", "name": "Two Cups Cafe", "type": "cafe", "lat": 12.9057, "lng": 77.5995, "rating": 4.2 },
  { "id": "p34", "theaterId": "t5", "name": "Arekere Andhra Meals", "type": "restaurant", "lat": 12.8933, "lng": 77.5998, "rating": 4.3 },
  { "id": "p35", "theaterId": "t5", "name": "Hulimavu Noodle House", "type": "restaurant", "lat": 12.8929, "lng": 77.5908, "rating": 3.9 },
  { "id": "p36", "theaterId": "t5", "name": "Lakeview Bakery Cafe", "type": "cafe", "lat": 12.9062, "lng": 77.5932, "rating": 4.4 },

  { "id": "p37", "theaterId": "t6", "name": "JP Nagar Thali House", "type": "restaurant", "lat": 12.9080, "lng": 77.6045, "rating": 4.3 },
  { "id": "p38", "theaterId": "t6", "name": "Vega City Coffee Bar", "type": "cafe", "lat": 12.9040, "lng": 77.6013, "rating": 4.1 },
  { "id": "p39", "theaterId": "t6", "name": "Vega City Parking", "type": "parking", "lat": 12.9058, "lng": 77.5970, "rating": 4.0 },
  { "id": "p40", "theaterId": "t6", "name": "Corner Table Cafe", "type": "cafe", "lat": 12.9156, "lng": 77.6024, "rating": 4.4 },
  { "id": "p41", "theaterId": "t6", "name": "Ring Road Kebabs", "type": "restaurant", "lat": 12.9029, "lng": 77.6059, "rating": 4.0 },
  { "id": "p42", "theaterId": "t6", "name": "Dollars Colony Diner", "type": "restaurant", "lat": 12.9010, "lng": 77.5975, "rating": 4.2 },
  { "id": "p43", "theaterId": "t6", "name": "South End Espresso", "type": "cafe", "lat": 12.9138, "lng": 77.5960, "rating": 4.2 },

  { "id": "p44", "theaterId": "t7", "name": "Malleshwaram Tiffin Room", "type": "restaurant", "lat": 13.0077, "lng": 77.5748, "rating": 4.5 },
  { "id": "p45", "theaterId": "t7", "name": "Sampige Filter Coffee", "type": "cafe", "lat": 13.0054, "lng": 77.5704, "rating": 4.4 },
  { "id": "p46", "theaterId": "t7", "name": "Mantri Square Parking", "type": "parking", "lat": 13.0089, "lng": 77.5674, "rating": 3.8 },
  { "id": "p47", "theaterId": "t7", "name": "Temple Street Cafe", "type": "cafe", "lat": 13.0151, "lng": 77.5763, "rating": 4.1 },
  { "id": "p48", "theaterId": "t7", "name": "Margosa Road Meals", "type": "restaurant", "lat": 13.0029, "lng": 77.5746, "rating": 4.2 },
  { "id": "p49", "theaterId": "t7", "name": "Eighth Cross Chaat", "type": "restaurant", "lat": 13.0050, "lng": 77.5647, "rating": 4.3 },
  { "id": "p50", "theaterId": "t7", "name": "Old Library Coffee", "type": "cafe", "lat": 13.0166, "lng": 77.5702, "rating": 4.3 }
]
```

### Appendix B. `src/icons.ts` and `src/components/MakiIcon.tsx`

`src/icons.ts`:

```ts
// Maki icons by Mapbox (CC0): https://labs.mapbox.com/maki-icons/
// Imported one by one so only these files end up in the bundle.
import cafe from '@mapbox/maki/icons/cafe.svg?raw'
import heart from '@mapbox/maki/icons/heart.svg?raw'
import parking from '@mapbox/maki/icons/parking.svg?raw'
import restaurant from '@mapbox/maki/icons/restaurant.svg?raw'

// Drop the XML prolog and the ids, which would repeat for every icon on the page
const clean = (svg: string) =>
  svg
    .slice(svg.indexOf('<svg'))
    .replace(/ id="[^"]*"/g, '')
    .replace('<svg', '<svg aria-hidden="true"')

// The first three keys match PlaceType, so a place's type is also its icon name
export const MAKI = {
  restaurant: clean(restaurant),
  cafe: clean(cafe),
  parking: clean(parking),
  heart: clean(heart),
}
```

`src/components/MakiIcon.tsx`:

```tsx
import { MAKI } from '../icons'

/** For React components. The map markers use the MAKI strings directly. */
export default function MakiIcon({ name }: { name: keyof typeof MAKI }) {
  return <span className="maki" dangerouslySetInnerHTML={{ __html: MAKI[name] }} />
}
```

### Appendix C. Append to `src/utils/geolocation.ts`

```ts
/** Straight-line distance x 1.3 for real streets, at 80 m per minute. */
export function walkMinutes(a: Coords, b: Coords): number {
  return Math.max(1, Math.round((haversineKm(a, b) * 1000 * 1.3) / 80))
}
```

### Appendix D. `src/components/MapView.tsx`

```tsx
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// Vite doesn't statically discover the worker file maplibre-gl loads at runtime,
// so it gets dropped from the production build unless we import + register it explicitly.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useEffect, useRef } from 'react'
import type { IntroState } from '../utils/useIntro'
import { MAKI } from '../icons'
import type { Place, Theater } from '../types'
import type { Coords } from '../utils/geolocation'
import { BENGALURU_CENTER, haversineKm, walkMinutes } from '../utils/geolocation'
import './MapView.css'

maplibregl.setWorkerUrl(maplibreWorkerUrl)

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
const MOBILE = '(max-width: 899px)'
const SHEET_PEEK = 208 // keep in sync with --sheet-peek in theme.css

const RING_KM = 1
const RING_MS = 900
const PLACE_FADE_MS = 120 // keep in sync with .is-out in MapView.css
const RING_SOURCE = 'walk-ring'

const PLACE_LABELS: Record<Place['type'], string> = {
  restaurant: 'Food',
  cafe: 'Cafe',
  parking: 'Parking',
}

const easeOut = (t: number) => 1 - (1 - t) ** 3

/** A circle on the ground as a polygon, so it tilts with the map. */
function circle(center: Coords, km: number): Parameters<maplibregl.GeoJSONSource['setData']>[0] {
  const dLat = km / 111.195
  const dLng = dLat / Math.cos((center.lat * Math.PI) / 180)
  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI
    return [center.lng + dLng * Math.cos(a), center.lat + dLat * Math.sin(a)]
  })
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

function showAll(map: maplibregl.Map, theaters: Theater[], user: Coords | null, duration: number) {
  const bounds = new maplibregl.LngLatBounds()
  theaters.forEach((t) => bounds.extend([t.lng, t.lat]))
  if (user) bounds.extend([user.lng, user.lat])
  map.fitBounds(bounds, { padding: 48, maxZoom: 13, pitch: 0, duration })
}

export default function MapView({
  theaters,
  places,
  selectedTheaterId,
  hoveredTheaterId,
  onSelectTheater,
  userCoords,
  intro = 'done',
  onReady,
}: {
  theaters: Theater[]
  places: Place[]
  selectedTheaterId: string | null
  hoveredTheaterId: string | null
  onSelectTheater: (id: string) => void
  /** null when we don't know where the user really is */
  userCoords: Coords | null
  /** Opening sequence state, see useIntro */
  intro?: IntroState
  /** Called once the base map has been drawn */
  onReady?: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const theaterMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map())
  const placeMarkersRef = useRef(
    new Map<string, { km: number; marker: maplibregl.Marker }>(),
  )
  // The walking ring around the selected theater, and how far it has spread
  const ringRef = useRef<{ center: Coords; km: number } | null>(null)

  // Draw the ring at its current size and reveal the places it has reached
  const drawRing = () => {
    const ring = ringRef.current
    mapRef.current
      ?.getSource<maplibregl.GeoJSONSource>(RING_SOURCE)
      ?.setData(ring ? circle(ring.center, ring.km) : { type: 'FeatureCollection', features: [] })
    placeMarkersRef.current.forEach(({ km, marker }) => {
      marker.getElement().classList.toggle('is-in', !!ring && ring.km >= Math.min(km, RING_KM))
    })
  }

  // Init map once
  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return

    const map = new maplibregl.Map({
      container,
      style: MAP_STYLE,
      center: [BENGALURU_CENTER.lng, BENGALURU_CENTER.lat],
      zoom: 11,
      attributionControl: { compact: true },
    })
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')

    // Keep the camera's centre inside the part of the map that isn't covered
    const mq = window.matchMedia(MOBILE)
    const applyPadding = () =>
      map.setPadding({ top: 56, right: 0, left: 0, bottom: mq.matches ? SHEET_PEEK : 0 })
    applyPadding()
    mq.addEventListener('change', applyPadding)

    // City-level zoom collapses theater labels to small circles
    const applyZoomClass = () => container.classList.toggle('is-far', map.getZoom() < 11.5)
    applyZoomClass()
    map.on('zoom', applyZoomClass)

    map.on('style.load', () => {
      const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id
      map.addSource(RING_SOURCE, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer(
        {
          id: 'walk-ring-fill',
          type: 'fill',
          source: RING_SOURCE,
          paint: { 'fill-color': '#f84464', 'fill-opacity': 0.05 },
        },
        firstLabel,
      )
      map.addLayer(
        {
          id: 'walk-ring-line',
          type: 'line',
          source: RING_SOURCE,
          paint: { 'line-color': '#f84464', 'line-opacity': 0.35, 'line-width': 1.5 },
        },
        firstLabel,
      )
      drawRing()
    })
    map.once('load', () => onReady?.())

    mapRef.current = map
    return () => {
      mq.removeEventListener('change', applyPadding)
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Changes only if the set of theaters changes, not when distances are recalculated
  const theaterKey = theaters
    .map((t) => t.id)
    .sort()
    .join()

  // Theater markers. DOM markers don't need the style to be loaded, so don't wait for it.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = theaterMarkersRef.current

    theaters.forEach((theater, i) => {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'theater-marker'
      el.setAttribute('aria-label', theater.name)

      el.style.setProperty('--i', String(i)) // nearest first, for the opening sequence

      // MapLibre owns `transform` on `el`; all our styling goes on this child.
      const pill = document.createElement('span')
      pill.className = 'theater-marker-pill'
      const chain = document.createElement('b')
      chain.textContent = theater.name.split(':')[0]
      chain.dataset.short = chain.textContent.slice(0, 4).toUpperCase()
      const price = document.createElement('span')
      price.className = 'theater-marker-price'
      price.textContent = theater.priceRange.split('-')[0].trim()
      pill.append(chain, price)
      el.append(pill)

      el.addEventListener('click', (e) => {
        e.stopPropagation()
        onSelectTheater(theater.id)
      })
      markers.set(
        theater.id,
        new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([theater.lng, theater.lat])
          .addTo(map),
      )
    })
    return () => {
      markers.forEach((m) => m.remove())
      markers.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theaterKey])

  // Selected / hovered state. Must stay below the effect that creates the markers.
  useEffect(() => {
    theaterMarkersRef.current.forEach((marker, id) => {
      const el = marker.getElement()
      el.classList.toggle('is-selected', id === selectedTheaterId)
      el.classList.toggle('is-hovered', id === hoveredTheaterId)
    })
  }, [selectedTheaterId, hoveredTheaterId, theaterKey])

  // Camera: tilt into the selected theater, then spread the walking ring.
  // With nothing selected, look straight down at the whole city.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const theater = theaters.find((t) => t.id === selectedTheaterId)
    map.stop()
    if (!theater) {
      showAll(map, theaters, userCoords, 800)
      return
    }

    let frame = 0
    const spread = () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const start = performance.now()
      const step = (now: number) => {
        const t = reduced ? 1 : Math.min(1, Math.max(0, (now - start) / RING_MS))
        ringRef.current = { center: theater, km: RING_KM * easeOut(t) }
        drawRing()
        if (t < 1) frame = requestAnimationFrame(step)
      }
      step(start)
    }

    const [west, south, east, north] = [-1, -1, 1, 1].map((sign, i) => {
      const dLat = RING_KM / 111.195
      return i % 2
        ? theater.lat + sign * dLat
        : theater.lng + (sign * dLat) / Math.cos((theater.lat * Math.PI) / 180)
    })
    // Listen before moving: with reduced motion the camera jumps immediately
    map.once('moveend', spread)
    map.fitBounds([west, south, east, north], {
      padding: 16,
      pitch: window.matchMedia(MOBILE).matches ? 30 : 45,
      duration: 1100,
    })

    return () => {
      map.off('moveend', spread)
      cancelAnimationFrame(frame)
      ringRef.current = null
      drawRing()
    }
    // Don't move the camera again just because distances were recalculated while
    // a theater is selected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTheaterId, selectedTheaterId ? null : userCoords])

  // Nearby place markers. Only touch what changed, so toggling one filter
  // doesn't make the other pins pop in again.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = placeMarkersRef.current
    const theater = theaters.find((t) => t.id === selectedTheaterId)

    const wanted = new Set(places.map((p) => p.id))
    markers.forEach(({ marker }, id) => {
      if (wanted.has(id)) return
      markers.delete(id)
      marker.getPopup()?.remove()
      marker.getElement().classList.add('is-out')
      setTimeout(() => marker.remove(), PLACE_FADE_MS)
    })

    places.forEach((place) => {
      if (markers.has(place.id)) return
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'place-marker'
      el.setAttribute('aria-label', `${place.name} (${PLACE_LABELS[place.type]})`)
      el.innerHTML = `<span class="place-marker-dot place-${place.type}">${MAKI[place.type]}</span>`

      const walk = theater ? ` · ${walkMinutes(theater, place)} min walk` : ''
      const popup = new maplibregl.Popup({ offset: 20, closeButton: false, className: 'place-popup' })
        .setHTML(
          `<strong>${place.name}</strong><span>${PLACE_LABELS[place.type]}${walk} · ★ ${place.rating.toFixed(1)}</span>`,
        )
      markers.set(place.id, {
        km: theater ? haversineKm(theater, place) : 0,
        marker: new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([place.lng, place.lat])
          .setPopup(popup)
          .addTo(map),
      })
    })
    // If the ring is already open (a filter was toggled), show them straight away.
    // The frame in between lets the pop-in transition run.
    const frame = requestAnimationFrame(drawRing)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places])

  useEffect(() => {
    const markers = placeMarkersRef.current
    return () => {
      markers.forEach(({ marker }) => marker.remove())
      markers.clear()
    }
  }, [])

  // User location: only drawn when it is real
  useEffect(() => {
    const map = mapRef.current
    if (!map || !userCoords) return
    const el = document.createElement('div')
    el.className = 'user-dot'
    const marker = new maplibregl.Marker({ element: el })
      .setLngLat([userCoords.lng, userCoords.lat])
      .addTo(map)
    return () => {
      marker.remove()
    }
  }, [userCoords])

  return <div ref={containerRef} className="map-view" data-intro={intro} />
}
```

### Appendix E. `src/components/MapView.css`

```css
.map-view {
  position: absolute;
  inset: 0;
}

/* MapLibre sets `transform` on marker elements. Never set transform on
   .theater-marker or .place-marker; style the child instead. */
.theater-marker,
.place-marker {
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
  font-family: var(--bms-font);
}
.place-marker { z-index: 1; }
.theater-marker { z-index: 2; }
.theater-marker.is-hovered { z-index: 3; }
.theater-marker.is-selected { z-index: 4; }

.theater-marker-pill {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  margin-bottom: 6px;
  padding: 0 10px;
  border-radius: 8px;
  background: var(--bms-red);
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  /* the white outline keeps neighbouring pins apart */
  box-shadow: 0 0 0 1.5px #fff, 0 2px 8px rgba(0, 0, 0, 0.3);
  transform-origin: 50% calc(100% + 6px);
  transition: transform 0.18s var(--ease-out), background 0.18s, color 0.18s;
}
.theater-marker-pill::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -4px;
  width: 10px;
  height: 10px;
  margin-left: -5px;
  background: inherit;
  border-radius: 0 0 2px 0;
  transform: rotate(45deg);
}

.theater-marker:hover .theater-marker-pill,
.theater-marker.is-hovered .theater-marker-pill { transform: scale(1.08); }

.theater-marker.is-selected .theater-marker-pill {
  transform: scale(1.15);
}

/* With a theater selected, the others step back so only one label is red */
.map-view:has(.theater-marker.is-selected) .theater-marker:not(.is-selected) .theater-marker-pill {
  background: var(--bms-bg);
  color: var(--bms-red-dark);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.18);
}

/* City-level zoom: drop the price and shrink */
.is-far .theater-marker:not(.is-selected) .theater-marker-price { display: none; }
.is-far .theater-marker:not(.is-selected) .theater-marker-pill {
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
}
.is-far .theater-marker:not(.is-selected) b { font-size: 0; }
.is-far .theater-marker:not(.is-selected) b::before {
  content: attr(data-short);
  font-size: 10px;
}

.place-marker-dot {
  display: grid;
  place-items: center;
  width: 27px; /* 23px inside the border, so a 15px icon centres on whole pixels */
  height: 27px;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
  opacity: 0;
  transform: scale(0.3);
  transition: opacity 0.16s, transform 0.32s cubic-bezier(0.3, 1.4, 0.5, 1);
}
.place-marker-dot svg {
  display: block;
  width: 15px;
  height: 15px;
  fill: #fff;
}
.place-restaurant { background: var(--color-restaurant); }
.place-cafe { background: var(--color-cafe); }
.place-parking { background: var(--color-parking); }

/* Added by MapView once the walking ring has reached this place */
.place-marker { pointer-events: none; }
.place-marker.is-in { pointer-events: auto; }
.place-marker.is-in .place-marker-dot { opacity: 1; transform: none; }
.place-marker.is-out { pointer-events: none; }
.place-marker.is-out .place-marker-dot {
  opacity: 0;
  transform: none;
  transition: opacity 0.12s var(--ease-out);
}

/* Opening sequence: hidden until it starts, then nearest theater first */
.map-view[data-intro='pending'] .theater-marker-pill,
.map-view[data-intro='pending'] .user-dot { opacity: 0; }
.map-view[data-intro='playing'] .theater-marker-pill {
  animation: pin-drop 0.42s var(--ease-out) backwards;
  animation-delay: calc(120ms + var(--i) * 60ms);
}
.map-view[data-intro='playing'] .user-dot { animation: dot-in 0.3s backwards; }
@keyframes pin-drop {
  from { opacity: 0; transform: translateY(-28px); }
}
@keyframes dot-in {
  from { opacity: 0; }
}

.user-dot {
  width: 16px;
  height: 16px;
  border: 3px solid #fff;
  border-radius: 50%;
  background: #1a73e8;
  box-shadow: 0 0 0 6px rgba(26, 115, 232, 0.2), 0 1px 4px rgba(0, 0, 0, 0.3);
}

.map-view .maplibregl-popup { z-index: 5; }
.place-popup .maplibregl-popup-content {
  display: grid;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 8px;
  box-shadow: var(--bms-shadow-lg);
  font: 400 12px/1.4 var(--bms-font);
  color: var(--bms-grey);
}
/* Grow from the pin. MapLibre owns the transform on the popup itself. */
.place-popup .maplibregl-popup-content {
  transform-origin: 50% 100%;
  transition: opacity 0.15s var(--ease-out), transform 0.15s var(--ease-out);
}
.place-popup.maplibregl-popup-anchor-top .maplibregl-popup-content { transform-origin: 50% 0; }
.place-popup.maplibregl-popup-anchor-left .maplibregl-popup-content { transform-origin: 0 50%; }
.place-popup.maplibregl-popup-anchor-right .maplibregl-popup-content { transform-origin: 100% 50%; }
.place-popup .maplibregl-popup-tip { transition: opacity 0.15s var(--ease-out); }
@starting-style {
  .place-popup .maplibregl-popup-content { opacity: 0; transform: scale(0.97); }
  .place-popup .maplibregl-popup-tip { opacity: 0; }
}
.place-popup strong {
  font-size: 13px;
  font-weight: 500;
  color: var(--bms-ink);
}

.maplibregl-ctrl-attrib { font-size: 10px; }
```

### Appendix F. `src/utils/useSheetDrag.ts`

```ts
import { useRef, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react'

const SHEET_PEEK = 208 // keep in sync with --sheet-peek in theme.css
const RUBBER = 0.2 // past either end, the sheet moves 20% as far as the finger
const RUBBER_MAX = 24 // px, matches the solid shadow under the sheet in TheaterList.css
const FLICK = 0.4 // px per ms

const isMobile = () => window.matchMedia('(max-width: 899px)').matches

function rubberBand(y: number, max: number) {
  if (y < 0) return Math.max(-RUBBER_MAX, y * RUBBER)
  if (y > max) return max + Math.min(RUBBER_MAX, (y - max) * RUBBER)
  return y
}

/** Spread `handlers` on the sheet's <section> and pass it `panelRef`. */
export function useSheetDrag(expanded: boolean, setExpanded: (next: boolean) => void) {
  const panelRef = useRef<HTMLElement>(null)
  const suppressClick = useRef(false)

  const onPointerDown = (down: ReactPointerEvent) => {
    suppressClick.current = false
    const panel = panelRef.current
    if (!panel || !down.isPrimary || !isMobile()) return
    // Expanded: only the grip drags, so the list can scroll. Collapsed: anywhere.
    if (expanded && !(down.target as Element).closest('[data-sheet-grip]')) return

    const max = panel.offsetHeight - SHEET_PEEK
    const base = expanded ? 0 : max
    let moved = false
    let velocity = 0
    let lastY = down.clientY
    let lastT = down.timeStamp

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== down.pointerId) return
      const dy = e.clientY - down.clientY
      if (!moved) {
        if (Math.abs(dy) < 6) return
        moved = true
        panel.style.transition = 'none'
      }
      velocity = (e.clientY - lastY) / Math.max(1, e.timeStamp - lastT)
      lastY = e.clientY
      lastT = e.timeStamp
      panel.style.transform = `translateY(${rubberBand(base + dy, max)}px)`
    }

    const onEnd = (e: PointerEvent) => {
      if (e.pointerId !== down.pointerId) return
      listeners.abort()
      if (!moved) return
      suppressClick.current = true
      // Hand back to the CSS classes, which animate to the nearest end
      panel.style.transition = ''
      panel.style.transform = ''
      // Holding still before letting go cancels the flick
      const flicked = Math.abs(velocity) > FLICK && e.timeStamp - lastT < 80
      const y = base + e.clientY - down.clientY
      setExpanded(flicked ? velocity < 0 : y < max / 2)
    }

    // On window, so a fast drag that leaves the sheet is still followed
    const listeners = new AbortController()
    const { signal } = listeners
    window.addEventListener('pointermove', onMove, { signal })
    window.addEventListener('pointerup', onEnd, { signal })
    window.addEventListener('pointercancel', onEnd, { signal })
  }

  // A drag that started on a card must not also select it
  const onClickCapture = (e: MouseEvent) => {
    if (!suppressClick.current) return
    suppressClick.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  return { panelRef, handlers: { onPointerDown, onClickCapture } }
}
```

### Appendix G. `src/utils/useIntro.ts`

```ts
import { useCallback, useEffect, useState } from 'react'

export type IntroState = 'pending' | 'playing' | 'done'

const MAX_WAIT_MS = 1000 // start anyway if the map is slow
const LENGTH_MS = 1100 // longest delay + longest animation, with a little slack

/**
 * Opening sequence, played once per page load. Call `start` when the map is
 * ready. The list and the map both read `intro`, so they move together.
 */
export function useIntro() {
  const [intro, setIntro] = useState<IntroState>('pending')
  const start = useCallback(() => setIntro((s) => (s === 'pending' ? 'playing' : s)), [])

  useEffect(() => {
    if (intro === 'done') return
    const timer =
      intro === 'pending'
        ? setTimeout(start, MAX_WAIT_MS)
        : setTimeout(() => setIntro('done'), LENGTH_MS)
    return () => clearTimeout(timer)
  }, [intro, start])

  return { intro, start }
}
```

### Appendix H. `src/utils/useReorder.ts`

```ts
import { useLayoutEffect, useRef, type RefObject } from 'react'

const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)' // --ease-in-out in theme.css

/**
 * Slides cards to their new places when the list order changes. The list must
 * be `position: relative` and every card needs a `data-theater-id`.
 */
export function useReorder(listRef: RefObject<HTMLElement | null>, order: string, enabled: boolean) {
  const lastTops = useRef(new Map<string, number>())
  const lastOrder = useRef(order)

  // Runs after every render, so the remembered positions stay current
  useLayoutEffect(() => {
    const changed = lastOrder.current !== order
    lastOrder.current = order
    const animate =
      changed && enabled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    listRef.current?.querySelectorAll<HTMLElement>('[data-theater-id]').forEach((card) => {
      const id = card.dataset.theaterId!
      const top = card.offsetTop
      const from = lastTops.current.get(id)
      lastTops.current.set(id, top)
      if (!animate || from === undefined || from === top) return
      card.animate(
        [{ transform: `translateY(${from - top}px)` }, { transform: 'none' }],
        { duration: 280, easing: EASE_IN_OUT },
      )
    })
  })
}
```
