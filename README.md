# MP Widget Theme

## What this is

A CSS override for Ministry Platform's built-in embeddable widgets, delivered via the `customcss` attribute, targeting `mpsandbox.sfcatholic.org` for validation before any production page is touched.

## Local testing

Serve the repo root on any static port and open `test/harness.html`. It
embeds `<mpp-user-login>` and `<mpp-event-finder>` with `customcss`
pointed at `http://localhost:8080/theme/mp-widgets.css`, confirm the
login button and event cards render with the new flat/bordered look
instead of MP's default shadowed blue.

**CORS note:** Ministry Platform's sandbox API (`GetCustomStyles`,
`GetSiteInfo`, `GetLabels`, the CSRF endpoint) only allows requests from
origins it already trusts, which an arbitrary local dev origin is not —
the widgets will fail to initialize at all otherwise. A browser launched
with web security disabled (e.g. Chromium's `--disable-web-security`
flag) works around this for local testing only; it has no bearing on
production, which runs on an origin MP already allows. This does **not**
affect the `customcss` mechanism itself, which loads via a `<link>` tag
and isn't subject to that CORS policy either way.

## Adding this to a widget

Add the `customcss` attribute to **every** widget tag embedded on the
site — there is no site-wide default:

```html
<mpp-event-finder customcss="https://cdn.jsdelivr.net/gh/Diocese-of-Sioux-Falls/mp-widget-theme@v1.0.0/theme/mp-widgets.css"></mpp-event-finder>
```

Also add this to any page that embeds a widget, so the brand font
loads:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
```

## Cutting a new release

After any change to `theme/mp-widgets.css`, bump a version, tag it, and
push the tag — jsDelivr serves a new tag immediately but caches a given
tag's content for a long time, so a content change always needs a new
tag, never a re-push of an old one.

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

## Scope & known gaps

- This stylesheet covers the selectors confirmed during this build:
  buttons, alerts, form fields, cards, and login chrome. The full MP
  default stylesheet (`mppw-widgetstyles.css`, ~123KB) has more
  selectors than were read during this project — extending coverage
  (tags/pills, per-widget edge cases like mission trips or household)
  is a reasonable future iteration, not required for this release.
- A `<select>`-based `.mppw-form-field__control` (e.g. the campus
  dropdown in `mpp-event-finder`) keeps MP's own default fill color —
  a more specific default rule for selects beats this file's
  `background-color` override. The border color and flat shape still
  apply; only the fill is MP's default near-white rather than pure
  white. Non-select form controls get the full override.

## Not verified here

The signed-in dropdown menu, and every widget requiring authentication or live MP data (giving, invoices, profile, groups, registration forms), were not visually verified during this build — the implementer had no sandbox login. Confirm these against a real logged-in session before rolling onto production pages.
