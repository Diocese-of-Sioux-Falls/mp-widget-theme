# MP Built-in Widget Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a single hosted CSS stylesheet that restyles Ministry
Platform's built-in embeddable widgets (flat, bordered-not-shadowed,
brand palette, gold as accent only) via the documented `customcss`
widget attribute, hosted on GitHub + jsDelivr, validated against the MP
sandbox.

**Architecture:** One CSS file (`theme/mp-widgets.css`), organized into
labeled sections (tokens, buttons, form fields, alerts, cards, dropdown
chrome), targeting the confirmed `mppw-`/`mpp-` class names and `:host`
CSS custom properties Ministry Platform's default widget stylesheet
exposes. No build step, no JS framework — this is a static stylesheet
plus a plain HTML test harness for manual/browser-driven verification
against the real sandbox widgets (`mpsandbox.sfcatholic.org`), since
there is no code logic to unit-test, only rendered style to confirm.

**Tech Stack:** Plain CSS, a static HTML test harness, git, GitHub
(`Diocese-of-Sioux-Falls` org), jsDelivr CDN. Verification uses a real
browser (via whatever browser-automation tool/skill is available in the
executing session) to inspect shadow-DOM computed styles — no Playwright
project, no package.json, no CI.

**Spec:** `docs/superpowers/specs/2026-12-09-mp-widget-restyle-design.md`

## Global Constraints

- CSS only — never modify, fork, or rebuild widget code; MP's widgets
  are vendor-owned custom elements rendered in **open Shadow DOM**.
- Delivery is the documented **per-widget-tag `customcss="<fully-qualified URL>"`
  attribute** — no org-wide/admin-level override exists.
- Brand palette (exact, from the spec): Primary Blue `#004C97`, Secondary
  Navy `#002855`, Accent Gold `#F1BE48`, Text Black `#2D2926`, Info
  `#009CDE`, Success `#86AD3F`, Error `#FF6D6A`.
- Gold (`#F1BE48`) is **accent-only** — never button fill with light
  text, never text on a light ground. It fails WCAG contrast at normal
  text sizes used as either.
- Aesthetic: flat (no gradients), borders instead of box-shadow, clean
  sans-serif typography, generous whitespace.
- Approved visual direction, with exact mockup values for every
  component below: https://claude.ai/artifact/79xDGc7q8nGnwZaT2m2LM8
- Host via GitHub (`Diocese-of-Sioux-Falls` org) + jsDelivr CDN, pinned
  to a **git tag** (never `@main`/`@latest` — jsDelivr caches branch
  refs aggressively).
- No MP sandbox login credentials are available to the implementer.
  Only unauthenticated/public widgets (`mpp-user-login` logged-out
  state, `mpp-event-finder`, `mpp-group-finder`) can be verified
  directly; everything else is verified by the token/class mechanism
  confirmed in Task 2, with final visual sign-off on authenticated
  widgets left to the project owner once embedded with real data.

## Review Focus

- **A widget whose default stylesheet defines a CSS custom property this
  file does not override** (e.g. a var outside the confirmed set) keeps
  MP's default color/shape instead of silently breaking — the override
  file must not assume it is the only source of truth for every token.
- **Gold used anywhere as a button fill or as text on a light
  background** (the one hard constraint from the spec) — must not
  appear in the stylesheet; Task 4's step explicitly checks for this.
- **The customcss file fails to load or 404s** (wrong jsDelivr tag,
  typo'd path) — the widget must still render with MP's own default
  styling, not break; this is inherent to the override-only approach,
  but the README must tell the embedder how to confirm the override
  actually applied (Task 7).
- **Class-selector overrides written against a guess that turns out
  false** (i.e., Task 2 finds the shadow root does NOT expose the
  default classes to the customcss file) — Tasks 4-6 must not ship dead
  CSS; each has an explicit fallback to custom-properties-only.
- **A long label or name overflowing a fixed-width element** (event
  titles, a long display name in the login dropdown) — flat bordered
  containers have less forgiving overflow behavior than MP's default
  shadowed cards; Task 5 and Task 6 each include a long-content check.

---

## File Structure

```
Events Rebuild/
├── theme/
│   └── mp-widgets.css        # the whole override stylesheet
├── test/
│   └── harness.html          # loads MPWidgets.js (sandbox) + local CSS via customcss
├── README.md                 # what this is, how to test, how to embed, how to release
└── docs/superpowers/
    ├── specs/2026-12-09-mp-widget-restyle-design.md
    └── plans/2026-12-09-mp-widget-restyle-plan.md
```

---

## Task 1: Repo scaffold

**Files:**
- Create: `README.md`
- Create: `theme/mp-widgets.css` (header comment only)
- Create: `test/harness.html` (empty shell, filled in Task 2)
- Create: `.gitignore`

**Interfaces:**
- Produces: the directory layout every later task writes into.

- [ ] **Step 1: Create `theme/mp-widgets.css` with a header comment only**

```css
/* Diocese of Sioux Falls — Ministry Platform widget theme
   Overrides MP's default widget styling via the `customcss` attribute.
   See README.md for how to embed and how to cut a new release. */
```

- [ ] **Step 2: Create `.gitignore`** with `.DS_Store`, `Thumbs.db`, `*.log`.

- [ ] **Step 3: Create `README.md`** with section headings only (filled in
  by later tasks): `# MP Widget Theme`, `## What this is`, `## Local
  testing`, `## Adding this to a widget`, `## Cutting a new release`.
  Under "What this is", write one paragraph: a CSS override for Ministry
  Platform's built-in embeddable widgets, delivered via the `customcss`
  attribute, targeting `mpsandbox.sfcatholic.org` for validation before
  any production page is touched.

- [ ] **Step 4: Create `test/harness.html`** — a minimal HTML shell that
  loads the sandbox loader:

```html
<!doctype html>
<html><head><meta charset="utf-8"><title>MP Widget Theme — Test Harness</title></head>
<body>
<script id="MPWidgets" src="https://mpsandbox.sfcatholic.org/widgets/dist/MPWidgets.js"></script>
</body></html>
```

- [ ] **Step 5: Verify the structure**

Run: `ls theme test README.md .gitignore`
Expected: all four paths listed, no errors.

- [ ] **Step 6: Commit**

```bash
git add README.md theme/mp-widgets.css test/harness.html .gitignore
git commit -m "chore: scaffold MP widget theme repo"
```

---

## Task 2: Confirm the shadow-DOM override mechanism (spike)

This settles the open question the spec flags: does a `customcss` file
reach the widget's internals via BEM class selectors (e.g. `.mppw-btn`),
or only via the `:host` custom properties the widget's own `:host`
block defines? The answer decides whether Tasks 4-6 may use class
selectors at all.

**Files:**
- Modify: `test/harness.html` (add one `<mpp-user-login>` tag)
- Create: `theme/mp-widgets.css` (temporary probe rules, removed at the
  end of this task)

**Interfaces:**
- Produces: a confirmed boolean fact (`CLASS_SELECTORS_APPLY: true|false`)
  that Tasks 4, 5, and 6 each branch on. Record it as a one-line comment
  at the top of `theme/mp-widgets.css`, e.g.
  `/* CLASS_SELECTORS_APPLY: true — confirmed via login widget 2026-12-09 */`.

- [ ] **Step 1: Add the probe widget to the harness**

In `test/harness.html`, add inside `<body>`, before the `MPWidgets`
script tag:

```html
<mpp-user-login customcss="http://localhost:8080/theme/mp-widgets.css"></mpp-user-login>
```

(Serve the repo root with any static file server on port 8080 for this
task, e.g. `python -m http.server 8080` or `npx serve -l 8080`.)

- [ ] **Step 2: Write a probe rule into `theme/mp-widgets.css`**

```css
:host {
  --form-btn-primary-bgcolor: #004C97;
}
.mppw-btn {
  border-radius: 20px !important;
}
```

(20px is a deliberately unmissable probe value — not a design decision,
just something visually obvious if it applies.)

- [ ] **Step 3: Open the harness in a browser and inspect**

Using whatever browser-automation tool is available in this session,
navigate to `http://localhost:8080/test/harness.html`, locate the
`<mpp-user-login>` element's shadow root, and inspect its rendered
"Sign In" button (`.mppw-btn` / `#loginButton`).

Expected, record both:
- Background color: should read as `#004C97` (confirms the `:host`
  custom-property path works — this one is expected to pass per the
  spec's own research).
- Border radius: if it reads `20px`, class selectors reach the shadow
  root — set `CLASS_SELECTORS_APPLY: true`. If it still reads MP's
  default `4px`, they do not — set `CLASS_SELECTORS_APPLY: false`.

- [ ] **Step 4: Remove the probe rules, leave the real custom-property
  override and the recorded fact**

```css
/* CLASS_SELECTORS_APPLY: <true|false> — confirmed via login widget, 2026-12-09 */

:host {
  --form-btn-primary-bgcolor: #004C97;
}
```

- [ ] **Step 5: Revert the harness probe tag**

Remove the `customcss` attribute's probe-specific content reference is
not needed — leave the `<mpp-user-login customcss="...">` tag in place;
Task 6 reuses it.

- [ ] **Step 6: Commit**

```bash
git add theme/mp-widgets.css test/harness.html
git commit -m "spike: confirm customcss shadow-DOM override mechanism"
```

---

## Task 3: Design tokens (`:host` custom properties)

**Files:**
- Modify: `theme/mp-widgets.css`

**Interfaces:**
- Consumes: `CLASS_SELECTORS_APPLY` fact from Task 2 (informational only
  for this task — these are custom properties, which Task 2 already
  confirmed apply regardless).
- Produces: the base token block every later task's class rules sit
  below in the same file (cascade order: tokens first).

- [ ] **Step 1: Write the base `:host` token overrides**, replacing MP's
  defaults with the approved palette:

```css
:host {
  --root-text-color: #2D2926;
  --root-font-face: 'Source Sans 3', system-ui, sans-serif;
  --primary: #004C97;
  --form-btn-primary-bgcolor: #004C97;
  --form-btn-primary-hover: #002855;
  --form-field-border: #B9C2CC;
  --form-field-borderradius: 4px;
  --box-shadow: none;
  --card-borderRadius: 8px;
  --card-primaryColor: #004C97;
  --card-row-borderRadius: 8px;
}
```

- [ ] **Step 2: Load a Google Fonts link for Source Sans 3**

Add to `test/harness.html`'s `<head>`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
```

(Production embed pages need the same link — note this in the README's
"Adding this to a widget" section now: step covered in Task 7.)

- [ ] **Step 3: Verify in browser**

Reload `http://localhost:8080/test/harness.html`. Using the
browser-automation tool, inspect the `<mpp-user-login>` shadow root's
`.mppw-component-container`: confirm computed `color` is `#2D2926` (not
MP's default `#565656`) and computed `font-family` includes `Source
Sans 3`.

- [ ] **Step 4: Confirm an untouched token still falls back to MP's
  default (Review Focus)**

This file intentionally does not override `--card-fontSize`. Inspect
any rendered `.mpp-card` element's computed `font-size`: confirm it
still reads MP's own default (`14px`), proving the override file layers
on top of MP's defaults rather than silently requiring every token be
restated.

- [ ] **Step 5: Commit**

```bash
git add theme/mp-widgets.css test/harness.html
git commit -m "feat: base design tokens (colors, font, flat shadow)"
```

---

## Task 4: Buttons and alerts

**Files:**
- Modify: `theme/mp-widgets.css`

**Interfaces:**
- Consumes: `CLASS_SELECTORS_APPLY` from Task 2.
- Produces: `.mppw-btn` / `.mppw-btn.secondary` and `.mppw-alert*` rules
  later tasks do not touch.

- [ ] **Step 1: If `CLASS_SELECTORS_APPLY: true`, write the button rules**
  (values from the approved preview):

```css
.mppw-btn {
  border-radius: 4px;
  box-shadow: none;
  font-weight: 700;
}
.mppw-btn.secondary {
  background: #fff;
  color: #004C97;
  border: 1.5px solid #004C97;
}
.mppw-btn.secondary:hover {
  background: #F5F8FB;
}
```

If `CLASS_SELECTORS_APPLY: false`, skip this step — the Task 3 `:host`
tokens (`--form-btn-primary-bgcolor`, etc.) already cover the primary
button; note in `theme/mp-widgets.css` as a comment that the secondary
(outline) button variant cannot be reached by this file and must be
raised with ACST if it matters.

- [ ] **Step 2: Write the alert rules** (same conditional: skip if class
  selectors don't apply, leaving MP's default pastel alerts):

```css
.mppw-alert {
  border-radius: 3px;
  border-left-width: 3px;
  border-top: none; border-right: none; border-bottom: none;
}
.mppw-alert__success { background: #EEF4E4; border-left-color: #86AD3F; }
.mppw-alert__warning { background: #FBF3DF; border-left-color: #F1BE48; }
.mppw-alert__danger  { background: #FDEAE8; border-left-color: #FF6D6A; }
.mppw-alert__info    { background: #E6F6FC; border-left-color: #009CDE; }
```

- [ ] **Step 3: Grep the file for gold misuse**

Run: `grep -n "F1BE48" theme/mp-widgets.css`
Expected: every match is a `border` or `border-left-color` property —
none is a `background` on an element with light text, and none is a
`color` value used for text. (This is the Review Focus check for gold
contrast.)

- [ ] **Step 4: Verify in browser**

On `http://localhost:8080/test/harness.html`, inspect the login
widget's "Sign In" button: confirm flat background (no box-shadow in
computed style) and `#004C97` fill (already covered by Task 3, confirm
it still holds). If `CLASS_SELECTORS_APPLY: true`, also confirm
`border-radius` reads `4px` (not MP's identical default — so this step
only proves the rule didn't break anything; real confirmation already
happened in Task 2).

- [ ] **Step 5: Commit**

```bash
git add theme/mp-widgets.css
git commit -m "feat: button and alert overrides"
```

---

## Task 5: Form fields and cards

**Files:**
- Modify: `theme/mp-widgets.css`
- Modify: `test/harness.html` (add `<mpp-event-finder>` as a second,
  public, probe widget — it exposes a filter form and event cards
  without requiring login)

**Interfaces:**
- Consumes: `CLASS_SELECTORS_APPLY` from Task 2.
- Produces: `.mppw-form-field__control` and `.mpp-card` rules.

- [ ] **Step 1: Add the event finder to the harness**

```html
<mpp-event-finder customcss="http://localhost:8080/theme/mp-widgets.css"></mpp-event-finder>
```

- [ ] **Step 2: If `CLASS_SELECTORS_APPLY: true`, write the form field
  and card rules:**

```css
.mppw-form-field__control {
  background: #fff;
  border: 1px solid #B9C2CC;
}
.mpp-card {
  border: 1px solid #E3E1DC;
  box-shadow: none;
}
```

If `false`, rely on the Task 3 `--form-field-border` /
`--card-borderRadius` tokens and skip; note the gap the same way as
Task 4.

- [ ] **Step 3: Long-content check (Review Focus)**

In the browser, inspect an event card in `<mpp-event-finder>` with the
longest title currently in the sandbox's event list. Confirm the title
wraps inside the card rather than overflowing its border — if it
overflows, add `overflow-wrap: break-word` to `.mpp-card`.

- [ ] **Step 4: Verify in browser**

Inspect `<mpp-event-finder>`'s filter input and an event card; confirm
flat borders (no box-shadow) and the hairline border color `#E3E1DC` /
`#B9C2CC` from computed styles, if `CLASS_SELECTORS_APPLY: true`.

- [ ] **Step 5: Commit**

```bash
git add theme/mp-widgets.css test/harness.html
git commit -m "feat: form field and card overrides"
```

---

## Task 6: Login widget chrome

**Files:**
- Modify: `theme/mp-widgets.css`

**Interfaces:**
- Consumes: `CLASS_SELECTORS_APPLY` from Task 2.
- Produces: `.mppw-loggedout--username`, `.mppw-login--dropdown`,
  `.mppw-login--list-item` rules. Last task to touch the stylesheet
  before release.

- [ ] **Step 1: If `CLASS_SELECTORS_APPLY: true`, write the login chrome
  rules:**

```css
.mppw-loggedout--username {
  border: 1px solid #D9D5CE;
  box-shadow: none;
}
.mppw-login--dropdown {
  background: #fff;
  border: 1px solid #D9D5CE;
  box-shadow: none;
}
.mppw-login--list-item:hover {
  background: #F5F8FB;
}
```

If `false`, note in the file that the login dropdown chrome cannot be
restyled beyond the Task 3 tokens.

- [ ] **Step 2: Long-content check (Review Focus)**

Inspect the logged-out "Sign In" button: it only ever shows fixed text,
so no overflow risk there. This step exists to record that it was
checked and found not applicable — no code change.

- [ ] **Step 3: Verify in browser**

Inspect `<mpp-user-login>` in its logged-out state only (no sandbox
credentials available to this implementer): confirm the button border
and absence of box-shadow in computed style.

- [ ] **Step 4: Note what's left for the project owner**

Add to `README.md` under a new `## Not verified here` heading: "The
signed-in dropdown menu, and every widget requiring authentication or
live MP data (giving, invoices, profile, groups, registration forms),
were not visually verified during this build — the implementer had no
sandbox login. Confirm these against a real logged-in session before
rolling onto production pages."

- [ ] **Step 5: Commit**

```bash
git add theme/mp-widgets.css README.md
git commit -m "feat: login widget chrome overrides"
```

---

## Task 7: Publish and document the release

**Files:**
- Modify: `README.md` (fill in the remaining section stubs from Task 1)
- Create: GitHub repo `Diocese-of-Sioux-Falls/<repo-name>`

**Interfaces:**
- Consumes: the finished `theme/mp-widgets.css` from Tasks 3-6.
- Produces: a public, tagged jsDelivr URL other embedders use.

- [ ] **Step 1: Fill in `README.md`'s "Local testing" section**

Document: serve the repo root on any static port, open
`test/harness.html`, confirm the login widget (and event finder, once
Task 5 lands) render with the new flat/bordered look instead of MP's
default shadowed blue.

- [ ] **Step 2: Fill in `README.md`'s "Adding this to a widget" section**

Document the exact pattern, with a real jsDelivr URL template:

```html
<mpp-event-finder customcss="https://cdn.jsdelivr.net/gh/Diocese-of-Sioux-Falls/<repo-name>@v1.0.0/theme/mp-widgets.css"></mpp-event-finder>
```

Note: the attribute must be added to **every** widget tag embedded on
the site — there is no site-wide default (per the spec's constraints).
Include the Google Fonts `<link>` from Task 3 as a prerequisite on any
page that embeds a widget.

- [ ] **Step 3: Fill in `README.md`'s "Cutting a new release" section**

Document: after any change to `theme/mp-widgets.css`, bump a version,
tag it, and push the tag — jsDelivr serves a new tag immediately but
caches a given tag's content for a long time, so a content change
always needs a new tag, never a re-push of an old one.

```bash
git tag v1.0.0
git push origin v1.0.0
```

- [ ] **Step 4: Create the GitHub repo**

```bash
gh repo create Diocese-of-Sioux-Falls/<repo-name> --private --source=. --remote=origin
```

(Confirm the exact `<repo-name>` with the project owner before this
step if it wasn't already settled — this plan does not fix one.)

- [ ] **Step 5: Push and tag the first release**

```bash
git push -u origin master
git tag v1.0.0
git push origin v1.0.0
```

- [ ] **Step 6: Verify the public jsDelivr URL resolves**

Fetch `https://cdn.jsdelivr.net/gh/Diocese-of-Sioux-Falls/<repo-name>@v1.0.0/theme/mp-widgets.css`
(e.g. via `curl -I`) and confirm `HTTP 200` with `content-type: text/css`.

- [ ] **Step 7: Confirm graceful fallback when the stylesheet is
  unreachable (Review Focus)**

In `test/harness.html`, temporarily point `customcss` at a URL that
404s (e.g. append `-missing` to the filename). Reload and confirm the
widget still renders with MP's own default styling rather than
breaking or appearing unstyled/broken — `customcss` is additive, so a
bad URL should be a silent no-op, not a failure. Revert the harness
back to the real local/jsDelivr URL afterward.

- [ ] **Step 8: Add a "Scope & known gaps" section to `README.md`**

Note: this stylesheet covers the selectors confirmed during this build
(buttons, alerts, form fields, cards, login chrome). The full MP
default stylesheet (`mppw-widgetstyles.css`, ~123KB) has more selectors
than were read during this project — extending coverage (tags/pills,
per-widget edge cases like mission trips or household) is a reasonable
future iteration, not required for this release.

- [ ] **Step 9: Final commit**

```bash
git add README.md
git commit -m "docs: document embedding and release process"
git push
```
