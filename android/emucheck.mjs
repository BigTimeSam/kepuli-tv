#!/usr/bin/env node
// The Android phone app's own player, run in an emulator against the mock.
//
//   node android/emucheck.mjs [scenario …]     live, wound, film, record (all by default)
//
// Everything else that is tested of the Android apps is the page in desktop
// Chrome with the app's side played by the scenario (dev/playcheck.mjs
// androidplayer): Media3 itself never ran in a test. What only it can get
// wrong went unseen: 1.18.2 was the first time a live channel was looked at
// in the app's player after a change to playback, by hand, and it showed
// that the player had no time line for a channel that can be wound back.
// Here the debug build plays the mock's channel and film in ExoPlayer, and
// the page says where the app's picture has got to.
//
// It wants a device that is already running, with the debug build
// installed (android/AGENTS.md, "The emulator"):
//
//   ~/Library/Android/sdk/emulator/emulator -avd <your own AVD> -no-snapshot -no-audio -no-boot-anim
//   cd android && ./gradlew assembleMobileDebug
//   adb install -r -d app/build/outputs/apk/mobile/debug/app-mobile-arm64-v8a-debug.apk
//
// ANDROID_SERIAL names the device when there are two. The mock listens on
// every interface, on a port of its own (KEPULI_MOCK_PORT, 8797 by
// default), and is 10.0.2.2 from the emulator. An emulator's decoders are
// software and slow: the bounds are loose, and a scenario that fails is
// run once more before it counts.

import { execFileSync, spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = 'io.github.bigtimesam.kepulitv.debug';
const PORT = Number(process.env.KEPULI_MOCK_PORT || 8797);
const ADB = join(process.env.ANDROID_HOME || join(homedir(), 'Library', 'Android', 'sdk'), 'platform-tools', 'adb');
const adb = (...args) => execFileSync(ADB, args, { encoding: 'utf8' }).trim();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assert = (ok, message) => { if (!ok) throw new Error(message); };

/** An expression evaluated in the app's page (firefox/android.mjs speaks to a debug build as to Firefox). */
function page(expression) {
  // The driver prints an answer as the console would, and takes an
  // expression of one line: said as JSON by the page, the answer is one
  // line whatever it holds.
  const r = spawnSync(process.execPath, [join(ROOT, 'firefox', 'android.mjs'), 'eval', `(async () => JSON.stringify((await (${expression.replace(/\s*\n\s*/g, ' ')})) ?? null))()`], { encoding: 'utf8', timeout: 60000, env: { ...process.env, KEPULI_ANDROID_PACKAGE: PACKAGE } });
  const last = `${r.stdout || ''}${r.stderr || ''}`.trim().split('\n').pop() || '';
  try { return JSON.parse(last); } catch { throw new Error(`the page did not answer: ${last.slice(0, 200)}`); }
}
async function until(expression, what, ms = 40000) {
  const end = Date.now() + ms;
  for (;;) {
    let answer;
    try { answer = page(expression); } catch (err) { answer = null; if (Date.now() > end) throw err; }
    if (answer) return answer;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(1000);
  }
}
const N = `(await import('./js/nativeplayer.js'))`;
const PLACE = `(async () => { const n = ${N}; const p = n.nativePlace(); return p && n.nativeRunning() ? p : null; })()`;
const place = (what) => until(PLACE, what);
/** A channel or a film of the mock's, started as a press on its row starts it. */
const play = (kind, pick) => page(`(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
  const item = (await state.lib.ensureFull('${kind}')).find(${pick}); if (item) playItem(item); return Boolean(item); })()`);
/** What ExoPlayer itself said went wrong since the scenario began. */
const errors = () => adb('logcat', '-d', '-s', 'ExoPlayerImplInternal:E').split('\n').filter((line) => /Exception: /.test(line) && !/^\s+at /.test(line.split(': ').slice(1).join(': ')))
  .map((line) => line.replace(/^.*?ExoPlayerImplInternal:\s*(Caused by: )?/, '').slice(0, 160));

const SCENARIOS = {
  /** A live channel in the app's player: its picture runs and the page has none of its own. */
  async live() {
    assert(play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
    // The place of a live picture is a place in the playlist's few
    // segments, which move on with it: it says nothing of time passed.
    // That the picture runs, twice five seconds apart, is the app's word.
    await place('a channel in the app\'s player');
    await sleep(5000);
    await place('the channel still running');
    const own = page(`Boolean(document.getElementById('video').currentSrc)`);
    assert(!own, 'the page has a picture of its own beside the app\'s');
    return 'a channel ran in the app\'s player for five seconds, the page\'s own picture empty';
  },
  /** A live channel whose playlist lists five minutes: wound back, and back to the present. */
  async wound() {
    process.env.KEPULI_MOCK_LIVE_WINDOW = '300';
    try {
      assert(play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
      const live = await place('the channel listing five minutes');
      await sleep(3000);
      page(`(async () => ${N}.nativeSeek(40))()`);
      await sleep(6000);
      const back = await place('the channel after the seek back');
      assert(back.duration > 150 && back.position < live.position - 60, `wound back: ${JSON.stringify({ live, back })}`);
      page(`(async () => ${N}.nativeSeek(1e6))()`);
      await sleep(6000);
      const again = await place('the channel after the seek to the present');
      assert(again.position > back.position + 100, `back at the present: ${JSON.stringify({ back, again })}`);
      return `a channel listing ${Math.round(back.duration)} s was wound back ${Math.round(live.position - back.position)} s and taken to the present again`;
    } finally {
      delete process.env.KEPULI_MOCK_LIVE_WINDOW;
    }
  },
  /** A film: it has a length, and a seek lands. */
  async film() {
    assert(play('movie', `(f) => f.ext === 'mp4'`), 'no MP4 film in the mock\'s list');
    const start = await until(`(async () => { const p = ${N}.nativePlace(); return p && p.duration > 0 && ${N}.nativeRunning() ? p : null; })()`, 'a film in the app\'s player');
    page(`(async () => ${N}.nativeSeek(60))()`);
    await sleep(5000);
    const now = await place('the film after the seek');
    assert(now.position >= 60 && now.position < 90, `the film: ${JSON.stringify({ start, now })}`);
    return `a film of ${Math.round(start.duration)} s played in the app's player and was taken to ${Math.round(now.position)} s`;
  },
  /**
   * A recording of the channel on. The recorder is the page's and takes a
   * connection of its own, which the app's player cannot share as the
   * page's does: the mock allows one, as most providers do, so the app's
   * player loses its own (ExoPlayer's "Source error", expected here) and
   * the page plays the channel on beside the recording.
   */
  async record() {
    assert(play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
    await until(`(async () => Boolean(${N}.nativePlace()) || Boolean(document.getElementById('video').currentSrc))()`, 'the channel, in the app\'s player or the page\'s');
    page(`(document.getElementById('btn-record').click(), true)`);
    const bytes = await until(`browser.storage.local.get('recordings').then((d) => d.recordings?.[0]?.bytes > 200000 ? d.recordings[0].bytes : 0)`, 'the recording to grow', 60000);
    page(`(document.getElementById('btn-record').click(), true)`);
    const state = await until(`browser.storage.local.get('recordings').then((d) => d.recordings?.[0]?.state === 'done' ? 'done' : '')`, 'the recording saved', 20000);
    assert(state === 'done', 'the recording was not saved');
    return `a recording of the channel reached ${Math.round(bytes / 1000)} kB and was saved`;
  },
};

const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENARIOS);
process.env.KEPULI_MOCK_PORT = String(PORT);
process.env.KEPULI_MOCK_HOST = '0.0.0.0';
// MPEG-TS for the recording, which is of a stream and not of a playlist's pieces.
const mock = await import('../dev/mock/server.mjs');
const server = await mock.startMockServer(PORT);
let failed = 0;
try {
  adb('shell', 'am', 'force-stop', PACKAGE);
  adb('shell', 'am', 'start', '-n', `${PACKAGE}/io.github.bigtimesam.kepulitv.PlayerActivity`);
  await until('document.readyState === "complete"', 'the app\'s page', 90000);
  const account = { type: 'xtream', scheme: 'http', host: '10.0.2.2', port: String(PORT), username: 'demo', password: 'demo', name: 'Demo server', id: 'pxt', sourceMode: 'xtream', streamMode: 'auto' };
  page(`browser.storage.local.set({ config: ${JSON.stringify(account)}, accounts: [${JSON.stringify(account)}], ui: { tab: 'live' }, recordings: [], settings: { lang: 'en', recordingEnabled: true, resumeEnabled: false } }).then(() => (setTimeout(() => location.reload(), 300), true))`);
  await sleep(3000);
  await until(`document.querySelectorAll('#groups .group').length > 1`, 'the mock\'s catalogue in the app', 90000);
  for (const name of wanted) {
    if (!SCENARIOS[name]) { console.log(`FAIL  ${name}: no such scenario`); failed++; continue; }
    for (let attempt = 1; ; attempt++) {
      adb('logcat', '-c');
      try {
        const detail = await SCENARIOS[name]();
        const wrong = errors();
        assert(!wrong.length || name === 'record', `ExoPlayer failed: ${wrong.join(' / ')}`);
        console.log(`PASS  ${name}: ${detail}${attempt > 1 ? ' (at the second try)' : ''}`);
        break;
      } catch (err) {
        if (attempt === 1) { console.log(`again ${name}: ${err.message}`); continue; }
        console.log(`FAIL  ${name}: ${err.message}`);
        failed++;
        break;
      }
    }
  }
} catch (err) {
  console.log(`FAIL  the app did not come up: ${err.message}`);
  failed++;
} finally {
  server.close();
  try { adb('shell', 'am', 'force-stop', PACKAGE); } catch { /* the device went away */ }
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
