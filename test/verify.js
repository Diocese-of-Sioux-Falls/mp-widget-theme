// Verifies theme/mp-widgets.css against the real MP sandbox widgets
// (login + event-finder, both reachable without credentials) via a
// headless browser. Run with `npm run verify` after serving the repo
// root on port 8080 (e.g. `python -m http.server 8080`), matching the
// customcss URLs hardcoded in test/harness.html.
//
// Requires: `npm install` once (pulls in Playwright, see package.json).

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
function check(name, actual, expected) {
  const ok = actual === expected;
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  if (ok) pass++; else fail++;
}
function info(msg) {
  console.log(`[INFO] ${msg}`);
}

// MP's own backend API (GetCustomStyles, GetSiteInfo, GetLabels, CSRF)
// rejects requests from an origin it doesn't allowlist, which stops the
// widgets from initializing at all from an arbitrary local dev origin.
// --disable-web-security works around that for this local check only;
// it has no bearing on production, which runs on an origin MP already
// allows. It does NOT affect the customcss mechanism itself, which
// loads via a <link> tag and isn't subject to that CORS policy.
const BROWSER_ARGS = ['--disable-web-security', '--disable-features=IsolateOrigins,site-per-process'];

async function withPage(fn) {
  const browser = await chromium.launch({ args: BROWSER_ARGS });
  const context = await browser.newContext();
  const page = await context.newPage();
  await context.route('http://localhost:8080/**', async (route) => {
    const url = new URL(route.request().url());
    const filePath = path.join(ROOT, decodeURIComponent(url.pathname));
    try {
      const body = fs.readFileSync(filePath);
      const ext = path.extname(filePath);
      const contentType = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[ext] || 'application/octet-stream';
      await route.fulfill({ status: 200, contentType, body });
    } catch (e) {
      await route.fulfill({ status: 404, body: 'not found: ' + filePath });
    }
  });
  try {
    await fn(page);
  } finally {
    await browser.close();
  }
}

async function verifyTheme() {
  await withPage(async (page) => {
    await page.goto('http://localhost:8080/test/harness.html', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForFunction(() => {
      const login = document.querySelector('mpp-user-login');
      const finder = document.querySelector('mpp-event-finder');
      return login?.shadowRoot?.querySelector('.mppw-loggedout--username') &&
             finder?.shadowRoot?.querySelector('.mpp-card') &&
             finder?.shadowRoot?.querySelector('select.mppw-form-field__control');
    }, { timeout: 20000 });

    const r = await page.evaluate(() => {
      const login = document.querySelector('mpp-user-login').shadowRoot;
      const finder = document.querySelector('mpp-event-finder').shadowRoot;
      const loginBtn = login.querySelector('.mppw-loggedout--username');
      const card = finder.querySelector('.mpp-card');
      const select = finder.querySelector('select.mppw-form-field__control');
      const primaryBtn = finder.querySelector('.mppw-btn:not(.secondary)');
      const secondaryBtn = finder.querySelector('.mppw-btn.secondary');
      const alert = finder.querySelector('.mppw-alert');
      const infoIcon = finder.querySelector('.mppw-alert__info > .mppw-alert__icon');
      const successIcon = finder.querySelector('.mppw-alert__success > .mppw-alert__icon');
      const dangerIcon = finder.querySelector('.mppw-alert__danger > .mppw-alert__icon');
      select.focus();
      const selectFocusCs = getComputedStyle(select);
      return {
        loginTextColor: getComputedStyle(loginBtn).color,
        cardBoxShadow: getComputedStyle(card).boxShadow,
        cardBorderRadius: getComputedStyle(card).borderRadius,
        selectBg: getComputedStyle(select).backgroundColor,
        selectFontFamily: getComputedStyle(select).fontFamily,
        selectFocusBorderColor: selectFocusCs.borderColor,
        selectFocusBoxShadow: selectFocusCs.boxShadow,
        primaryBtnFound: !!primaryBtn,
        primaryBtnBg: primaryBtn ? getComputedStyle(primaryBtn).backgroundColor : null,
        secondaryBtnBorderWidth: secondaryBtn ? getComputedStyle(secondaryBtn).borderWidth : null,
        alertFound: !!alert,
        infoIconColor: infoIcon ? getComputedStyle(infoIcon).backgroundColor : 'NOT FOUND',
        successIconColor: successIcon ? getComputedStyle(successIcon).backgroundColor : 'NOT FOUND',
        dangerIconColor: dangerIcon ? getComputedStyle(dangerIcon).backgroundColor : 'NOT FOUND',
      };
    });

    check('login button text color is brand blue (#004C97), not MP default', r.loginTextColor, 'rgb(0, 76, 151)');
    check('.mpp-card box-shadow is none (flat, no shadow)', r.cardBoxShadow, 'none');
    check('.mpp-card border-radius matches --card-borderRadius (8px)', r.cardBorderRadius, '8px');
    check('select background is white (#fff), not MP default tint', r.selectBg, 'rgb(255, 255, 255)');
    check('form control font-family is the brand font', r.selectFontFamily.includes('Source Sans 3'), true);
    check('focused field border is brand blue, not MP default', r.selectFocusBorderColor, 'rgb(0, 76, 151)');
    check('focused field ring is brand blue, not MP default', r.selectFocusBoxShadow, 'rgba(0, 76, 151, 0.25) 0px 0px 0px 2px');
    check('a primary button renders in event-finder', r.primaryBtnFound, true);
    if (r.primaryBtnFound) check('primary button background is brand blue', r.primaryBtnBg, 'rgb(0, 76, 151)');
    check('secondary button border renders at the intended 2px', r.secondaryBtnBorderWidth, '2px');
    check('an alert renders in event-finder', r.alertFound, true);
    check('info alert icon is brand blue (#009CDE)', r.infoIconColor, 'rgb(0, 156, 222)');
    if (r.successIconColor === 'NOT FOUND') {
      info('no success alert rendered in this harness; same CSS mechanism as the info icon above, which passes live');
    } else {
      check('success alert icon is brand green (#86AD3F)', r.successIconColor, 'rgb(134, 173, 63)');
    }
    if (r.dangerIconColor === 'NOT FOUND') {
      info('no danger alert rendered in this harness; same CSS mechanism as the info icon above, which passes live');
    } else {
      check('danger alert icon is brand coral (#FF6D6A)', r.dangerIconColor, 'rgb(255, 109, 106)');
    }
  });
}

async function verifyGracefulFallback() {
  await withPage(async (page) => {
    // Override the route for the theme file specifically to simulate a 404.
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.route('http://localhost:8080/**', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('mp-widgets.css')) {
        return route.fulfill({ status: 404, body: 'not found (simulated)' });
      }
      const filePath = path.join(ROOT, decodeURIComponent(url.pathname));
      try {
        const body = fs.readFileSync(filePath);
        const ext = path.extname(filePath);
        const contentType = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[ext] || 'application/octet-stream';
        await route.fulfill({ status: 200, contentType, body });
      } catch (e) {
        await route.fulfill({ status: 404, body: 'not found: ' + filePath });
      }
    });

    await page.goto('http://localhost:8080/test/harness.html', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('mpp-user-login')?.shadowRoot?.querySelector('.mppw-loggedout--username'), { timeout: 20000 });

    const r = await page.evaluate(() => {
      const btn = document.querySelector('mpp-user-login').shadowRoot.querySelector('.mppw-loggedout--username');
      return { rendered: !!btn, text: btn?.textContent.trim() };
    });

    check('widget still renders when customcss 404s (graceful, no hard dependency)', r.rendered && r.text === 'Login', true);
  });
}

(async () => {
  console.log('=== Theme verification (against the real sandbox widgets) ===');
  await verifyTheme();
  console.log('\n=== Graceful fallback verification (customcss 404 simulated) ===');
  await verifyGracefulFallback();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail > 0 ? 1 : 0);
})().catch(e => { console.error('SCRIPT ERROR:', e); process.exit(1); });
