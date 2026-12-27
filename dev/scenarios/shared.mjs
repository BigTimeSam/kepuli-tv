// What the scenarios of dev/playcheck.mjs share: the browser's driver, the
// mock server's counts, and the helpers more than one area of scenarios
// uses. A helper only one area uses is in that area's file.

import { createServer } from 'node:net';
import { decodePng } from '../screenshot.mjs';
import { startMockServer, connectionStats, liveCuts, liveFiles, guarded, agents, MULTI_EPISODES, PORT as MOCK_PORT, STALKER_MAC, stalkerSeen, USER, PASS, TWIN, T0 as MOCK_T0 } from '../mock/server.mjs';
// Run the same scenarios in Firefox with KEPULI_BROWSER=firefox.
const { ensureChrome, openPlayer, session, sleep, evaluate, waitFor, PORT: CHROME_PORT } = await import(
  process.env.KEPULI_BROWSER === 'firefox' ? '../../firefox/playcheck-driver.mjs' : '../screenshot.mjs');
// The DevTools port, for opening a second tab; the Firefox driver has none.
const DEVTOOLS_PORT = process.env.KEPULI_BROWSER === 'firefox' ? null : CHROME_PORT;

export { createServer, decodePng, startMockServer, connectionStats, liveCuts, liveFiles, guarded, agents, MULTI_EPISODES, MOCK_PORT, STALKER_MAC, stalkerSeen, USER, PASS, TWIN, MOCK_T0,
  ensureChrome, openPlayer, session, sleep, evaluate, waitFor, CHROME_PORT, DEVTOOLS_PORT };

// What a scenario leaves for the runner: newWindowAfter asks for a new
// window before the next one (CI's Chrome gives no full screen after some).
export const runner = { newWindowAfter: false };

export const THROTTLE = Number(process.env.KEPULI_THROTTLE || 60 * 1024);

export const PLAYING = `(() => { const v = document.getElementById('video'); return v.readyState >= 2 && v.currentTime > 0.3 && !v.paused; })()`;

export const CONNECTED = `document.querySelectorAll('#groups .group').length > 1 && document.getElementById('list-progress').hidden`;

/* ------------------------------------------------------------ page helpers */

export async function click(page, root, text, { gesture = false, timeout = 10000 } = {}) {
  const expression = `(() => {
    const nodes = [...document.querySelectorAll(${JSON.stringify(root + ' *')})];
    const node = nodes.find((n) => n.children.length === 0 && n.textContent.trim() === ${JSON.stringify(text)})
      || nodes.find((n) => n.children.length === 0 && n.textContent.trim().startsWith(${JSON.stringify(text)}));
    if (!node) return false; node.click(); return true; })()`;
  const t0 = Date.now();
  for (;;) {
    if (await evaluate(page, expression, { gesture })) return;
    if (Date.now() - t0 > timeout) throw new Error(`nothing called "${text}" under ${root}`);
    await sleep(200);
  }
}

export const videoState = (page) => evaluate(page, `(() => { const v = document.getElementById('video'); const ov = document.getElementById('overlay');
  return { t: +v.currentTime.toFixed(1), paused: v.paused, readyState: v.readyState,
    buffered: [...Array(v.buffered.length)].map((_, i) => v.buffered.start(i).toFixed(0) + '-' + v.buffered.end(i).toFixed(0)),
    overlay: ov && !ov.hidden ? ov.textContent.trim().replace(/\\s+/g, ' ').slice(0, 120) : null,
    actions: [...document.querySelectorAll('#overlay button')].map((b) => b.textContent.trim()) }; })()`);

// An error thrown from a control's own handler reaches no catch of the
// app's: the page carries on with the work half done and says nothing. The
// scenario has to listen for it, so that "the picture still runs" is not
// mistaken for "nothing went wrong".
export const watchErrors = (page) => evaluate(page, `(() => { window.__thrown = [];
  addEventListener('error', (e) => window.__thrown.push((e.error && e.error.message) || e.message));
  addEventListener('unhandledrejection', (e) => window.__thrown.push(String((e.reason && e.reason.message) || e.reason)));
  return true; })()`);

export const errorsSeen = (page) => evaluate(page, `window.__thrown.slice()`);

export async function checkModal(page, selector, name) {
  const state = await evaluate(page, `(() => {
    const dialog = document.querySelector(${JSON.stringify(selector)}), close = dialog.querySelector('.modal-head .modal-close');
    if (!close) return { error: 'missing shared close button' };
    const d = dialog.getBoundingClientRect(), r = close.getBoundingClientRect();
    return { width: r.width, height: r.height, label: close.getAttribute('aria-label'),
      visible: r.top >= d.top && r.bottom <= d.bottom && r.right <= d.right && r.left > d.left + d.width / 2,
      fits: d.left >= 0 && d.top >= 0 && d.right <= innerWidth && d.bottom <= innerHeight,
      radius: getComputedStyle(dialog).borderRadius };
  })()`);
  if (state.width !== 32 || state.height !== 32 || !state.label || !state.visible || !state.fits || state.radius !== '14px') {
    throw new Error(`${name} modal controls: ${JSON.stringify(state)}`);
  }
  if (process.env.KEPULI_MODAL_CAPTURE_DIR) {
    const fs = await import('node:fs');
    fs.mkdirSync(process.env.KEPULI_MODAL_CAPTURE_DIR, { recursive: true });
    const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${process.env.KEPULI_MODAL_CAPTURE_DIR}/${name}.png`, Buffer.from(data, 'base64'));
  }
}

/** A fresh player pointed at the mock server, connected and throttled. */
/** The player's address without the place written into it: a fresh start. */
export const bare = (url) => url.split('#')[0];

export async function freshPlayer(target, page) {
  // Screenshot inspections may leave a narrow emulated viewport behind.
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const { windowId } = await page.call('Browser.getWindowForTarget');
  await page.call('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
  await page.call('Page.bringToFront');
  const visibility = await evaluate(page, 'document.visibilityState');
  if (visibility !== 'visible') throw new Error('the player tab is not visible; raise the dev Chrome window or run headless');
  // The personal lists are kept per account, so every account's copy goes.
  await evaluate(page, `chrome.storage.local.get(null).then((all) => chrome.storage.local.remove(Object.keys(all).filter((k) => /^(favorites|recents|resume|seen|channels|reminders)(:|$)/.test(k))))`);
  // The accounts and sync of an earlier scenario (m3u, sync) go too.
  await evaluate(page, `Promise.all([chrome.storage.local.remove(['accounts', 'sync', 'syncState', 'syncStatus']), chrome.storage.sync ? chrome.storage.sync.clear() : null])`);
  // The catalogue cache is dropped as the screenshot script does: a run
  // against another server would otherwise hand out that server's addresses.
  const origin = target.url.match(/^(?:chrome|moz)-extension:\/\/[^/]+/)[0];
  await page.call('Page.navigate', { url: `${origin}/css/player.css` });
  await sleep(500);
  // Set once the player is gone: a write it still had under way (a filter
  // chosen last thing) landed after this and carried the choices over.
  await evaluate(page, `chrome.storage.local.set({
    config: { scheme: 'http', host: '127.0.0.1', port: '${MOCK_PORT}', username: 'demo', password: 'demo', sourceMode: 'xtream', streamMode: 'auto' },
    settings: { lang: 'en', epgEnabled: true, resumeEnabled: false, subtitleLang: 'eng' },
    ui: { tab: 'series' } })`);
  await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection');
}

/**
 * The live tab's channel list, painted.
 *
 * Waiting for "some rows" is not enough and once made three scenarios
 * flaky: activateTab marks the tab active and only then waits for the
 * network, so for a moment the list still held the previous tab's rows —
 * measured, the wait was satisfied in 1 ms by a series row, and the click
 * that followed opened a series instead of playing a channel. js/app.js
 * empties the list with the tab now; this checks what arrived is really
 * the channel list rather than trusting the timing.
 */
export async function openLiveList(page, minRows = 1) {
  // The scenario before may leave the page loading again (welcome removes
  // the account); twice on CI the tab was not there yet to click.
  await waitFor(page, `document.querySelector('#tabs [data-tab="live"]')`, 'the Channels tab');
  await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length >= ${minRows}`, 'the channel rows');
}

/** The player opened a second time, in a frame beside the page: both on one account, as two tabs are. */
export async function openSecondPlayer(page, target) {
  await evaluate(page, `(() => { const f = document.createElement('iframe'); f.id = 'second-player'; f.src = ${JSON.stringify(bare(target.url))};
    f.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:800px;border:0;z-index:-1;'; document.body.appendChild(f); return true; })()`);
  await waitFor(page, `(() => { const d = ${FRAME} && ${FRAME}.contentDocument; return Boolean(d && d.querySelectorAll('#groups .group').length > 1 && d.getElementById('list-progress').hidden); })()`, 'the second player');
}

/** The first channel of that list, playing. */
export async function playFirstChannel(page) {
  await openLiveList(page, 2);
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await sleep(300);
  // A row that is not a channel opens a detail panel instead of playing.
  // Said at once, it beats waiting out the playback timeout and reporting
  // only that nothing happened.
  const opened = await evaluate(page, `(() => { const row = document.querySelector('#list .row');
    return { detail: !document.getElementById('detail').hidden,
      first: row ? row.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) : null }; })()`);
  if (opened.detail) throw new Error(`the top row of the channel list opened a detail panel: "${opened.first}"`);
  await waitFor(page, PLAYING, 'the channel');
}

/** An episode of the demo series, playing. The first by default; the third
 *  is the one with three audio tracks, see dev/mock/media.sh. */
export async function playEpisode(page, index = 0) {
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await click(page, '#groups', 'Nordic Noir');
  await click(page, '#list', 'Silent Fjord');
  await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > ${index}`, 'the series page');
  await evaluate(page, `document.querySelectorAll('#list .row')[${index}].click()`, { gesture: true });
  await waitFor(page, PLAYING, 'the episode');
  await sleep(3000);
}

/* -------------------------------------------------------------- scenarios */

/**
 * A feature-length file read through: KEPULI_MOCK_LONG serves every episode
 * from a long file (see the server), KEPULI_MOCK_EPISODE_EXT picks its
 * format. The duration must stay the file's own and the picture must keep
 * going for KEPULI_LONG_SECS, the download fetched part by part behind it.
 */
/** What the overlay says of a wait, for the buffering scenario. */
export const WAIT_VIEW = `(() => { const $ = (id) => document.getElementById(id);
  const shown = (id) => !$(id).hidden;
  return { overlay: shown('overlay'), stall: $('overlay').classList.contains('stall'),
    title: $('overlay-title').textContent, text: $('overlay-text').textContent, load: shown('overlay-load'),
    bar: shown('overlay-bar') ? parseFloat($('overlay-bar-fill').style.width) : null,
    amber: shown('overlay-bar') && $('overlay-bar').classList.contains('slow'),
    figures: shown('overlay-figures') ? $('overlay-figures').textContent : '',
    slow: shown('overlay-slow') ? [$('overlay-speed').textContent, $('overlay-need').textContent].filter(Boolean).join(' | ') : '',
    elapsed: shown('overlay-elapsed') ? $('overlay-elapsed').textContent : '',
    actions: [...$('overlay-actions').querySelectorAll('button')].map((b) => b.textContent),
    t: $('video').currentTime }; })()`;

/**
 * How long the overlay takes to say a start failed, and what it says: the
 * row is clicked, and the overlay's title read until it gives up.
 */
export async function failureAfterClick(page, clickRow, limitMs) {
  await clickRow();
  const t0 = Date.now();
  let title = '';
  while (Date.now() - t0 < limitMs) {
    title = await evaluate(page, OVERLAY_TITLE);
    if (/failed/i.test(title)) break;
    await sleep(250);
  }
  const text = await evaluate(page, `document.getElementById('overlay').hidden ? '' : document.getElementById('overlay-text').textContent`);
  return { secs: (Date.now() - t0) / 1000, title, text };
}

export const clickFirstChannel = (page) => async () => {
  await openLiveList(page, 2);
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
};

export const clickFirstEpisode = (page) => async () => {
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await click(page, '#groups', 'Nordic Noir');
  await click(page, '#list', 'Silent Fjord');
  await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 0`, 'the series page');
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
};

// The row's name without the count that appears once the whole list is in.
export const ACTIVE_GROUP = `((document.querySelector('#groups .active') || {}).textContent || '').trim().replace(/\\s*\\d+$/, '')`;

export const OVERLAY = `(() => { const ov = document.getElementById('overlay'); return ov.hidden ? null : ov.textContent.trim().replace(/\\s+/g, ' ').slice(0, 100); })()`;

export async function mouseClick(page, selector) {
  const r = await evaluate(page, `(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
  await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
}

export async function pressKey(page, key, code, keyCode, modifiers = 0) {
  await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode, modifiers });
  await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode, modifiers });
}

/**
 * The headings a screen reader can jump to, read from Chrome's own
 * accessibility tree: an element hidden by its parent's display: none is
 * not there, however it is marked up. Null in Firefox, whose driver has
 * no such tree.
 * @returns {Promise<{ level: number, name: string }[] | null>}
 */
export async function axHeadings(page) {
  if (process.env.KEPULI_BROWSER === 'firefox') return null;
  await page.call('Accessibility.enable');
  const { nodes } = await page.call('Accessibility.getFullAXTree');
  return nodes.filter((n) => !n.ignored && n.role?.value === 'heading')
    .map((n) => ({ level: Number(n.properties?.find((p) => p.name === 'level')?.value?.value), name: String(n.name?.value ?? '').trim() }));
}

/** A row of the demo series' episode list clicked, without waiting for playback. */
export async function playEpisodeRow(page, index) {
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await click(page, '#groups', 'Nordic Noir');
  await click(page, '#list', 'Silent Fjord');
  await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > ${index}`, 'the series page');
  await evaluate(page, `document.querySelectorAll('#list .row')[${index}].click()`, { gesture: true });
}

export const ORDER_PICK = (order) => `(() => { const s = document.getElementById('list-order'); s.value = ${JSON.stringify(order)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`;

export const NOW_TITLE = `document.getElementById('now-title').textContent`;

export const OVERLAY_TITLE = `(document.getElementById('overlay').hidden ? '' : document.getElementById('overlay-title').textContent)`;

/** Records the overlay's titles and the toasts from now on. */
export const watchMessages = (page) => evaluate(page, `(() => { window.__titles = []; window.__toasts = [];
  new MutationObserver(() => window.__titles.push(${OVERLAY_TITLE})).observe(document.getElementById('overlay'), { attributes: true, childList: true, subtree: true });
  new MutationObserver(() => { const t = document.getElementById('toast'); if (!t.hidden) window.__toasts.push(t.textContent.trim()); })
    .observe(document.getElementById('toast'), { attributes: true, childList: true, subtree: true, characterData: true });
  return true; })()`);

export const messagesSeen = async (page) => ({
  titles: [...new Set(await evaluate(page, 'window.__titles'))].filter(Boolean),
  toasts: [...new Set(await evaluate(page, 'window.__toasts'))],
});

// A second player in a frame of the page: modules of its own, the same
// storage, the same BroadcastChannel — another tab, as far as the player
// can tell, and one that the Firefox driver can reach as well.
export const FRAME = `document.getElementById('second-player')`;

export const inFrame = (expression) => `((document) => ${expression})(${FRAME}.contentDocument)`;

export const starRow = (page, index, frame = false) => evaluate(page, (frame ? inFrame : (e) => e)(`(() => {
  document.querySelector('#tabs [data-tab="live"]').click();
  return new Promise((resolve) => { const t0 = Date.now(); (function poll() {
    const row = document.querySelectorAll('#list .row')[${index}];
    if (row && row.querySelector('button')) { row.querySelector('button').click(); resolve(true); }
    else if (Date.now() - t0 > 10000) resolve(false); else setTimeout(poll, 200); })(); }); })()`));

export const M3U_ACCOUNT = { type: 'm3u', url: `http://127.0.0.1:${MOCK_PORT}/playlist.m3u`, epgUrl: '', name: 'Demo playlist', id: 'pm3u', sourceMode: 'm3u', streamMode: 'auto' };

export const XTREAM_ACCOUNT = { type: 'xtream', scheme: 'http', host: '127.0.0.1', port: String(MOCK_PORT), username: 'demo', password: 'demo', name: 'Demo server', id: 'pxt', sourceMode: 'xtream', streamMode: 'auto' };

// How combed the picture on screen is (js/compress.js's measure on what the
// element shows): the worst of a few looks, as a comb shows only in what moves.
export const COMB_ON_SCREEN = `(async () => { const { combScore } = await import('./js/compress.js'); const v = document.getElementById('video'); for (let k = 0; k < 50 && !v.videoWidth; k++) await new Promise((r) => setTimeout(r, 200)); if (!v.videoWidth) throw new Error('the picture has no size to read a comb from'); let worst = 0; for (let i = 0; i < 6; i++) { const c = new OffscreenCanvas(v.videoWidth, v.videoHeight); const x = c.getContext('2d'); x.drawImage(v, 0, 0); const third = Math.floor(v.videoHeight / 6) * 2; const d = x.getImageData(0, third, v.videoWidth, third).data; worst = Math.max(worst, combScore(d, 0, v.videoWidth * 4, v.videoWidth * 4, third, 32, 0)); await new Promise((r) => setTimeout(r, 300)); } return worst; })()`;

/** The frames of a scroll through #list from top to bottom in sixty steps, and their 95th percentile. */
export async function scrollFrames(page) {
  const frames = await evaluate(page, `new Promise((done) => {
    const list = document.getElementById('list');
    const steps = 60, gaps = [];
    let i = 0, last = performance.now();
    const step = (now) => {
      gaps.push(now - last); last = now;
      list.scrollTop = (list.scrollHeight - list.clientHeight) * (i / steps);
      if (++i <= steps) requestAnimationFrame(step); else done(gaps.slice(2));
    };
    requestAnimationFrame(step);
  })`);
  const sorted = [...frames].sort((a, b) => a - b);
  return { frames: frames.length, p95: Math.round(sorted[Math.floor(sorted.length * 0.95)]) };
}

export const LIST_COUNT = `Number((document.getElementById('listinfo').textContent.match(/[\\d,.\\s ]+/) || ['0'])[0].replace(/[^\\d]/g, ''))`;

export const HEAP_MB = `performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0`;

// A scroll frame's 95th percentile, in ms. Here it is 17; CI's runner
// draws without a GPU, and the see-through panes since 1.10.0 cost it
// frames of 67 ms in perfplaylist and perf alike, a run in three. Twice
// that still catches a list that stops being virtual.
export const FRAME_BOUND = process.env.CI ? 100 : 50;
