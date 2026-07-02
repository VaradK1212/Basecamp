# Performance Report — Basecamp

## Architecture choice: single-page app, hash routing
All five views (Home, Gear, Planner, Dashboard, Contact) live in one HTML
document and are shown/hidden with JavaScript based on `location.hash`.
After the first load, switching views costs **zero additional HTTP
requests** — no new HTML page is fetched. This directly targets "reduce
the number of HTTP requests."

## What was minimized
Two build artifacts exist for a reason:

| Folder | Purpose |
|---|---|
| `dev/` | Readable, commented source — `index.html`, `style.css`, `app.js` as separate files. Use this to keep editing the project. |
| `dist/` | Production build — `style.css` and `app.js` were minified (whitespace, comments, and redundant characters stripped) and then **inlined directly into `index.html`**. |

Measured savings from minification alone (before inlining):

- `style.css`: 15,488 → 13,737 bytes (**11% smaller**)
- `app.js`: 20,872 → 16,534 bytes (**21% smaller**)

Inlining the minified CSS and JS into `dist/index.html` then collapses what
would be **3 render-blocking file requests** (HTML + CSS + JS) into **1
request** for the whole app shell. Combined with the fonts stylesheet, a
production load of Basecamp makes only:

1. `index.html` (contains all markup, styles, and logic)
2. Google Fonts CSS + font files
3. Gear images (loaded lazily, see below)
4. Weather API calls (only when the planner form is submitted)

## Lazy loading images
Every gear photo uses the native `loading="lazy"` attribute, which every
major browser now honors without a polyfill. On top of that, `app.js` uses
an `IntersectionObserver` (`initImgObserver`) so the real image URL is only
written into `src` once a card is within 200px of the viewport — the
`<img>` starts with just a `data-src`, not a live request. Images fade in
via a `.loaded` class once they finish downloading, which avoids layout
jank while still keeping the network idle until it's needed.

## Reducing wasted work in JavaScript
- **Debounced search** (`debounce()`, 300ms) on the gear search box and
  contact-form draft autosave, so typing doesn't re-render the grid or
  hit `localStorage` on every keystroke.
- **`IntersectionObserver` for scroll-reveal** instead of a `scroll` event
  listener, so the browser only does the work when something actually
  enters view rather than on every pixel of scroll.
- Views that aren't visible are hidden with a class (`display:none`),
  not removed and rebuilt, so switching tabs is instant.
- The weather API call only fires on form submit, not on every keystroke
  or page load — no background polling.

## Load-order choices
- `<script>` is placed at the end of `<body>` (and marked `defer` in the
  dev build) so it never blocks the initial paint of the page.
- `rel="preconnect"` is set for the Google Fonts domains so the font
  request's connection setup happens in parallel with everything else,
  not after the CSS is parsed.
- CSS uses `aspect-ratio` on image containers so the layout doesn't shift
  once a lazy image finishes loading (no cumulative layout shift from
  images popping in at their natural size).

## What I'd still do for a real production deploy
These are documented rather than implemented, since they need a build
pipeline or a live server this environment doesn't provide:
- Self-host the two Google Fonts as `woff2` to drop an external DNS lookup.
- Serve gear images at multiple sizes with `srcset` so mobile doesn't
  download desktop-sized photos.
- Add a `Cache-Control` header / service worker so returning visitors
  don't even re-download `index.html`.
