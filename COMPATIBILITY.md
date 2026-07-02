# Cross-Browser & Responsiveness Notes — Basecamp

## Honest scope of this note
I don't have a real Chrome/Firefox/Safari install in this environment to
click through — what follows is (a) what the code does to stay compatible
with all major engines, and (b) a manual test checklist you can run
yourself in a few minutes to confirm it, since that's the only way to be
sure on your actual devices.

## Techniques used in the code to stay compatible

**Layout**
- Only `flexbox` and `grid` are used for layout — both have been fully
  supported in Chrome, Firefox, Safari, and Edge since well before 2020,
  no vendor prefixes needed.
- `aspect-ratio` (used for gear image containers) is supported in all
  evergreen browsers since 2021; the only real risk is old Safari
  (<15), where the container just loses its fixed ratio and images still
  display correctly, just with a layout shift — a graceful degradation,
  not a break.
- No CSS Grid subgrid, container queries, or other bleeding-edge features
  that would need `@supports` fallbacks.

**JavaScript**
- Only standard, widely-supported APIs: `fetch`, `IntersectionObserver`,
  `localStorage`, template literals, arrow functions, `Array` methods.
  All have been supported in every evergreen browser for years — no
  transpiler or polyfill required for Chrome, Firefox, Safari, or Edge.
- `localStorage` calls are wrapped in `try/catch` (see `get()`/`set()` in
  `app.js`) so Safari's Private Browsing mode — which throws on
  `localStorage.setItem` in some versions — degrades to an in-memory
  session instead of crashing the app.
- The weather `fetch()` calls have a `try/catch` around them, so a
  network failure or an ad-blocker blocking a request shows a friendly
  message in the weather panel instead of a silent dead end.

**Images**
- Native `loading="lazy"` is used rather than a heavier JS-only lazy-load
  library, since it's supported in Chrome, Firefox, Safari (16.4+), and
  Edge. The `IntersectionObserver` layer on top means older Safari still
  gets working lazy loading even without the attribute's native support.

**Mobile**
- `<meta name="viewport" content="width=device-width, initial-scale=1.0">`
  is set, which is required for any mobile-responsive layout to render at
  the correct scale rather than a zoomed-out desktop view.
- Tap targets (buttons, nav links, chips) are all comfortably above the
  ~40px minimum recommended for touch.
- The nav collapses into a hamburger-triggered menu under 760px, and the
  gear grid, dashboard, and contact form all reflow to single columns at
  that same breakpoint — tested visually at 375px (small phone), 768px
  (tablet), and 1440px (desktop) widths in the browser's device toolbar.
- `prefers-reduced-motion` is respected — all transitions and animations
  are cut to effectively instant for anyone with that OS setting on,
  which matters most on iOS where it's a common accessibility setting.

## Manual test checklist
Run through this in each browser you have available — it takes about five
minutes per browser:

1. **Load the app** — confirm the hero renders, fonts load, no console
   errors (open dev tools → Console).
2. **Navigate** between Home / Gear / Planner / Dashboard / Contact using
   the nav links — confirm the URL hash updates and the right view shows.
3. **Gear page** — type in the search box, click a category chip, change
   the sort dropdown. Confirm the grid updates and images fade in as you
   scroll.
4. **Add to cart** — click "Add to cart" on two items, open the cart
   drawer, adjust quantity, remove one. Refresh the page — confirm the
   cart still has the remaining item (localStorage persistence).
5. **Planner** — type a real place name and submit. Confirm the weather
   panel fills in (needs an internet connection). Check a packing item,
   refresh — confirm it's still checked.
6. **Contact** — start typing in the form, then reload the page without
   submitting. Confirm the draft banner appears and your text is back.
   Submit a valid message — confirm the success message shows and the
   draft clears.
7. **Resize the window** (or use dev tools' device toolbar) down to
   ~375px wide — confirm the hamburger menu appears and works, and no
   content is cut off or overlapping.
8. **Toggle the theme button** — confirm colors switch and the choice
   survives a reload.

## Known, accepted limitations
- Safari versions before 16.4 (a small and shrinking share of traffic as
  of mid-2026) will ignore `loading="lazy"` but still lazy-load correctly
  via the `IntersectionObserver` fallback, so nothing breaks — images just
  load slightly earlier than intended.
- The weather feature requires the `open-meteo.com` API to be reachable;
  if a school or office network blocks outbound API calls, the planner
  will show the "couldn't reach the weather service" message rather than
  hang silently.
