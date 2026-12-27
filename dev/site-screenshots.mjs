#!/usr/bin/env node
// The website's pictures of the Android apps: the player's page as the app
// on a phone, on a tablet and on a television opens it (player.html?app=1
// and ?tv=1, js/platform.js), in the sizes of such screens, with the mock
// server's invented catalogue. The page is the same one the apps show, so
// a desktop Chrome draws it; the apps' own player, which draws its controls
// over the picture natively, is not in sight in any of these views.
//
//   sh dev/mock/media.sh           once: renders the dummy media with ffmpeg
//   node dev/site-screenshots.mjs [view …]
//
// Into docs/img/android/ as WebP, or into KEPULI_SHOTS_DIR. The browser is
// the one of dev/store-screenshots.mjs: give it a port and a profile of
// your own (dev/AGENTS.md).

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startMockServer, PORT as MOCK_PORT, USER, PASS } from './mock/server.mjs';
import { ensureChrome, openPlayer, session, sleep, evaluate, waitFor } from './screenshot.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.KEPULI_SHOTS_DIR ? resolve(process.env.KEPULI_SHOTS_DIR) : join(ROOT, 'docs', 'img', 'android');

const PHONE = { address: '?app=1', width: 400, height: 844, scale: 2, touch: true };
const TABLET = { address: '?app=1', width: 1280, height: 800, scale: 1.5, touch: true };
// A 1080p television gives a page 960 × 540 at twice the density.
const TV = { address: '?tv=1', width: 960, height: 540, scale: 2, touch: false };

const CONNECTED = `document.querySelectorAll('#groups .group').length > 1 && document.getElementById('list-progress').hidden`;
const ROWS = `document.querySelectorAll('#list .row, #list .tile, #list [role=option]').length > 0 && document.getElementById('list-progress').hidden`;
const PLAYING = `(() => { const v = document.getElementById('video'); return v.readyState >= 2 && v.currentTime > 0.3 && !v.paused; })()`;

/** Presses the element under a container whose own text is the one asked for. */
const press = async (page, container, text) => {
  const find = `[...document.querySelectorAll('${container} *')].find((e) => e.children.length === 0 && e.textContent.trim() === ${JSON.stringify(text)})`;
  await waitFor(page, `Boolean(${find})`, `"${text}" in ${container}`);
  await evaluate(page, `(() => { const e = ${find}; (e.closest('.row, .group, button') || e).click(); })()`, { gesture: true });
};
/** A channel of Finland playing. The list draws only the rows in sight, so a
 *  low screen is given one from the top. */
const channel = async (page, name = 'Aurora One') => {
  await press(page, '#groups', 'Finland');
  await waitFor(page, ROWS, 'the channel list');
  await sleep(1500);                                   // programme data lands on the rows
  await press(page, '#list', name);
  await waitFor(page, PLAYING, 'the live stream');
  await sleep(2500);                                   // now and next under the picture
};
const list = async (page) => { await evaluate(page, `document.getElementById('compact-browse').click()`); await sleep(700); };
const guide = async (page) => {
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelectorAll('#epg-canvas *').length > 20`, 'the guide grid');
  await sleep(3000);                                   // the grid's own programme fetches
};

const VIEWS = {
  'phone-channels': [PHONE, async (page) => { await channel(page); await list(page); }],
  'phone-player': [PHONE, (page) => channel(page)],
  'phone-guide': [PHONE, async (page) => { await channel(page); await list(page); await guide(page); }],
  'tablet-guide': [TABLET, async (page) => { await channel(page); await guide(page); }],
  'tv-channels': [TV, (page) => channel(page, 'Aurora Cinema')],
};

const wanted = process.argv.slice(2);
for (const name of wanted) if (!VIEWS[name]) throw new Error(`no view "${name}": ${Object.keys(VIEWS).join(', ')}`);
mkdirSync(OUT, { recursive: true });
const server = await startMockServer(MOCK_PORT);
await ensureChrome(['--autoplay-policy=no-user-gesture-required']);
const target = await openPlayer();
const page = session(target.webSocketDebuggerUrl);
const plain = target.url.split('#')[0].split('?')[0];
try {
  await page.call('Page.bringToFront');
  for (const [name, [screen, walk]] of Object.entries(VIEWS)) {
    if (wanted.length && !wanted.includes(name)) continue;
    await page.call('Emulation.setDeviceMetricsOverride', { width: screen.width, height: screen.height, deviceScaleFactor: screen.scale, mobile: screen.touch });
    // A finger's screen has no hover, which is what the larger controls go by.
    await page.call('Emulation.setTouchEmulationEnabled', { enabled: screen.touch });
    // Nor a desktop's scrollbars, which stand on the picture's edges.
    await page.call('Emulation.setScrollbarsHidden', { hidden: true });
    // Set in one step, not cleared first: the player loads itself anew when
    // its account goes, and took the rest of the script with it.
    await evaluate(page, `chrome.storage.local.set({
      config: { scheme: 'http', host: '127.0.0.1', port: '${MOCK_PORT}', username: ${JSON.stringify(USER)}, password: ${JSON.stringify(PASS)}, sourceMode: 'xtream', streamMode: 'auto' },
      settings: { lang: 'en', theme: 'dark', epgEnabled: true, resumeEnabled: true },
      ui: { tab: 'live', secondHint: true }, favorites: [], recents: [], resume: {},
    })`);
    await page.call('Page.navigate', { url: `${plain}${screen.address}` });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection to the server');
    await walk(page);
    if (screen.touch) await evaluate(page, `document.activeElement?.blur()`);
    // The browser's cast button, which the television's app does not have.
    if (!screen.touch) await evaluate(page, `document.getElementById('btn-cast-top').hidden = true`);
    await sleep(300);
    const { data } = await page.call('Page.captureScreenshot', { format: 'webp', quality: 88 });
    writeFileSync(join(OUT, `${name}.webp`), Buffer.from(data, 'base64'));
    console.log(`${name}.webp`);
  }
} finally {
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {});
  await page.call('Emulation.clearDeviceMetricsOverride').catch(() => {});
  page.close();
  server.closeAllConnections(); server.close();
}
