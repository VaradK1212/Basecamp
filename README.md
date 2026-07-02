# Basecamp — Capstone Project

A single-page outdoor gear rental and trip-planning app built with plain
HTML, CSS, and JavaScript — no frameworks, no backend.

## Run it
Open `dist/index.html` directly in a browser — it's fully self-contained
(styles and script are inlined) other than Google Fonts, gear photos, and
the live weather API. No build step or server required.

`dev/` holds the same app split into readable source files (`index.html`,
`style.css`, `app.js`) if you want to keep editing it.

## Features
- **Gear catalog** — search, category filters, price sort, all remembered
  between visits via `localStorage`
- **Cart** — add/remove/adjust quantity, persists across reloads
- **Wishlist** — heart any item, shows up on the dashboard
- **Trip planner** — live weather for any location via the Open-Meteo API,
  plus a packing checklist you can add to and check off
- **Dashboard** — a single view of your cart, wishlist, and packing
  progress
- **Contact form** — validated inline, autosaves a draft as you type
- **Dark/light theme**, remembered between visits
- **Single-page routing** via URL hash (`#gear`, `#planner`, etc.) — no
  full page reloads after the first load

## Performance & compatibility
See `PERFORMANCE.md` for what was minimized/lazy-loaded and why, and
`COMPATIBILITY.md` for the cross-browser and mobile-responsiveness notes
plus a manual test checklist.
