#!/usr/bin/env node
// The Android phone app's own player, run in an emulator against the mock.
//
//   node android/emucheck.mjs [scenario …]     live, sizes, ended, wound, film, record, compress (all by default)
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
// `compress` is the one test of the device's encoder lent to the page
// (Transcoder.java): a recording compressed in the app itself, the picture
// through Media3's Transformer and back.
//
// A real device on a cable does as well: KEPULI_DEVICE_HOST=127.0.0.1 has
// the device reach the mock through `adb reverse`.
//
// ANDROID_SERIAL names the device when there are two. The mock listens on
// every interface, on a port of its own (KEPULI_MOCK_PORT, 8797 by
// default), and is 10.0.2.2 from the emulator. An emulator's decoders are
// software and slow: the bounds are loose, and a scenario that fails is
// run once more before it counts.

import { execFile, execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = 'io.github.bigtimesam.kepulitv.debug';
const PORT = Number(process.env.KEPULI_MOCK_PORT || 8797);
// Where the device finds this machine: the emulator's name for its host, or the device itself through adb reverse.
const HOST = process.env.KEPULI_DEVICE_HOST || '10.0.2.2';
const ADB = join(process.env.ANDROID_HOME || join(homedir(), 'Library', 'Android', 'sdk'), 'platform-tools', 'adb');
const adb = (...args) => execFileSync(ADB, args, { encoding: 'utf8' }).trim();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assert = (ok, message) => { if (!ok) throw new Error(message); };

/** An expression evaluated in the app's page (firefox/android.mjs speaks to a debug build as to Firefox). */
async function page(expression) {
  // The driver prints an answer as the console would, and takes an
  // expression of one line: said as JSON by the page, the answer is one
  // line whatever it holds. It is not waited for with spawnSync: the mock
  // runs in this process, and while this process stood still the mock
  // answered nothing, so a question that had the page fetch from it (a
  // list not yet loaded) ended twenty seconds later in the page's own
  // timeout, and read here as "the page did not answer".
  const said = await new Promise((resolve) => {
    execFile(process.execPath, [join(ROOT, 'firefox', 'android.mjs'), 'eval', `(async () => JSON.stringify((await (${expression.replace(/\s*\n\s*/g, ' ')})) ?? null))()`],
      { encoding: 'utf8', timeout: 60000, env: { ...process.env, KEPULI_ANDROID_PACKAGE: PACKAGE } }, (_err, stdout, stderr) => resolve(`${stdout || ''}${stderr || ''}`));
  });
  const last = said.trim().split('\n').pop() || '';
  try { return JSON.parse(last); } catch { throw new Error(`the page did not answer: ${last.slice(0, 200)}`); }
}
async function until(expression, what, ms = 40000) {
  const end = Date.now() + ms;
  for (;;) {
    let answer;
    try { answer = await page(expression); } catch (err) { answer = null; if (Date.now() > end) throw err; }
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
    assert(await play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
    // The place of a live picture is a place in the playlist's few
    // segments, which move on with it: it says nothing of time passed.
    // That the picture runs, twice five seconds apart, is the app's word.
    await place('a channel in the app\'s player');
    await sleep(5000);
    await place('the channel still running');
    const own = await page(`Boolean(document.getElementById('video').currentSrc)`);
    assert(!own, 'the page has a picture of its own beside the app\'s');
    return 'a channel ran in the app\'s player for five seconds, the page\'s own picture empty';
  },
  /**
   * A channel sent in several sizes: Media3's own choice goes by the bit
   * rate the playlist claims. The page is told the sizes, asks for the
   * largest this device plays, and for another when the viewer picks it.
   */
  async sizes() {
    process.env.KEPULI_MOCK_LADDER = '1';
    const asked = [];
    const note = (/** @type {any} */ req) => { const rung = /\.ts\?rung=(\d+)/.exec(req.url)?.[1]; if (rung) asked.push(rung); };
    server.on('request', note);
    try {
      assert(await play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
      await place('a channel in several sizes');
      const texts = await until(`(() => { const q = document.getElementById('quality'); return !q.hidden && [...q.options].map((o) => o.text); })()`, 'the selector of sizes');
      await sleep(9000);
      const best = texts[1].replace('p', '');
      assert(asked.at(-1) === best, `the largest is ${best}, asked for ${asked}`);
      // What the app says of the stream with its state, for the statistics over the picture.
      const facts = await page(`import('./js/nativeplayer.js').then((m) => m.nativeStats())`);
      assert(facts?.video === 'video/avc' && facts.audio === 'audio/mp4a-latm' && facts.stream === 'HLS' && facts.fps > 5 && facts.drawn > 50 && facts.buffer > 0 && ['hardware', 'software'].includes(facts.decoder), `the stream's details from the app: ${JSON.stringify(facts)}`);
      await page(`(() => { const q = document.getElementById('quality'); q.value = '720p'; q.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      const end = Date.now() + 25000;
      while (asked.at(-1) !== '720' && Date.now() < end) await sleep(500);
      assert(asked.at(-1) === '720', `720p picked, asked for ${asked}`);
      await place('the channel going on in 720p');
      return `of ${texts.slice(1).join(', ')} the app played ${best}p (${facts.fps} fps, ${facts.dropped} of ${facts.drawn} pictures dropped), and 720p when picked`;
    } finally {
      server.off('request', note);
      delete process.env.KEPULI_MOCK_LADDER;
    }
  },
  /**
   * A channel answered with a clip in place of its broadcast, as a
   * provider answers a dead one: a playlist of one segment with its end
   * said. The app's player plays it to that end, and the page then says
   * "No broadcast right now" and asks for nothing more; before, playback
   * was just left and the viewer stood at the list without a word.
   */
  async ended() {
    process.env.KEPULI_MOCK_LIVE_FILE = '1';
    try {
      const before = mock.liveFiles.lists + mock.liveFiles.asked;
      assert(await play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
      await until(`(async () => { const o = document.getElementById('overlay'); return !o.hidden && document.getElementById('overlay-title').textContent === 'No broadcast right now'; })()`,
        '"No broadcast right now" after the clip', 60000);
      await sleep(6000);
      const after = await page(`(async () => ({ app: Boolean(${N}.nativePlace()), own: (await import('./js/playing.js')).playback.engineKey, title: document.getElementById('overlay-title').textContent, shown: !document.getElementById('overlay').hidden }))()`);
      const asked = mock.liveFiles.lists + mock.liveFiles.asked - before;
      assert(!after.app && after.own === null && after.shown && after.title === 'No broadcast right now', `after the clip: ${JSON.stringify(after)}`);
      assert(asked >= 1 && asked <= 3, `the clip was asked for ${asked} times`);
      return `the app's player played the channel's clip to its end and the page said "No broadcast right now", the clip asked for ${asked} time(s)`;
    } finally {
      delete process.env.KEPULI_MOCK_LIVE_FILE;
      await page(`(async () => { (await import('./js/tracksui.js')).leavePlayback?.(); return true; })()`).catch(() => {});
    }
  },
  /** A live channel whose playlist lists five minutes: wound back, and back to the present. */
  async wound() {
    process.env.KEPULI_MOCK_LIVE_WINDOW = '300';
    try {
      assert(await play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
      const live = await place('the channel listing five minutes');
      await sleep(3000);
      await page(`(async () => ${N}.nativeSeek(40))()`);
      await sleep(6000);
      const back = await place('the channel after the seek back');
      assert(back.duration > 150 && back.position < live.position - 60, `wound back: ${JSON.stringify({ live, back })}`);
      await page(`(async () => ${N}.nativeSeek(1e6))()`);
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
    assert(await play('movie', `(f) => f.ext === 'mp4'`), 'no MP4 film in the mock\'s list');
    const start = await until(`(async () => { const p = ${N}.nativePlace(); return p && p.duration > 0 && ${N}.nativeRunning() ? p : null; })()`, 'a film in the app\'s player');
    await page(`(async () => ${N}.nativeSeek(60))()`);
    await sleep(5000);
    const now = await place('the film after the seek');
    assert(now.position >= 60 && now.position < 90, `the film: ${JSON.stringify({ start, now })}`);
    return `a film of ${Math.round(start.duration)} s played in the app's player and was taken to ${Math.round(now.position)} s`;
  },
  /**
   * A recording of the channel on. The recorder is the page's, and the
   * mock allows one connection, as most providers do: as the recording
   * starts the page's player takes the channel from the app's and the two
   * read one connection (js/nativeplayer.js nativeYield). The recorder
   * took a second one before, and the app's player lost its own with
   * ExoPlayer's "Source error", which must not be seen here any more.
   */
  async record() {
    // The channel as one endless MPEG-TS connection, counted against the
    // account, and the app's HLS viewer counted with it.
    // From nothing playing and no connection counted: the film before
    // this was still the account's one connection on CI's runner when the
    // channel was asked for, which the mock then refused; the app's player
    // failed on it and the page played it, twice (2026-12-21).
    await page(`(async () => { (await import('./js/tracksui.js')).leavePlayback(); return true; })()`).catch(() => {});
    for (let i = 0; i < 40 && mock.connectionStats().counted > 0; i++) await sleep(500);
    process.env.KEPULI_MOCK_LIVE_TS = '1';
    try {
      assert(await play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
      await until(`(async () => Boolean(${N}.nativePlace()))()`, 'the channel in the app\'s player');
      await page(`(document.getElementById('btn-record').click(), true)`);
      await until(`(async () => { const v = document.getElementById('video'); return !${N}.nativePlace() && Boolean(v.currentSrc) && !v.paused && v.currentTime > 1; })()`, 'the page\'s player with the recorded channel', 60000);
      const bytes = await until(`browser.storage.local.get('recordings').then((d) => d.recordings?.[0]?.bytes > 200000 ? d.recordings[0].bytes : 0)`, 'the recording to grow', 60000);
      await page(`(document.getElementById('btn-record').click(), true)`);
      const state = await until(`browser.storage.local.get('recordings').then((d) => d.recordings?.[0]?.state === 'done' ? 'done' : '')`, 'the recording saved', 20000);
      assert(state === 'done', 'the recording was not saved');
      return `the page's player took the channel as its recording began, on one connection; the recording reached ${Math.round(bytes / 1000)} kB and was saved`;
    } finally {
      delete process.env.KEPULI_MOCK_LIVE_TS;
      await page(`browser.storage.local.set({ recordings: [] }).then(() => true)`).catch(() => {});
    }
  },
  /**
   * A recording compressed in the app: the engine has no encoder for the
   * page, so the picture goes to the device's own through Transcoder.java
   * a piece at a time (js/appcodec.js). The app must have said where its
   * encoder is, the recording must come out as an MP4 smaller than the
   * stream, with the picture as H.264 from the device and the sound beside
   * it, every picture as long as the one before it, and it must play.
   */
  async compress() {
    process.env.KEPULI_MOCK_LIVE_TS = '1';
    try {
      const lent = await until(`(async () => { const l = (await import('./js/appcodec.js')).lent(); return l && l.formats.includes('h264') ? l.formats : null; })()`, 'the app to lend its encoder (app.codec)');
      await page(`(async () => { const { state } = await import('./js/state.js'); state.settings.recordingFormat = 'h264'; state.settings.recordingQuality = 'medium'; await browser.storage.local.set({ recordings: [], settings: { ...state.settings } }); return true; })()`);
      await sleep(2000);
      assert(await play('live', '(c) => c.k === 0'), 'no channel in the mock\'s list');
      await until(`(async () => Boolean(${N}.nativePlace()) || Boolean(document.getElementById('video').currentSrc))()`, 'the channel, in the app\'s player or the page\'s');
      await page(`(document.getElementById('btn-record').click(), true)`);
      await until(`browser.storage.local.get('recordings').then((d) => d.recordings?.[0]?.state === 'recording')`, 'the recording under way', 30000);
      await sleep(25000);
      await page(`(document.getElementById('btn-record').click(), true)`);
      // A software encoder in an emulator is slower than the programme.
      const r = await until(`browser.storage.local.get('recordings').then((d) => { const r = d.recordings?.[0]; return r && r.state === 'done' && ['done', 'kept'].includes(r.comp?.state) ? r : null; })`, 'the compressing done', 240000);
      assert(r.comp.state === 'done' && r.ext === 'mp4' && r.bytes < r.comp.total, `the recording: ${JSON.stringify({ state: r.comp.state, reason: r.comp.reason, ext: r.ext, bytes: r.bytes, total: r.comp.total })}`);
      const file = await page(`(async () => {
        const { recordingBlob } = await import('./js/recorder.js');
        const b = new Uint8Array(await (await recordingBlob(${JSON.stringify(r.id)}, 'video/mp4')).arrayBuffer());
        const view = new DataView(b.buffer); const head = new TextDecoder('latin1').decode(b.subarray(0, 4000));
        const boxes = function* (from, to) { for (let at = from; at + 8 <= to;) { const size = view.getUint32(at); const type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]); yield [type, at + 8, at + size]; if (size < 8) return; at += size; } };
        let pictures = 0, sound = 0, odd = 0;
        for (const [type, from, to] of boxes(0, b.length)) {
          if (type !== 'moof') continue;
          for (const [t2, f2, e2] of boxes(from, to)) { if (t2 !== 'traf') continue; let id = 0; for (const [t3, f3] of boxes(f2, e2)) { if (t3 === 'tfhd') id = view.getUint32(f3 + 4); if (t3 !== 'trun') continue; const n = view.getUint32(f3 + 4); if (id === 1) { pictures += n; for (let i = 0; i < n; i++) if (view.getUint32(f3 + 12 + 16 * i) !== 3600) odd++; } else sound += n; } }
        }
        return { pictures, sound, odd, avc: head.includes('avc1'), aac: head.includes('mp4a') };
      })()`);
      // The mock's stream starts over every two minutes: one picture may be of another length there.
      assert(file.avc && file.aac && file.pictures > 300 && file.sound > 300 && file.odd <= 1, `the file: ${JSON.stringify(file)}`);
      await page(`(document.getElementById('btn-recordings-menu').click(), true)`);
      await sleep(1500);
      await page(`([...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Play')?.click(), true)`);
      const played = await until(`(async () => { const v = document.getElementById('video'); return v.currentTime > 2 && v.videoWidth > 0 ? { at: v.currentTime, width: v.videoWidth } : null; })()`, 'the recording played back', 40000);
      await page(`(document.querySelector('dialog[open]')?.close(), true)`);
      return `the device's encoder (${lent.join(', ')}) made ${Math.round(r.comp.total / 1000)} kB of stream into ${Math.round(r.bytes / 1000)} kB of MP4: ${file.pictures} pictures, each a twenty-fifth of a second, ${file.sound} sound frames, played back ${played.width} wide`;
    } finally {
      delete process.env.KEPULI_MOCK_LIVE_TS;
      try { await page(`(async () => { const { state } = await import('./js/state.js'); state.settings.recordingFormat = 'source'; await browser.storage.local.set({ recordings: [], settings: { ...state.settings } }); return true; })()`); } catch { /* the page is gone */ }
    }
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
  if (HOST === '127.0.0.1') adb('reverse', `tcp:${PORT}`, `tcp:${PORT}`);
  adb('shell', 'am', 'force-stop', PACKAGE);
  adb('shell', 'am', 'start', '-n', `${PACKAGE}/io.github.bigtimesam.kepulitv.PlayerActivity`);
  // The first start after an install: the engine unpacks itself and the
  // built-in extension before there is a page. In a cold emulator that
  // took more than the 90 seconds once given (on CI's runner and on a
  // laptop alike, 2026-12-21), and the check said the app did not come up.
  await until('document.readyState === "complete"', 'the app\'s page', 300000);
  const account = { type: 'xtream', scheme: 'http', host: HOST, port: String(PORT), username: 'demo', password: 'demo', name: 'Demo server', id: 'pxt', sourceMode: 'xtream', streamMode: 'auto' };
  await page(`browser.storage.local.set({ config: ${JSON.stringify(account)}, accounts: [${JSON.stringify(account)}], ui: { tab: 'live' }, recordings: [], settings: { lang: 'en', recordingEnabled: true, resumeEnabled: false } }).then(() => (setTimeout(() => location.reload(), 300), true))`);
  await sleep(3000);
  await until(`document.querySelectorAll('#groups .group').length > 1`, 'the mock\'s catalogue in the app', 90000);
  for (const name of wanted) {
    if (!SCENARIOS[name]) { console.log(`FAIL  ${name}: no such scenario`); failed++; continue; }
    for (let attempt = 1; ; attempt++) {
      adb('logcat', '-c');
      try {
        const detail = await SCENARIOS[name]();
        const wrong = errors();
        assert(!wrong.length, `ExoPlayer failed: ${wrong.join(' / ')}`);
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
  // What the device has of the app, read before it is stopped: on CI's
  // runner the page never came and nothing said whether the engine ran.
  try {
    console.log(adb('shell', `ps -A | grep ${PACKAGE}; echo "sockets:"; cat /proc/net/unix 2>&1 | grep -i 'debugger\\|denied' | head -n 5; dumpsys activity activities | grep -m 2 'ResumedActivity'`));
  } catch (e) { console.log(`(the device said nothing: ${e.message})`); }
  failed++;
} finally {
  server.close();
  try { adb('shell', 'am', 'force-stop', PACKAGE); } catch { /* the device went away */ }
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
