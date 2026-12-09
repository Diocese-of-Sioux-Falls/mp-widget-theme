# MP Built-in Widget Restyle — Design

**Status: approved.** Visual direction (flat, bordered-not-shadowed,
brand palette with gold as accent-only) mocked up and approved at
https://claude.ai/artifact/79xDGc7q8nGnwZaT2m2LM8. Also confirmed during
discovery: the account has admin access to create the repo under the
`Diocese-of-Sioux-Falls` GitHub org, and the login widget carries no
third-party/SSO-branded buttons, so it can be restyled freely.

## Intent & Why

The Diocese of Sioux Falls (sfcatholic.org) uses Ministry Platform's
built-in embeddable widgets — loaded on the public site via
`<script id="MPWidgets" src=".../widgets/dist/MPWidgets.js">` — for
things like login, event registration, giving, and forms. These ship
with Ministry Platform's default visual styling, which looks dated. The
goal is to restyle them to look modern, without touching the widgets'
own code (they're vendor-owned custom elements; MP doesn't expose their
source for editing) and without rebuilding them as custom components.

This is CSS-only, delivered through the mechanism Ministry Platform
itself documents for this purpose.

## Goals

- One hosted CSS stylesheet that overrides Ministry Platform's default
  widget appearance via the documented `customcss` attribute.
- Broad coverage of the common structural surface shared across widgets
  (buttons, form fields, cards/containers, alerts, dropdowns, calendar /
  event cards, the login widget) so that whichever specific widgets end
  up embedded inherit a consistent new look.
- A flat, minimal-shadow, clean-typography, gradient-free aesthetic,
  built on the org's existing brand palette (already recorded in the
  MPNext-Widgets-SF repo's CLAUDE.md):

  | Role | Hex |
  |---|---|
  | Primary (Blue) | `#004C97` |
  | Secondary (Navy) | `#002855` |
  | Accent (Gold) | `#F1BE48` |
  | Text (Black) | `#2D2926` |
  | Info (Light Blue) | `#009CDE` |
  | Success (Green) | `#86AD3F` |
  | Error (Coral) | `#FF6D6A` |

- A stable, versioned public URL for the stylesheet (GitHub repo under
  the Diocese-of-Sioux-Falls org + jsDelivr CDN).
- Validated against the MP sandbox (`mpsandbox.sfcatholic.org`) before
  any production page is touched.

## Non-goals

- Rebuilding or forking the widgets themselves (no React/web-component
  rewrite) — this is an override stylesheet only.
- The earlier custom Next.js embed-SDK idea (modeled on
  MPNext-Widgets-SF) — superseded by this CSS-only approach.
- The "auto-inject via one shared site-wide script" approach considered
  and rejected below.
- Rolling the finished stylesheet onto the live production site — that
  happens in a later pass, after sandbox validation. (Current production
  embed locations are out of scope for this pass; they'll be addressed
  once the stylesheet is validated.)
- Changing anything in Ministry Platform's server-side config (the
  `GetCustomStyles` endpoint, confirmed to return `[]`/unused for this
  org — not part of the mechanism we're using).

## Anti-goals

Would make this a failure even if technically "done":

- Looking like generic templated/AI-default UI: gradients, heavy
  glassmorphism, excessive rounded corners or drop shadows.
- Breaking widget functionality (forms, calendars, login flow) for the
  sake of appearance.
- A stylesheet so tightly bound to today's exact DOM/class names that a
  routine Ministry Platform widget update silently breaks the look with
  no visible, debuggable fallback.

## Constraints

- Widgets render inside an **open Shadow DOM** (confirmed via
  `UserLogin.js`: `attachShadow({mode:"open"})`). Only CSS reaching
  *inside* that shadow root can restyle the widget's internals.
- Confirmed stylable hooks:
  - CSS custom properties set in the widget's own `:host { ... }`
    blocks — e.g. `--form-btn-primary-bgcolor`, `--primary`,
    `--card-borderRadius`, `--root-font-face`, `--box-shadow`,
    `--form-field-border`. These are designed to be overridden.
  - BEM class names from the default stylesheet
    (`/widgets/Content/mppw-widgetstyles.css`) — e.g. `.mppw-btn`,
    `.mppw-btn.secondary`, `.mppw-form-field__control`, `.mpp-card`,
    `.mppw-alert` (+ `__success/__info/__warning/__danger` variants),
    `.mppw-dropdown-content`, `.mppw-component-container`,
    `.mpp-card-multiselect`, the `event-participant-*` family.
  - ACST's own walkthrough overrides `.mppw-btn` directly via a
    `customcss` file, which is evidence the custom stylesheet is loaded
    where it can reach these classes (i.e., effectively inside the
    shadow root, or equivalent) — but this should be confirmed
    empirically against the sandbox early, since if it turns out false,
    the class-selector overrides are dead weight and only the `:host`
    custom-property overrides would actually apply.
- The only documented attachment mechanism is the **per-widget-tag**
  `customcss="<fully-qualified URL>"` attribute (ACST help docs,
  "Widget Custom Configuration" + "Widgets Customization Walkthrough").
  There is no documented org-wide/admin-panel setting.
- No control over Ministry Platform's HTML structure or class names;
  they can change in a vendor update without notice.
- `customcss` is additive — existing widget attributes (`congregation-id`,
  etc.) must be left alone when the new attribute is added.

## Approaches considered

1. **Manual per-widget-tag `customcss` (chosen).** Host one stylesheet;
   add `customcss="..."` to each `<mpp-*>` tag on each page that embeds
   one. Exactly what ACST documents and supports. Needs each embed
   touched once, and a reminder to add the attribute to any widget
   embedded later.
2. **Auto-inject via one shared site-wide script.** A small script
   (added once to the site's shared header/custom-code area) that finds
   `mpp-*` elements and sets `customcss` on them automatically before
   the loader reads it, so nothing has to be touched per-embed, now or
   later. More scalable, but depends on loader timing ACST doesn't
   document, making it more fragile to a vendor update.

**Decision: Approach 1.** The number of current/likely embeds is small
(under ~10 pages) and each is directly editable, so the documented,
supported path is the right one. Approach 2 isn't ruled out forever —
if the embed count grows significantly, it's worth revisiting — but
isn't needed now.

## Decided (the builder's call is closed on these)

- **Repo / location:** this folder, pushed to a new GitHub repo under
  the `Diocese-of-Sioux-Falls` org (sibling to `MPNext-Widgets-SF`).
- **Hosting:** GitHub + jsDelivr CDN
  (`https://cdn.jsdelivr.net/gh/Diocese-of-Sioux-Falls/<repo>@<tag>/<file>.css`),
  pinned to a **git tag** per release rather than `@main`/`@latest` —
  jsDelivr caches branch references aggressively, and a tag is the
  reliable way to force a fresh fetch after an edit.
- **Palette source of truth:** reuse the hex values already established
  in MPNext-Widgets-SF's CLAUDE.md rather than re-deriving a palette.
- **Validation surface:** `mpsandbox.sfcatholic.org`, by manually adding
  `customcss` to widget embeds there (e.g. via the MP sandbox's own
  pages, or a disposable local HTML page that loads `MPWidgets.js`
  pointed at the sandbox) before anything touches production.
- **Aesthetic direction:** flat (no gradients), minimal/no box-shadow,
  clean typography, generous whitespace over decoration.

## Left to the builder

- The concrete selector-by-selector override values (exact flat-design
  token scale: border-radius, spacing, type scale/stack) within the
  agreed brand palette and "flat, minimal-shadow, no-gradient" brief —
  ordinary implementation detail, not something that needs another
  approval round.
- Confirming empirically (against the sandbox) whether class-selector
  overrides in the `customcss` file actually take effect inside the
  shadow root, or whether only `:host` custom-property overrides reach
  it — and adjusting the approach (custom-properties-first, or filing
  the discrepancy) if the class selectors turn out not to apply.
- Reading the full default stylesheet (`mppw-widgetstyles.css`, ~123KB,
  only partially read so far) to find any additional selectors worth
  covering beyond the ones already confirmed above.
- A short README: how to add `customcss` to a widget embed, and how to
  cut a new tag/version after an edit so jsDelivr serves the update.
