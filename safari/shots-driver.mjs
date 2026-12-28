// Safari behind the same functions as dev/screenshot.mjs, for
// `KEPULI_BROWSER=safari node dev/store-screenshots.mjs`: the Mac App
// Store's pictures, 2560 x 1600, of the player as Safari runs it.
//
// Safari must run with the player open and the mock's host allowed
// (node safari/drive.mjs start, node safari/check.mjs connect). Safari has
// no viewport to set: its window is moved to a Retina display and given the
// size at which the page is 1280 x 800, and the picture is the window's own
// with Safari's bar cut off, so nothing else on the screen is in it.
//
// The sound is muted throughout: it would come out of the Mac's speakers.

import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { evaluate as inPage, start } from './drive.mjs';

const WIDTH = 1280, HEIGHT = 800, SCALE = 2;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const osa = (...lines) => execFileSync('osascript', lines.flatMap((line) => ['-e', line]), { encoding: 'utf8' }).trim();
const ask = (expression) => {
  const said = inPage(expression);
  if (said === null || said === 'no extension tab') throw new Error(`Safari: ${said ?? 'no answer; a dialog of its own is up?'}`);
  return said;
};

/** An expression's value, waited for: Safari's "do JavaScript" does not wait for a promise. */
export async function evaluate(_page, expression) {
  const key = `__shot${Date.now()}`;
  ask(`(() => { for (const v of document.querySelectorAll('video')) v.muted = true;
    window.${key} = ''; (async () => (${expression}))().then((value) => { window.${key} = JSON.stringify({ value }); }, (e) => { window.${key} = JSON.stringify({ error: String(e) }); }); return 1; })()`);
  for (const t0 = Date.now(); Date.now() - t0 < 30000; await sleep(100)) {
    const said = ask(`window.${key} || ''`);
    if (!said) continue;
    const { value, error } = JSON.parse(said);
    if (error) throw new Error(error);
    return value;
  }
  throw new Error('the page did not answer');
}

export async function waitFor(page, expression, what, timeout = 25000) {
  for (const t0 = Date.now(); Date.now() - t0 < timeout; await sleep(200)) {
    try { const value = await evaluate(page, expression); if (value) return value; } catch { /* mid-reload */ }
  }
  throw new Error(`timed out waiting for ${what}`);
}

export async function ensureChrome() {}

export async function openPlayer() {
  if (inPage('1') === 'no extension tab') { start(); await sleep(4000); }
  return { url: ask('location.href'), webSocketDebuggerUrl: null };
}

/** What dev/store-screenshots.mjs asks of the DevTools protocol, in Safari's terms. */
export const session = () => ({
  async call(method, { url } = {}) {
    if (method === 'Page.navigate') { ask(`(location.href = ${JSON.stringify(url)}, 1)`); await sleep(1000); }
    if (method === 'Page.bringToFront') osa('tell application "Safari" to activate');
  },
  close() {},
});

let before = null;
export async function setViewport() {
  // The Retina display's corner, from the top left as windows are placed.
  const at = osa('use framework "AppKit"', 'set screens to current application\'s NSScreen\'s screens()', 'set top to item 2 of item 2 of ((item 1 of screens)\'s frame())',
    'repeat with s in screens', `if (s's backingScaleFactor()) is ${SCALE}.0 then`, 'set f to s\'s visibleFrame()',
    'return ((item 1 of item 1 of f) as integer as text) & "," & ((top - (item 2 of item 1 of f) - (item 2 of item 2 of f)) as integer as text)', 'end if', 'end repeat', 'return ""');
  if (!at) throw new Error('no Retina display: the store\'s pictures are taken at twice the size');
  const [x, y] = at.split(',').map((n) => Number(n) + 20);
  before = osa('tell application "Safari" to get bounds of window 1');
  let [w, h] = [WIDTH, HEIGHT + 60];
  for (let i = 0; i < 4; i++) {
    osa(`tell application "Safari" to set bounds of window 1 to {${x}, ${y}, ${x + w}, ${y + h}}`);
    await sleep(700);
    const [iw, ih] = JSON.parse(ask('JSON.stringify([innerWidth, innerHeight])'));
    if (iw === WIDTH && ih === HEIGHT && Number(ask('devicePixelRatio')) === SCALE) return;
    w += WIDTH - iw; h += HEIGHT - ih;
  }
  throw new Error('Safari\'s window would not take the size');
}
export async function clearViewport() { if (before) osa(`tell application "Safari" to set bounds of window 1 to {${before}}`); }

export async function capture(_page, file) {
  const raw = `${file}.window.png`;
  execFileSync('screencapture', ['-x', '-o', '-l', osa('tell application "Safari" to get id of window 1'), raw]);
  // The page is the window's lower part. Its two rounded corners are filled
  // with the page's ground, and the store takes no alpha channel.
  const [w, h] = [WIDTH * SCALE, HEIGHT * SCALE];
  const ground = ask(`getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()`);
  execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `color=${ground}:s=${w}x${h}`, '-i', raw,
    '-filter_complex', `[1]crop=${w}:${h}:0:ih-${h}[p];[0][p]overlay=format=rgb,format=rgb24`, '-frames:v', '1', file]);
  rmSync(raw);
}
