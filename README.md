# MP Widget Theme

## What this is

A CSS override for Ministry Platform's built-in embeddable widgets, delivered via the `customcss` attribute, targeting `mpsandbox.sfcatholic.org` for validation before any production page is touched.

## Local testing

Serve the repo root on **port 8080 specifically** (e.g. `python -m
http.server 8080`) and open `test/harness.html` — the harness's
`customcss` attributes are hardcoded to `http://localhost:8080/...`, so
a different port needs those URLs edited too. Confirm the login button
and event cards render with the new flat/bordered look instead of MP's
default shadowed blue.

**CORS note:** Ministry Platform's sandbox API (`GetCustomStyles`,
`GetSiteInfo`, `GetLabels`, the CSRF endpoint) only allows requests from
origins it already trusts, which an arbitrary local dev origin is not —
the widgets will fail to initialize at all otherwise. A browser launched
with web security disabled (e.g. Chromium's `--disable-web-security`
flag) works around this for local testing only; it has no bearing on
production, which runs on an origin MP already allows. This does **not**
affect the `customcss` mechanism itself, which loads via a `<link>` tag
and isn't subject to that CORS policy either way.

**Safety note:** never browse normally in a profile launched this way —
disabling web security removes a real security boundary for every site
that browser instance visits, not just the local harness. Use a
throwaway profile dedicated to this testing, e.g. Chromium's
`--user-data-dir=/tmp/mp-theme-testing`, and close it when done.

## Adding this to a widget

Add the `customcss` attribute to **every** widget tag embedded on the
site — there is no site-wide default:

```html
<mpp-event-finder customcss="https://cdn.jsdelivr.net/gh/Diocese-of-Sioux-Falls/mp-widget-theme@v1.1.0/theme/mp-widgets.css"></mpp-event-finder>
```

Also add this to any page that embeds a widget, so the brand font
loads:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
```

## Automated verification

`test/verify.js` drives a real headless browser against the real MP
sandbox widgets (login + event-finder, both reachable without
credentials) and asserts computed styles directly — colors, shadows,
border-radius, the focus ring, and that `customcss` 404ing falls back
to MP's own styling gracefully rather than breaking. Run it after a
one-time setup:

```bash
npm install   # pulls in Playwright, used only by this script
python -m http.server 8080   # serve the repo root; the harness's customcss URLs assume this port
npm run verify
```

Run it after any change to `theme/mp-widgets.css`, before cutting a new
release.

## Confirming the override actually applied

`customcss` fails silently — a typo'd tag or a 404'd URL just leaves MP's
default styling in place, with no error visible on the page. After
adding or changing a `customcss` attribute, confirm it for real:

1. Open DevTools on the page, find the widget's element in the Elements
   panel, and expand its `#shadow-root (open)`.
2. Confirm a `<link rel="stylesheet" href="...mp-widgets.css">` (or
   your jsDelivr URL) is present inside it, and check the Network tab
   that request returned `200`, not `404`.
3. Spot-check one computed style on a real element — e.g. a primary
   button's background should compute to `rgb(0, 76, 151)` (`#004C97`),
   not MP's default `rgb(74, 149, 236)`.

## Cutting a new release

After any change to `theme/mp-widgets.css`:

1. Bump a version, tag it, and push the tag:

   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

   jsDelivr serves a new tag immediately but caches a given tag's
   content for a long time, so a content change always needs a new tag,
   never a re-push of an old one. If a `cdn.jsdelivr.net` URL for a tag
   you just pushed still 404s, it's most likely a stale cached 404 from
   before the tag existed (jsDelivr caches a 404 response for about 10
   minutes) — force a refresh with the purge API instead of waiting it
   out:

   ```bash
   curl "https://purge.jsdelivr.net/gh/Diocese-of-Sioux-Falls/mp-widget-theme@vX.Y.Z/theme/mp-widgets.css"
   ```

2. **Update every embed.** Because each widget tag pins an exact tag in
   its `customcss` URL (`.../mp-widget-theme@vX.Y.Z/...`), a new release
   changes nothing on the live site until every `customcss` attribute on
   every page is edited to the new version — there is no "always latest"
   URL this project uses. Use "Confirming the override actually
   applied" above, on each page, after updating them.

## Scope & known gaps

- This stylesheet covers the selectors confirmed during this build:
  buttons, alerts (including their icons), form fields, cards, dropdown
  menus, and login chrome. The full MP default stylesheet
  (`mppw-widgetstyles.css`, ~123KB) has more selectors than were read
  during this project — extending coverage (tags/pills, per-widget edge
  cases like mission trips or household) is a reasonable future
  iteration, not required for this release.

## Not verified here

The signed-in dropdown menu, and every widget requiring authentication or live MP data (giving, invoices, profile, groups, registration forms), were not visually verified during this build — the implementer had no sandbox login. In particular, a long display name in the signed-in login dropdown (overflow behavior) could not be checked without a real session. Confirm these against a real logged-in session before rolling onto production pages.
