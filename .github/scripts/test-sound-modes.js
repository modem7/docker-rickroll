const { chromium } = require('playwright');

// Run against a default container (argument "allowed") and an OVERLAY=none
// one (argument "none").
const mode = process.argv[2];
if (mode !== 'allowed' && mode !== 'none') {
  throw new Error(`usage: node test-sound-modes.js <allowed|none>, got "${mode}"`);
}

const state = () => {
  const v = document.getElementById('video');
  const hidden = (id) => document.getElementById(id).classList.contains('hidden');
  return {
    muted: v.muted,
    paused: v.paused,
    title: document.title,
    decoy: !hidden('loading-screen') || !hidden('site-error') || !hidden('cookie-banner')
  };
};

async function expectState(page, expected, what) {
  let got;
  for (let i = 0; i < 50; i++) {
    got = await page.evaluate(state);
    if (Object.keys(expected).every((k) => got[k] === expected[k])) return;
    await page.waitForTimeout(100);
  }
  throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(got)}`);
}

(async () => {
  const args = mode === 'allowed' ? ['--autoplay-policy=no-user-gesture-required'] : [];
  const browser = await chromium.launch({ args });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/', { waitUntil: 'load' });
  const revealed = { muted: false, paused: false, title: 'Rickroll', decoy: false };

  if (mode === 'allowed') {
    await expectState(page, revealed, 'sound allowed, no interaction');
  } else {
    // No page.evaluate() before this wait ends: Playwright runs it as a
    // user gesture, which would let the load-time attempt through.
    await page.waitForTimeout(2000);
    await expectState(page, { muted: true, paused: false, title: 'Rickroll', decoy: false }, 'OVERLAY=none on load');
    await page.click('body');
    await expectState(page, revealed, 'OVERLAY=none after a click');
  }

  console.log(`OK: ${mode}`);
  await browser.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
