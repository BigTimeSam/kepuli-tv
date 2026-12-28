// Scenarios of dev/playcheck.mjs: recordings: made, compressed, planned.
// Run by name, `node dev/playcheck.mjs <name>`; what each one is for is said
// over it, and in the list at the top of dev/playcheck.mjs.

import { writeFileSync } from 'node:fs';
import { connectionStats, session, sleep, evaluate, waitFor, DEVTOOLS_PORT, COMB_ON_SCREEN, CONNECTED, PLAYING, bare, click, messagesSeen, openLiveList, openSecondPlayer, playEpisode, videoState, watchMessages } from './shared.mjs';

/**
 * #9: the buffer is full long before the minute the download aims for, as
 * a 1080p remux fills Chrome's 150 MB. The page's own SourceBuffer is made
 * to throw QuotaExceededError once it holds 25 seconds, as the browser
 * throws it. Playback must wait for room and reach the end of the episode,
 * rather than stop with "SourceBuffer rejected the segment".
 */
export async function quota(page) {
  await evaluate(page, `(() => { window.__quota = 0; const orig = SourceBuffer.prototype.appendBuffer;
    SourceBuffer.prototype.appendBuffer = function (data) {
      const b = this.buffered; let held = 0;
      for (let i = 0; i < b.length; i++) held += b.end(i) - b.start(i);
      if (held > 25) { window.__quota++; throw new DOMException('The SourceBuffer is full, and cannot free space to append additional buffers.', 'QuotaExceededError'); }
      return orig.call(this, data); };
    return true; })()`);
  await playEpisode(page);
  await watchMessages(page);
  await evaluate(page, `document.getElementById('video').playbackRate = 4`);
  let last = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) {
    last = await videoState(page);
    if (last.t > 110 || last.overlay) break;
    await sleep(1000);
  }
  const full = await evaluate(page, 'window.__quota');
  const { titles } = await messagesSeen(page);
  const held = await evaluate(page, `(() => { const b = document.getElementById('video').buffered; let h = 0; for (let i = 0; i < b.length; i++) h += b.end(i) - b.start(i); return Math.round(h); })()`);
  const ok = full > 0 && last.t > 110 && !titles.includes('Playback failed');
  return { ok, detail: `${full} full-buffer refusals; reached ${last.t} s in ${((Date.now() - t0) / 1000).toFixed(0)} s holding ${held} s; titles ${JSON.stringify(titles)}` };
}

/**
 * A recording planned with the player then closed: background.js keeps an
 * alarm for the plan, and when it goes off with no player open it opens
 * one behind the tab in view, which makes the recording. Before the alarm
 * the plan waited for the next player and was marked missed. Chrome only —
 * the Firefox driver holds one tab.
 */
export async function closedplan(page, { target }) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs to find the tab the background opens, which the Marionette driver does not' };
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const tabs = () => fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/list`).then((r) => r.json());
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  let opened = null;
  // The background runs on the real clock: a page left on a test clock by
  // an earlier scenario (?testnow=) would plan in another time.
  const plain = bare(target.url).split('?')[0];
  try {
    await page.call('Page.navigate', { url: plain });
    await waitFor(page, CONNECTED, 'the player on the real clock');
    await openLiveList(page, 2);
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    await evaluate(page, `(async () => {
      const { state } = await import('./js/state.js');
      const { channelKey } = await import('./js/playing.js');
      const { accountKey } = await import('./js/config.js');
      const { stripItem } = await import('./js/coversui.js');
      const now = Date.now();
      await chrome.storage.local.set({ recordings: [{ id: 'rclosed', key: channelKey(state.config, state.playing), account: accountKey(state.config),
        channel: stripItem(state.playing), title: 'Planned', start: now + 4000, stop: now + 20000, programme: { start: now + 4000, stop: now + 20000 },
        state: 'planned', bytes: 0, createdAt: now }] });
    })()`);
    // The player goes away before the plan's time.
    await page.call('Page.navigate', { url: 'about:blank' });
    const mine = (tab) => tab.type === 'page' && tab.id !== target.id && bare(tab.url) === plain;
    for (let i = 0; i < 100 && !opened; i++) { await sleep(200); opened = (await tabs()).find(mine) || null; }
    assert(opened, 'no player was opened for the plan in 20 s');
    const second = session(opened.webSocketDebuggerUrl);
    const planState = `chrome.storage.local.get('recordings').then((d) => JSON.stringify(d.recordings))`;
    await waitFor(second, `chrome.storage.local.get('recordings').then((d) => d.recordings[0].state === 'done')`, 'the plan recorded by the opened player', 45000)
      .catch(async (err) => { throw new Error(`${err.message}: ${await evaluate(second, planState)}`); });
    const done = await evaluate(second, `chrome.storage.local.get('recordings').then((d) => d.recordings[0])`);
    const hidden = await evaluate(second, 'document.hidden');
    assert(done.bytes > 50000, `the plan recorded ${done.bytes} bytes`);
    assert(hidden, 'the opened player took the place of the tab in view');
    return { ok: true, detail: `with the player closed the plan opened one behind the tab in view and recorded ${Math.round(done.bytes / 1024)} kB` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    if (opened) await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/close/${opened.id}`).catch(() => {});
    await page.call('Page.navigate', { url: plain });
    await waitFor(page, CONNECTED, 'the player again');
    await evaluate(page, `(async () => {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry('recordings', { recursive: true }).catch(() => {});
      await chrome.storage.local.remove('recordings');
    })()`).catch(() => {});
  }
}

/**
 * The same old broadcast recorded and compressed (js/compress.js): MPEG-2
 * decoded by FFmpeg's decoder from its first picture, each interlaced
 * picture made of one field where its two are a comb, and beside the AC-3
 * track a stereo one the browser plays. The recording has every picture,
 * plays back with its sound, and has no comb in it.
 */
export async function recordold(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIVE_OLD = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, `import('./js/playing.js').then(({ playback }) => playback.engineKey === 'soft' && document.getElementById('video').currentTime > 1)`, 'the channel', 70000);
    await recordingFormat(page, 'h264');
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    await sleep(16000);
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state === 'done' && ['done', 'kept'].includes(r.comp?.state)))`, 'the compressing done', 120000);
    const r = await evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings[0])`);
    assert(r.comp.state === 'done' && r.ext === 'mp4' && r.bytes < r.comp.total, `the recording: ${JSON.stringify({ comp: r.comp, ext: r.ext, bytes: r.bytes })}`);
    // The file: a picture track with every picture, the sound as it was sent, and its stereo copy.
    const file = await evaluate(page, `(async () => {
      const { recordingBlob } = await import('./js/recorder.js');
      const b = new Uint8Array(await (await recordingBlob(${JSON.stringify(r.id)}, 'video/mp4')).arrayBuffer());
      const view = new DataView(b.buffer);
      const text = new TextDecoder('latin1').decode(b.subarray(0, 4000));
      const boxes = function* (from, to) { for (let at = from; at + 8 <= to;) { const size = view.getUint32(at); const type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]); yield [type, at + 8, at + size]; if (size < 8) return; at += size; } };
      let pictures = 0, tracks = 0;
      for (const [type, from, to] of boxes(0, b.length)) {
        if (type === 'moov') for (const [t2] of boxes(from, to)) if (t2 === 'trak') tracks++;
        if (type === 'moof') for (const [t2, f2, e2] of boxes(from, to)) { if (t2 !== 'traf') continue; let id = 0; for (const [t3, f3] of boxes(f2, e2)) { if (t3 === 'tfhd') id = view.getUint32(f3 + 4); if (t3 === 'trun' && id === 1) pictures += view.getUint32(f3 + 4); } }
      }
      return { tracks, pictures, kinds: ['avc1', 'ac-3', 'mp4a', 'Opus'].filter((k) => text.includes(k)) };
    })()`);
    const seconds = (r.endedAt - r.startedAt) / 1000;
    assert(file.tracks === 3 && file.kinds.includes('avc1') && file.kinds.includes('ac-3') && (file.kinds.includes('mp4a') || file.kinds.includes('Opus')), `the file's tracks: ${JSON.stringify(file)}`);
    assert(file.pictures > seconds * 25 * 0.85 && file.pictures < seconds * 25 * 1.25, `${file.pictures} pictures of a recording ${seconds.toFixed(1)} s long at 25 a second`);
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open && document.querySelectorAll('#recordings-list .choice-row').length === 1`, 'the recordings');
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Play').click()`, { gesture: true });
    await waitFor(page, `${PLAYING} && Number.isFinite(document.getElementById('video').duration) && document.getElementById('video').currentTime > 2 && document.getElementById('video').videoWidth > 0`, 'the recording played back', 30000);
    const comb = await evaluate(page, COMB_ON_SCREEN);
    const played = await evaluate(page, `(() => { const v = document.getElementById('video'); return { w: v.videoWidth, h: v.videoHeight, sound: v.webkitAudioDecodedByteCount ?? (v.mozHasAudio ? 1 : 0) }; })()`);
    assert(played.sound > 0, 'the recording plays back silent: its sound is AC-3, and the stereo copy is what the browser plays');
    assert(played.w > 900 && played.w < 1100 && played.h === 576, `the recording is ${played.w} x ${played.h}`);
    assert(comb < 1, `the recording is combed (${comb.toFixed(2)})`);
    return { ok: true, detail: `an old broadcast recorded as H.264: ${r.comp.total} bytes became ${r.bytes}, ${file.pictures} pictures of ${seconds.toFixed(1)} s, tracks ${file.kinds.join(', ')}, played back ${played.w} x ${played.h} with sound and no comb (${comb.toFixed(2)})` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIVE_OLD = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    await evaluate(page, `chrome.storage.local.get('settings').then((d) => chrome.storage.local.set({ recordings: [], settings: { ...d.settings, recordingFormat: 'source' } }))`).catch(() => {});
    await page.call('Page.reload').catch(() => {});
    await waitFor(page, CONNECTED, 'the connection after the reload').catch(() => {});
  }
}

/**
 * A recording compressed with an encoder the page borrows, as it does in
 * the Android apps, whose engine has none (js/appcodec.js). The scenario
 * plays the app's side: an HTTP server that takes a piece of the picture
 * and answers with the same piece encoded again (by ffmpeg here, by the
 * device's hardware there). The page cuts the picture into pieces at its
 * key pictures and lays the answers into the recording: every picture is
 * there once, each as long as the one before it, across the pieces' ends;
 * the sound is the stream's own; and it plays back.
 */
export async function appcodec(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const http = await import('node:http');
  const { execFile, spawnSync: probe } = await import('node:child_process');
  // The encoder's part is played by ffmpeg, which a machine may not have:
  // the CI's Chrome job installs it only when it renders the mock's media,
  // which come from a cache otherwise ("spawn ffmpeg ENOENT", twice red).
  if (probe('ffmpeg', ['-version']).error) return { ok: true, detail: 'skipped: no ffmpeg on this machine to play the device\'s encoder with' };
  const { mkdtempSync, writeFileSync, readFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join: joinPath } = await import('node:path');
  const dir = mkdtempSync(joinPath(tmpdir(), 'kepuli-appcodec-'));
  const TOKEN = 'a-word-for-the-test';
  const asked = [];
  /** What ffmpeg said when it could not encode a piece: the reason a failure of this scenario names. */
  const refused = [];
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  const encoder = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    if (url.searchParams.get('token') !== TOKEN) { res.writeHead(403, cors); return res.end('no'); }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const n = asked.length;
      const input = joinPath(dir, `in${n}.mp4`), output = joinPath(dir, `out${n}.mp4`);
      writeFileSync(input, Buffer.concat(chunks));
      asked.push({ codec: url.searchParams.get('codec'), bitrate: Number(url.searchParams.get('bitrate')), bytes: Buffer.concat(chunks).length });
      // Every picture of the piece, in order, none shown later than it is decoded: as a device's encoder gives them.
      execFile('ffmpeg', ['-v', 'error', '-y', '-i', input, '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-b:v', String(url.searchParams.get('bitrate')), '-fps_mode', 'passthrough', output], (err, _out, stderr) => {
        if (err) { refused.push(`piece ${n} of ${asked[n].bytes} bytes: ${String(stderr || err.message).trim().slice(-400)}`); res.writeHead(500, cors); return res.end(String(stderr || err.message).slice(0, 300)); }
        const body = readFileSync(output);
        res.writeHead(200, { ...cors, 'Content-Type': 'video/mp4', 'Content-Length': body.length });
        res.end(body);
      });
    });
  });
  await new Promise((resolve) => encoder.listen(0, '127.0.0.1', resolve));
  const port = encoder.address().port;
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    // The app's word of its encoder, as PlayerActivity says it when the page connects.
    await evaluate(page, `import('./js/appcodec.js').then((m) => { m.lend({ port: ${port}, token: ${JSON.stringify(TOKEN)}, formats: ['h264', 'hevc'] }); return true; })`);
    const offered = await recordingFormat(page, 'h264');
    assert(offered.formats.join() === 'source,mp4,h264,hevc', `the formats offered with the app's encoder: ${offered.formats.join()} (the device's, not the browser's)`);
    // The device's encoder makes eight bits of an HDR picture, and the settings say so where it is the one used.
    assert(offered.hdr, 'the settings do not say that the app compresses an HDR picture to SDR');
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    await sleep(26000);
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state === 'done' && ['done', 'kept'].includes(r.comp?.state)))`, 'the compressing done', 120000);
    const r = await evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings[0])`);
    assert(r.comp.state === 'done' && r.ext === 'mp4', `the recording: ${JSON.stringify({ comp: r.comp, ext: r.ext })}; the encoder was asked ${asked.length} times and refused ${refused.length}: ${refused.slice(0, 2).join(' | ') || 'nothing'}`);
    assert(asked.length >= 2 && asked.every((a) => a.codec === 'h264' && a.bitrate > 100000), `the encoder was asked ${JSON.stringify(asked)}`);
    // The file: every picture as long as the one before it, across the pieces' ends, and the sound beside it.
    const file = await evaluate(page, `(async () => {
      const { recordingBlob } = await import('./js/recorder.js');
      const b = new Uint8Array(await (await recordingBlob(${JSON.stringify(r.id)}, 'video/mp4')).arrayBuffer());
      const view = new DataView(b.buffer);
      const boxes = function* (from, to) { for (let at = from; at + 8 <= to;) { const size = view.getUint32(at); const type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]); yield [type, at + 8, at + size]; if (size < 8) return; at += size; } };
      let pictures = 0, tracks = 0, sound = 0; const lengths = {};
      for (const [type, from, to] of boxes(0, b.length)) {
        if (type === 'moov') for (const [t2] of boxes(from, to)) if (t2 === 'trak') tracks++;
        if (type === 'moof') for (const [t2, f2, e2] of boxes(from, to)) { if (t2 !== 'traf') continue; let id = 0; for (const [t3, f3] of boxes(f2, e2)) { if (t3 === 'tfhd') id = view.getUint32(f3 + 4); if (t3 !== 'trun') continue; const n = view.getUint32(f3 + 4); if (id === 1) { pictures += n; for (let i = 0; i < n; i++) { const d = view.getUint32(f3 + 12 + 16 * i); lengths[d] = (lengths[d] || 0) + 1; } } else sound += n; } }
      }
      return { tracks, pictures, sound, lengths };
    })()`);
    const odd = Object.entries(file.lengths).filter(([d]) => Number(d) !== 3600).reduce((n, [, count]) => n + count, 0);
    assert(file.tracks === 2 && file.sound > 100, `the file's tracks: ${JSON.stringify(file)}`);
    // The mock's stream starts over every two minutes, and the CI's runner
    // has shown one more picture out of step (2 of 773, with its older
    // ffmpeg as the encoder; a device's own gave none in 3,664). What this
    // is here for is a piece's end that loses or doubles pictures, which
    // breaks the step at every piece: three or more.
    assert(file.pictures > 500 && odd <= 2, `${file.pictures} pictures, ${odd} of them not a twenty-fifth of a second long: ${JSON.stringify(file.lengths)} (a piece's end lost or doubled pictures)`);
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open && document.querySelectorAll('#recordings-list .choice-row').length === 1`, 'the recordings');
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Play').click()`, { gesture: true });
    await waitFor(page, `${PLAYING} && Number.isFinite(document.getElementById('video').duration) && document.getElementById('video').currentTime > 2 && document.getElementById('video').videoWidth > 0`, 'the recording played back', 30000);
    return { ok: true, detail: `the page cut the picture into ${asked.length} pieces for a borrowed encoder and laid the answers into the recording: ${file.pictures} pictures, each a twenty-fifth of a second, ${file.sound} sound frames beside them, ${r.comp.total} bytes became ${r.bytes}, and it plays` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    encoder.close();
    rmSync(dir, { recursive: true, force: true });
    await evaluate(page, `import('./js/appcodec.js').then((m) => { m.lend(null); return true; })`).catch(() => {});
    await evaluate(page, `chrome.storage.local.get('settings').then((d) => chrome.storage.local.set({ recordings: [], settings: { ...d.settings, recordingFormat: 'source' } }))`).catch(() => {});
  }
}

/** Settings: recording on (through its reminder, when it is off) and the format a recording is compressed to. */
async function recordingFormat(page, format) {
  await evaluate(page, `document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'settings');
  await evaluate(page, `document.getElementById('tab-playback').click()`);
  await sleep(300);
  if (!(await evaluate(page, `document.getElementById('f-record').checked`))) {
    await evaluate(page, `document.getElementById('f-record').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('rec-consent').open`, 'the recording reminder');
    await evaluate(page, `document.getElementById('rec-consent-ok').click()`);
  }
  const offered = await evaluate(page, `({ shown: !document.getElementById('record-format').hidden, formats: [...document.getElementById('f-recformat').options].map((o) => o.value), quality: !document.getElementById('recquality-field').hidden })`);
  await evaluate(page, `(() => { const f = document.getElementById('f-recformat'); f.value = ${JSON.stringify(format)}; f.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  // What is said of the format chosen: the quality's field, and the app's word on HDR, which is true of a compressed recording alone.
  const after = await evaluate(page, `({ qualityAfter: !document.getElementById('recquality-field').hidden, hdr: !document.getElementById('recformat-hdr').hidden })`);
  await evaluate(page, `document.getElementById('f-save').click()`);
  await waitFor(page, `!document.getElementById('setup').open`, 'settings saved');
  await waitFor(page, `chrome.storage.local.get('settings').then((d) => d.settings.recordingFormat === ${JSON.stringify(format)})`, 'the format in the settings');
  return { ...offered, ...after };
}

/**
 * A recording compressed where the browser's own decoder does not read
 * the picture, as Chrome's does not read an interlaced channel sent as
 * fields: FFmpeg's decoder takes over (js/ffvideo.js, wasm in a worker),
 * the stream is read again from its beginning, and the recording comes
 * out whole. The browser's decoder is made to refuse every picture here,
 * the mock having no such channel.
 */
export async function recordsoft(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    await recordingFormat(page, 'h264');
    // As Chrome's decoder does with a channel sent as fields: a few
    // pictures at every start, then no more. Its refusals do not all come
    // at once: for twelve seconds from the first picture, the pictures
    // past the fifteenth are only lost here, and they are refused after
    // that, in the recording's third part. By then the second part has
    // been done with, with the first part's few pictures waiting to be
    // written. A file begun from them could not be begun again, as the
    // stream behind it is deleted, so nothing is begun before the decoder
    // has handed a steady run of pictures: the whole length, asserted
    // below, is what tells.
    await evaluate(page, `(() => { window.__refused = 0; let first = 0; const decode = VideoDecoder.prototype.decode; const taken = new WeakMap();
      VideoDecoder.prototype.decode = function (chunk) { first ||= Date.now(); const n = (taken.get(this) || 0) + 1; taken.set(this, n); if (n <= 15) return decode.call(this, chunk); if (Date.now() - first < 12000) return; window.__refused++; throw new Error('refused for the test'); };
      return true; })()`);
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    // Three parts, one every ten seconds: the pictures of the first are there when the second is done with.
    await sleep(24000);
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state === 'done' && ['done', 'kept'].includes(r.comp?.state)))`, 'the compressing done', 90000);
    const r = await evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings[0])`);
    const wasm = await evaluate(page, `({ refused: window.__refused, playing: (() => { const v = document.getElementById('video'); return v.readyState >= 2 && !v.paused; })() })`);
    assert(wasm.refused >= 1, `the browser's decoder refused nothing (${wasm.refused}): the other decoder was not what read the stream`);
    assert(r.comp.state === 'done' && r.ext === 'mp4' && r.bytes < r.comp.total, `the recording: ${JSON.stringify({ comp: r.comp, ext: r.ext, bytes: r.bytes })}`);
    assert(wasm.playing, 'the channel stopped while its recording was decoded');
    // The whole of it: its length is the recording's, not what was left after the first tries.
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open && document.querySelectorAll('#recordings-list .choice-row').length === 1`, 'the recordings');
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Play').click()`, { gesture: true });
    await waitFor(page, `${PLAYING} && Number.isFinite(document.getElementById('video').duration) && document.getElementById('video').currentTime > 2 && document.getElementById('video').videoWidth > 0`, 'the recording played back', 30000);
    const length = await evaluate(page, `document.getElementById('video').duration`);
    const recorded = (r.endedAt - r.startedAt) / 1000;
    assert(length > recorded - 6 && length < recorded + 6, `the compressed recording is ${length.toFixed(1)} s long, the recording ${recorded.toFixed(1)} s`);
    // And its picture is all there. The sound alone made the file as long
    // when the picture was the fifteen frames the browser's decoder had
    // handed before it gave up (123 kB of a recording of 5.9 MB).
    await waitFor(page, `document.getElementById('video').currentTime > 6`, 'six seconds of the recording played', 30000);
    const frames = await evaluate(page, `document.getElementById('video').getVideoPlaybackQuality().totalVideoFrames`);
    assert(frames > 75, `six seconds of the compressed recording showed ${frames} pictures: the file was begun from the few the first decoder gave`);
    return { ok: true, detail: `the browser's decoder refused ${wasm.refused} pictures, FFmpeg's read the stream again from its beginning: ${r.comp.total} bytes became ${r.bytes} of MP4, ${length.toFixed(1)} s long of ${recorded.toFixed(1)} s recorded, ${frames} pictures in its first six seconds, the channel playing on beside it` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    await evaluate(page, `chrome.storage.local.get('settings').then((d) => chrome.storage.local.set({ recordings: [], settings: { ...d.settings, recordingFormat: 'source' } }))`).catch(() => {});
    // The decoder as the browser has it, for the scenarios after this one.
    await page.call('Page.reload').catch(() => {});
    await waitFor(page, CONNECTED, 'the connection after the reload').catch(() => {});
  }
}

/**
 * A compressing that cannot keep up: the recording is over when it is
 * stopped, and says so then, while what is left of it is compressed.
 * The list said "Recording…" until the compressing had caught up, half a
 * minute with AV1 in Firefox, with Stop already pressed and nothing more
 * being recorded. The browser's decoder is slowed here to eight pictures a
 * second, a third of what the channel sends.
 */
export async function recordbehind(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const first = () => evaluate(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || [])[0] || null)`);
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    await recordingFormat(page, 'h264');
    // Each picture waits an eighth of a second for the one before it, a
    // flush waits for them all, and the ones waiting count in the
    // decoder's queue, which is what the compressor holds its reading by:
    // as a slow decoder's do.
    await evaluate(page, `(() => { const decode = VideoDecoder.prototype.decode, flush = VideoDecoder.prototype.flush; const line = new WeakMap(), waiting = new WeakMap();
      const queue = Object.getOwnPropertyDescriptor(VideoDecoder.prototype, 'decodeQueueSize').get;
      Object.defineProperty(VideoDecoder.prototype, 'decodeQueueSize', { configurable: true, get() { return queue.call(this) + (waiting.get(this) || 0); } });
      VideoDecoder.prototype.decode = function (chunk) {
        waiting.set(this, (waiting.get(this) || 0) + 1);
        line.set(this, (line.get(this) || Promise.resolve()).then(() => new Promise((r) => setTimeout(r, 120))).then(() => {
          waiting.set(this, waiting.get(this) - 1);
          if (this.state === 'configured') decode.call(this, chunk); else this.dispatchEvent(new Event('dequeue'));
        }));
      };
      VideoDecoder.prototype.flush = function () { return (line.get(this) || Promise.resolve()).then(() => flush.call(this)); };
      return true; })()`);
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    // Two parts, the first of them read ten seconds in: the compressing is well behind when Stop is pressed.
    await sleep(14000);
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    const stopped = Date.now();
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state !== 'recording'))`, 'the recording said to be over, with its compressing still behind', 5000);
    const over = await first();
    const said = (Date.now() - stopped) / 1000;
    // Its compressing has not come to an end: no state yet, before the file is begun, or running.
    assert(over.state === 'done' && over.comp?.format === 'h264' && !['done', 'kept'].includes(over.comp.state), `the recording when it was stopped: ${JSON.stringify({ state: over.state, comp: over.comp })} (the test's decoder was not slow enough if the compressing was done already)`);
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => ['done', 'kept'].includes(r.comp?.state)))`, 'the compressing done', 240000);
    const r = await first();
    const took = (Date.now() - stopped) / 1000;
    assert(r.state === 'done' && r.comp.state === 'done' && r.ext === 'mp4', `the recording in the end: ${JSON.stringify({ state: r.state, comp: r.comp, ext: r.ext })}`);
    return { ok: true, detail: `stopped, the recording was said to be over in ${said.toFixed(1)} s; its compressing went on for ${took.toFixed(0)} s more and left an MP4 of ${r.bytes} bytes` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    // A failure above leaves the slowed compressing under way, and a page
    // loaded again in the middle of it did not answer the scenario after
    // this one: it is seen to its end first.
    await evaluate(page, `document.getElementById('btn-record').getAttribute('aria-pressed') === 'true' && document.getElementById('btn-record').click()`, { gesture: true }).catch(() => {});
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state !== 'recording' && (!r.comp || ['done', 'kept'].includes(r.comp.state))))`, 'the slowed compressing over', 240000).catch(() => {});
    await evaluate(page, `chrome.storage.local.get('settings').then((d) => chrome.storage.local.set({ recordings: [], settings: { ...d.settings, recordingFormat: 'source' } }))`).catch(() => {});
    // The decoder as the browser has it, for the scenarios after this one.
    await page.call('Page.reload').catch(() => {});
    await waitFor(page, CONNECTED, 'the connection after the reload').catch(() => {});
  }
}

/**
 * A recording compressed (js/compress.js): with a format chosen in
 * Settings the channel's picture is encoded again behind the recording,
 * and what is left on the disk is an MP4 of compressed parts, smaller
 * than the stream, which plays back. One recorded as broadcast is
 * compressed afterwards from the list.
 */
export async function recordcompress(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  // KEPULI_COMPRESS_FORMAT: hevc, vp9 or av1 in place of h264, where the browser has it.
  const FORMAT = process.env.KEPULI_COMPRESS_FORMAT || 'h264';
  const list = () => evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings || [])`);
  const onDisk = (id) => evaluate(page, `(async () => {
    const root = await navigator.storage.getDirectory();
    const dir = await (await root.getDirectoryHandle('recordings')).getDirectoryHandle(${JSON.stringify(id)});
    const names = [];
    for await (const [name] of dir.entries()) names.push(name);
    names.sort();
    let size = 0;
    for (const name of names) size += (await (await dir.getFileHandle(name)).getFile()).size;
    const head = names.length ? new TextDecoder('latin1').decode(await (await (await dir.getFileHandle(names[0])).getFile()).slice(4, 8).arrayBuffer()) : '';
    return { size, kinds: [...new Set(names.map((n) => n.split('.').pop()))], head };
  })()`);
  const settings = (format) => recordingFormat(page, format);
  const recordFor = async (ms) => {
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    await sleep(ms);
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state === 'done'))`, 'the recording saved', 20000)
      .catch(async (err) => { throw new Error(`${err.message}: ${await evaluate(page, `chrome.storage.local.get('recordings').then((d) => JSON.stringify({ recordings: d.recordings, button: document.getElementById('btn-record').title, overlay: document.getElementById('overlay').hidden ? '' : document.getElementById('overlay').innerText }))`)}, the server's connections ${JSON.stringify(connectionStats())}`); });
  };
  const rows = () => evaluate(page, `[...document.querySelectorAll('#recordings-list .choice-row')].map((row) => ({ text: row.querySelector('.rec-info').textContent, buttons: [...row.querySelectorAll('button')].map((b) => b.textContent || b.title) }))`);
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    const offered = await settings(FORMAT);
    assert(offered.shown && offered.formats[0] === 'source' && offered.formats.includes(FORMAT) && !offered.hdr && !offered.quality && offered.qualityAfter,
      `the format in Settings: ${JSON.stringify(offered)}`);
    await recordFor(14000);
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings[0].comp?.state !== 'running' && d.recordings[0].comp?.state !== undefined)`, 'the compressing done', 60000);
    const [first] = await list();
    const disk = await onDisk(first.id);
    assert(first.comp.state === 'done' && first.ext === 'mp4', `the recording was not compressed: ${JSON.stringify(first.comp)}, ${first.ext}`);
    assert(disk.size === first.bytes && disk.kinds.join() === 'cpart' && disk.head === 'ftyp', `on the disk ${JSON.stringify(disk)}, listed ${first.bytes}`);
    assert(first.bytes < first.comp.total, `compressed to ${first.bytes} bytes from ${first.comp.total}`);
    // The picture and the sound of each second in one fragment: a player
    // that reads the file from front to back (VLC) had no sound when they
    // lay ten seconds apart.
    const laid = await evaluate(page, `(async () => {
      const { recordingBlob } = await import('./js/recorder.js');
      const b = new Uint8Array(await (await recordingBlob(${JSON.stringify(first.id)}, 'video/mp4')).arrayBuffer());
      const view = new DataView(b.buffer);
      const boxes = function* (from, to) { for (let at = from; at + 8 <= to;) { const size = view.getUint32(at); const type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]); yield [type, at + 8, at + size]; if (size < 8) return; at += size; } };
      const scale = {}; let fragments = 0, both = 0, longest = 0;
      for (const [type, from, to] of boxes(0, b.length)) {
        if (type === 'moov') for (const [t2, f2, e2] of boxes(from, to)) { if (t2 !== 'trak') continue; let id = 0, ts = 0; for (const [t3, f3, e3] of boxes(f2, e2)) { if (t3 === 'tkhd') id = view.getUint32(f3 + 12); if (t3 === 'mdia') for (const [t4, f4] of boxes(f3, e3)) if (t4 === 'mdhd') ts = view.getUint32(f4 + 12); } scale[id] = ts; }
        if (type !== 'moof') continue;
        fragments++; let tracks = 0;
        for (const [t2, f2, e2] of boxes(from, to)) { if (t2 !== 'traf') continue; tracks++; let id = 0, span = 0; for (const [t3, f3] of boxes(f2, e2)) { if (t3 === 'tfhd') id = view.getUint32(f3 + 4); if (t3 === 'trun') { const n = view.getUint32(f3 + 4); for (let i = 0; i < n; i++) span += view.getUint32(f3 + 12 + 16 * i); } } longest = Math.max(longest, span / scale[id]); }
        if (tracks > 1) both++;
      }
      return { tracks: Object.keys(scale).length, fragments, both, longest: +longest.toFixed(2) };
    })()`);
    // Not every one: where the mock's stream starts over, the sound's run is cut and has a fragment of its own.
    assert(laid.tracks === 2 && laid.fragments > 5 && laid.both >= laid.fragments * 0.5 && laid.longest <= 1.2,
      `the file's fragments: ${JSON.stringify(laid)} (two tracks, half the fragments or more holding both, none longer than a second: an encoder slower than the programme, the CI runner's Firefox, leaves the sound ahead in some)`);
    // In the list: played, saved and deleted as any other, nothing left to compress.
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open && document.querySelectorAll('#recordings-list .choice-row').length === 1`, 'the recordings');
    const [row] = await rows();
    assert(row.buttons.includes('Play') && !row.buttons.includes('Compress') && !/Compressing|Not compressed/.test(row.text), `the compressed recording's row: ${JSON.stringify(row)}`);
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Play').click()`, { gesture: true });
    // The file's own length tells it from the channel that was on: a live picture has none.
    await waitFor(page, `${PLAYING} && Number.isFinite(document.getElementById('video').duration) && document.getElementById('video').currentTime > 2 && document.getElementById('video').videoWidth > 0`, 'the compressed recording played back', 30000);
    const heard = await evaluate(page, `(() => { const v = document.getElementById('video'); return { audio: v.webkitAudioDecodedByteCount ?? v.mozHasAudio ?? null, duration: v.duration }; })()`);
    assert((heard.audio === null || heard.audio === true || heard.audio > 0) && heard.duration > 8 && heard.duration < 30, `the compressed recording's sound and length: ${JSON.stringify(heard)}`);

    // One recorded as broadcast, compressed afterwards.
    await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
    await sleep(1000);
    await settings('source');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel again', 40000);
    await recordFor(10000);
    const plain = (await list()).find((r) => r.id !== first.id);
    assert(plain.ext === 'ts' && !plain.comp, `recorded as broadcast: ${plain.ext}, ${JSON.stringify(plain.comp)}`);
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open && document.querySelectorAll('#recordings-list .choice-row').length === 2`, 'two recordings');
    assert(!(await rows()).some((r) => r.buttons.includes('Compress')), 'Compress is offered with no format chosen');
    await evaluate(page, `document.getElementById('recordings').close()`);
    await settings(FORMAT);
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open && [...document.querySelectorAll('#recordings-list button')].filter((b) => b.textContent === 'Compress').length === 1`, 'Compress on the one recorded as broadcast');
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Compress').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings.every((r) => r.comp?.state === 'done'))`, 'the second compressing done', 60000);
    const later = (await list()).find((r) => r.id === plain.id);
    const laterDisk = await onDisk(later.id);
    assert(later.ext === 'mp4' && laterDisk.kinds.join() === 'cpart' && laterDisk.size === later.bytes && later.bytes < plain.bytes,
      `compressed afterwards: ${later.ext}, ${JSON.stringify(laterDisk)}, ${later.bytes} of ${plain.bytes}`);
    await evaluate(page, `document.getElementById('recordings').close()`);

    // One whose tab was closed while it was being compressed: the next
    // player to open goes on with it.
    await settings('source');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel a third time', 40000);
    await recordFor(8000);
    const left = (await list()).find((r) => r.id !== first.id && r.id !== plain.id);
    await evaluate(page, `chrome.storage.local.get(['recordings', 'settings']).then((d) => chrome.storage.local.set({
      settings: { ...d.settings, recordingFormat: ${JSON.stringify(FORMAT)} },
      recordings: d.recordings.map((r) => (r.id === ${JSON.stringify(left.id)} ? { ...r, comp: { format: ${JSON.stringify(FORMAT)}, quality: 'medium', state: 'running' } } : r)),
    }))`);
    await page.call('Page.reload');
    await waitFor(page, CONNECTED, 'the connection after the reload');
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings.every((r) => r.comp?.state === 'done'))`, 'the compressing gone on with after the reload', 60000);
    const resumed = (await list()).find((r) => r.id === left.id);
    const resumedDisk = await onDisk(left.id);
    assert(resumed.ext === 'mp4' && resumedDisk.kinds.join() === 'cpart' && resumedDisk.size === resumed.bytes && resumed.bytes < left.bytes,
      `gone on with after a reload: ${resumed.ext}, ${JSON.stringify(resumedDisk)}, ${resumed.bytes} of ${left.bytes}`);
    return { ok: true, detail: `recorded as ${FORMAT} (of ${offered.formats.slice(1).join(', ')}): ${first.comp.total} bytes of stream became ${first.bytes} of MP4, which plays; one recorded as broadcast compressed afterwards from ${plain.bytes} to ${later.bytes}; one left by a closed tab compressed by the next player from ${left.bytes} to ${resumed.bytes}` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    await evaluate(page, `chrome.storage.local.get('settings').then((d) => chrome.storage.local.set({ settings: { ...d.settings, recordingFormat: 'source' } }))`).catch(() => {});
  }
}

/**
 * A recording laid into an MP4 as it was sent (js/compress.js COPY): every
 * picture and frame of sound of the stream is in the file, also when the
 * work was broken off and gone on with; the name it is saved by tells what
 * was ticked in Settings, whose example shows it; and the statistics over
 * the picture name the stream's codecs when asked for the details.
 */
export async function recordmp4(page) {
  // KEPULI_SHOTS_DIR: what the new parts look like, to be judged by eye.
  const shoot = async (name) => {
    if (!process.env.KEPULI_SHOTS_DIR) return;
    const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${process.env.KEPULI_SHOTS_DIR}/${name}.png`, Buffer.from(data, 'base64'));
  };
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const list = () => evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings || [])`);
  const recordFor = async (ms) => {
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    await sleep(ms);
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    // The recording is said to be over before its MP4 is: until then its
    // comp has no state at all or 'running', and on a busy computer the list
    // was read in between.
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state === 'done' && (!r.comp || ['done', 'kept'].includes(r.comp.state))))`, 'the recording saved', 30000);
  };
  const openPlayback = async () => {
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await evaluate(page, `document.getElementById('tab-playback').click()`);
  };
  const save = async () => {
    await evaluate(page, `document.getElementById('f-save').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings saved');
  };
  // Saved by the button in the list, the name read from the link it presses.
  const savedAs = async (id) => {
    await evaluate(page, `(() => { window.__names = []; window.__click ||= HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__names.push(this.download); else window.__click.call(this); }; document.getElementById('btn-recordings-menu').click(); })()`);
    await waitFor(page, `document.getElementById('recordings').open`, 'the recordings');
    await evaluate(page, `document.querySelectorAll('#recordings-list .choice-row')[${id}].querySelector('button[aria-label="Save as a file"], button[title^="Save"]').click()`);
    await waitFor(page, `window.__names.length === 1`, 'the file saved');
    return evaluate(page, `(() => { HTMLAnchorElement.prototype.click = window.__click; document.getElementById('recordings').close(); return window.__names[0]; })()`);
  };
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    // As broadcast, with a plain name.
    await recordingFormat(page, 'source');
    await recordFor(9000);
    const [plain] = await list();
    const plainName = await savedAs(0);
    assert(/^Aurora Cinema – .+ – \d{4}-\d\d-\d\d \d\d\.\d\d\.ts$/.test(plainName), `the plain name: ${plainName}`);

    // Its stream laid into an MP4 here, in one go and broken off half way: the same pictures and sound.
    const counted = await evaluate(page, `(async () => {
      const { recordingBlob } = await import('./js/recorder.js');
      const { Compressor } = await import('./js/compress.js');
      const { TsDemuxer } = await import('./js/tsdemux.js');
      const src = new Uint8Array(await (await recordingBlob(${JSON.stringify(plain.id)})).arrayBuffer());
      const SIZE = Math.ceil(src.length / 9);
      const make = async (breakAt) => {
        const parts = new Map(), out = [];
        let n = 0, state = null;
        for (let at = 0; at < src.length; at += SIZE) parts.set(n++, src.slice(at, at + SIZE));
        const start = () => new Compressor({ format: 'mp4', quality: 'medium', saved: state, onProgress: (s) => { state = structuredClone(s); },
          io: { read: async (i) => { if (!parts.has(i)) throw new Error('part ' + i + ' is gone'); return parts.get(i); }, write: async (i, chunks) => { out[i] = new Uint8Array(await new Blob(chunks).arrayBuffer()); }, remove: async (i) => { parts.delete(i); } } });
        let comp = start();
        if (breakAt) { await comp.through(breakAt); comp.stop(); comp = start(); }
        if (!(await comp.finish(n))) return comp.kept || String(comp.fatal);
        const b = new Uint8Array(await new Blob(out).arrayBuffer()), view = new DataView(b.buffer);
        const count = {};
        let last = -1, back = 0;
        const walk = (from, to, id) => { for (let at = from; at + 8 <= to;) { const size = view.getUint32(at), type = String.fromCharCode(...b.subarray(at + 4, at + 8));
          if (type === 'moof' || type === 'traf') id = walk(at + 8, at + size, id);
          if (type === 'tfhd') id = view.getUint32(at + 12);
          if (type === 'tfdt' && id === 1) { const now = view.getUint32(at + 12) * 2 ** 32 + view.getUint32(at + 16); if (now <= last) back++; last = now; }
          if (type === 'trun') count[id] = (count[id] || 0) + view.getUint32(at + 12);
          at += size; } return id; };
        walk(0, b.length, 0);
        return { pictures: count[1], sound: count[2], back, left: parts.size };
      };
      const demux = new TsDemuxer(), units = demux.push(src);
      const pid = demux.tracks.find((x) => x.kind === 'video').pid;
      return { sent: units.filter((u) => u.pid === pid).length, whole: await make(0), broken: await make(6) };
    })()`);
    // The pictures before the first key picture have nothing to be drawn from; a mock channel begins with one.
    assert(counted.whole.pictures >= counted.sent - 2 && counted.whole.sound > 100 && !counted.whole.back && !counted.whole.left, `laid into an MP4: ${JSON.stringify(counted)}`);
    assert(JSON.stringify(counted.broken) === JSON.stringify(counted.whole), `broken off and gone on with: ${JSON.stringify(counted)}`);

    // Settings: the example is there before anything is ticked, and follows the ticks and the format.
    await openPlayback();
    const example = `(() => { const p = document.getElementById('recname-example'); return p.getClientRects().length ? document.getElementById('recname-file').textContent : ''; })()`;
    const tick = (id) => evaluate(page, `(document.getElementById('${id}').click(), ${example})`);
    const names = [await evaluate(page, example), await tick('f-recname-codecs'), await tick('f-recname-size'), await tick('f-recname-fps')];
    const format = await evaluate(page, `(() => { const f = document.getElementById('f-recformat'); f.value = 'mp4'; f.dispatchEvent(new Event('change', { bubbles: true })); return { example: ${example}, quality: !document.getElementById('recquality-field').hidden, hint: !document.getElementById('recformat-mp4').hidden, other: !document.getElementById('recformat-hint').hidden }; })()`);
    const details = await evaluate(page, `(() => { const box = document.getElementById('stats-details'), was = box.hidden; document.getElementById('f-stats').click(); document.getElementById('f-statsdetails').click(); return { was, now: box.hidden }; })()`);
    await shoot('recname');
    assert(/ \d\d\.\d\d\.ts$/.test(names[0]) && / \[H264 AAC\]\.ts$/.test(names[1]) && / \[H264 AAC 1080p\]\.ts$/.test(names[2]) && / \[H264 AAC 1080p50\]\.ts$/.test(names[3]), `the example of the name: ${JSON.stringify(names)}`);
    assert(/ 1080p50\]\.mp4$/.test(format.example) && !format.quality && format.hint && !format.other, `MP4 without re-encoding in Settings: ${JSON.stringify(format)}`);
    assert(details.was && !details.now, `the statistics' details follow their switch: ${JSON.stringify(details)}`);
    await save();
    const kept = await evaluate(page, `chrome.storage.local.get('settings').then((d) => d.settings)`);
    assert(kept.recNameCodecs && kept.recNameSize && kept.recNameFps && kept.statsDetails && kept.recordingFormat === 'mp4', 'the settings were not kept');

    // Said over the picture, a line each. The rate is counted over two rounds.
    const badge = () => evaluate(page, `(() => { const b = document.getElementById('statbadge'); return Object.fromEntries([...b.querySelectorAll('span')].map((s) => [s.textContent, s.nextSibling.textContent])); })()`);
    await waitFor(page, `/\\d fps/.test(document.getElementById('statbadge').textContent)`, 'the pictures a second counted', 15000);
    const said = await badge();
    assert(/^TS, /.test(said.Format) && /^H\.264, \d+×\d+, \d+ fps$/.test(said.Video) && said.Audio === 'AAC' && /\d \/ \d/.test(said['Dropped frames']) && / s$/.test(said.Buffer), `the statistics' details: ${JSON.stringify(said)}`);
    // What decodes it is what this browser says of such a picture, and nothing of one too small to tell.
    const claim = await evaluate(page, `(async () => { const v = document.getElementById('video'); if (v.videoHeight < 360) return null;
      const said = await navigator.mediaCapabilities.decodingInfo({ type: 'media-source', video: { contentType: 'video/mp4; codecs="avc1.640028"', width: v.videoWidth, height: v.videoHeight, bitrate: 8e6, framerate: 25 } }); return said.powerEfficient ? 'Hardware' : 'Processor'; })()`);
    if (claim) await waitFor(page, `document.getElementById('statbadge').textContent.includes('Decoding')`, 'what decodes the picture');
    const decodes = (await badge()).Decoding;
    assert(decodes === (claim ?? undefined), `what decodes the picture: ${decodes}, the browser said ${claim}`);
    await shoot('statistics');

    // Recorded so, and the earlier one made so from the list.
    await recordFor(8000);
    const made = (await list()).find((r) => r.id !== plain.id);
    // Begun between two key pictures, two seconds apart here, a recording has
    // up to a quarter of these eight seconds before the first that can be drawn.
    assert(made.ext === 'mp4' && made.comp.state === 'done' && made.bytes > made.comp.total * 0.7 && made.bytes < made.comp.total, `recorded into an MP4: ${JSON.stringify(made.comp)}, ${made.ext}, ${made.bytes}`);
    const madeName = await savedAs(0);
    assert(/^Aurora Cinema – .+ – .+ \[H264 AAC \d+p\d+\]\.mp4$/.test(madeName), `the name with its details: ${madeName}`);
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`);
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Make MP4').click()`);
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings.every((r) => r.comp?.state === 'done' && r.ext === 'mp4'))`, 'the earlier one made an MP4', 30000);
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Play').click()`, { gesture: true });
    await waitFor(page, `${PLAYING} && Number.isFinite(document.getElementById('video').duration) && document.getElementById('video').currentTime > 2`, 'the MP4 played back', 30000);
    return { ok: true, detail: `${counted.whole.pictures} of ${counted.sent} pictures and ${counted.whole.sound} frames of sound laid into an MP4, the same when broken off; saved as "${plainName}" and "${madeName}"; the statistics said ${JSON.stringify(said)}` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    await evaluate(page, `chrome.storage.local.get('settings').then((d) => chrome.storage.local.set({ recordings: [], settings: { ...d.settings, recordingFormat: 'source', recNameCodecs: false, recNameSize: false, recNameFps: false, statsEnabled: false, statsDetails: false } }))`).catch(() => {});
  }
}

/**
 * The player open twice, one with a channel on and one idle, on an account
 * of one connection: what is due is recorded by the one with the channel,
 * which has the connection. Here it is made slow to answer, so that the
 * idle one would always be first if it did not wait.
 */
export async function recordtabs(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const list = () => evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings || [])`);
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await recordingFormat(page, 'source');
    await openSecondPlayer(page, target);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `(() => { const own = navigator.locks.request.bind(navigator.locks);
      navigator.locks.request = async (name, ...rest) => { if (name.startsWith('kepuli-rec:')) await new Promise((r) => setTimeout(r, 700)); return own(name, ...rest); }; return true; })()`);
    const before = connectionStats().refused.length;
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    await sleep(5000);
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).every((r) => r.state !== 'recording' && r.state !== 'planned'))`, 'the recording over', 20000);
    const [made] = await list();
    const refused = connectionStats().refused.slice(before);
    assert(made.state === 'done' && made.bytes > 100000 && !refused.length, `with a second player open: ${made.state}, ${made.bytes} bytes, ${made.reason}, refused ${JSON.stringify(refused)}`);
    return { ok: true, detail: `with an idle second player open, the one with the channel recorded it: ${made.bytes} bytes, no second connection asked for` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    await evaluate(page, `chrome.storage.local.remove('recordings')`).catch(() => {});
    await page.call('Page.reload').catch(() => {});
    await waitFor(page, CONNECTED, 'the connection after the reload').catch(() => {});
  }
}

/**
 * Recording: the channel on screen recorded on an account that allows one
 * connection — the recording shares the player's (js/streamhub.js), so no
 * second connection is opened — stopped, its file on the disk as many
 * bytes as the list says, played back from there; then a plan from the
 * guide carried out by itself, from start to end, with nothing playing.
 */
export async function record(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const list = () => evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings || [])`);
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await evaluate(page, `chrome.storage.local.remove('recordings')`);
    await openLiveList(page, 2);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels');
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    // Off until turned on in Settings, and turned on only through the reminder.
    await sleep(500);
    assert(await evaluate(page, `document.getElementById('btn-record').hidden`), 'the Record button shows with recording off');
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await evaluate(page, `document.getElementById('tab-playback').click()`);
    await sleep(300);
    await evaluate(page, `document.getElementById('f-record').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('rec-consent').open`, 'the recording reminder');
    assert(await evaluate(page, `!document.getElementById('f-record').checked`), 'ticked before the reminder was answered');
    await evaluate(page, `document.getElementById('rec-consent-cancel').click()`);
    assert(await evaluate(page, `!document.getElementById('rec-consent').open && !document.getElementById('f-record').checked`), 'Cancel left recording on');
    await evaluate(page, `document.getElementById('f-record').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('rec-consent').open`, 'the reminder again');
    await evaluate(page, `document.getElementById('rec-consent-ok').click()`);
    assert(await evaluate(page, `document.getElementById('f-record').checked && !document.getElementById('f-save').disabled`), 'the reminder accepted did not tick the box');
    await evaluate(page, `document.getElementById('f-save').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings saved');
    await waitFor(page, `chrome.storage.local.get('settings').then((d) => d.settings.recordingEnabled === true)`, 'recording on in the settings');
    // None yet: the dialog says so as the start page does, nothing more.
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open`, 'the empty recordings');
    const none = await evaluate(page, `({ said: document.querySelector('#recordings-empty .empty strong')?.textContent, note: document.getElementById('recordings-note').textContent })`);
    await evaluate(page, `document.getElementById('recordings').close()`);
    assert(none.said === 'No recordings yet' && !none.note, `the empty recordings: ${JSON.stringify(none)}`);
    const before = connectionStats();
    await waitFor(page, `!document.getElementById('btn-record').hidden`, 'the Record button');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'recording'))`, 'the recording under way');
    await sleep(12000);
    assert(await evaluate(page, PLAYING), 'the picture stopped while recording');
    const during = connectionStats();
    assert(during.refused.length === before.refused.length && during.open === 1, `while recording: ${during.open} open, refused ${during.refused.slice(before.refused.length).join(' | ')}`);
    assert(await evaluate(page, `document.getElementById('btn-record').getAttribute('aria-pressed') === 'true' && !document.getElementById('btn-more').classList.contains('recording')`), 'the Record button does not show the recording, or ☰ shows it twice');
    await evaluate(page, `document.getElementById('btn-record').click()`, { gesture: true });
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => (d.recordings || []).some((r) => r.state === 'done'))`, 'the recording saved', 20000);
    const [done] = await list();
    assert(done.bytes > 200000, `only ${done.bytes} bytes recorded`);
    const onDisk = await evaluate(page, `(async () => {
      const root = await navigator.storage.getDirectory();
      const dir = await (await root.getDirectoryHandle('recordings')).getDirectoryHandle(${JSON.stringify(done.id)});
      let size = 0, parts = 0, first = null;
      const names = [];
      for await (const [name] of dir.entries()) names.push(name);
      names.sort();
      for (const name of names) { const f = await (await dir.getFileHandle(name)).getFile(); size += f.size; parts++; if (!first) first = new Uint8Array(await f.slice(0, 1).arrayBuffer())[0]; }
      return { size, parts, first };
    })()`);
    assert(onDisk.size === done.bytes && onDisk.first === 0x47, `on the disk ${JSON.stringify(onDisk)}, listed ${done.bytes}`);
    // Played back from the disk.
    await evaluate(page, `document.getElementById('btn-recordings-menu').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('recordings').open && document.querySelectorAll('#recordings-list .choice-row').length === 1`, 'the recordings');
    const total = await evaluate(page, `document.getElementById('recordings-note').textContent`);
    assert(/^Recordings take [\d.]+ MB in all\.$/.test(total), `the recordings' total: "${total}"`);
    await evaluate(page, `[...document.querySelectorAll('#recordings-list button')].find((b) => b.textContent === 'Play').click()`, { gesture: true });
    await waitFor(page, `${PLAYING} && document.getElementById('video').currentTime > 2`, 'the recording played back', 30000);
    // A plan, with nothing playing: carried out at its time.
    await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
    await sleep(1500);
    const channel = await evaluate(page, `chrome.storage.local.get('recordings').then((d) => d.recordings[0].channel)`);
    await evaluate(page, `chrome.storage.local.get('recordings').then((d) => {
      const r = d.recordings[0];
      const now = Date.now();
      return chrome.storage.local.set({ recordings: [...d.recordings, { id: 'rplan', key: r.key, account: r.account, channel: ${JSON.stringify(channel)}, title: 'Planned', start: now + 2000, stop: now + 25000, programme: { start: now + 2000, stop: now + 25000 }, state: 'planned', bytes: 0, createdAt: now }] });
    })`);
    // Twenty-three seconds of it: with eight, CI's slower machine twice saw
    // the plan go by before it was looked at. A timeout says where it stood.
    const planState = `chrome.storage.local.get('recordings').then((d) => JSON.stringify(d.recordings.find((r) => r.id === 'rplan')))`;
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings.find((r) => r.id === 'rplan')?.state === 'recording')`, 'the plan started', 25000)
      .catch(async (err) => { throw new Error(`${err.message}: ${await evaluate(page, planState)}`); });
    // Under way with nothing playing, so no Record button: the dot on ☰,
    // and its name says so.
    await waitFor(page, `document.getElementById('btn-more').classList.contains('recording')`, 'the dot on ☰', 5000);
    const named = await evaluate(page, `document.getElementById('btn-more').getAttribute('aria-label')`);
    assert(/Recording now/.test(named), `☰ while a plan records: "${named}"`);
    await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings.find((r) => r.id === 'rplan')?.state === 'done')`, 'the plan ended', 45000)
      .catch(async (err) => { throw new Error(`${err.message}: ${await evaluate(page, planState)}`); });
    const planned = (await list()).find((r) => r.id === 'rplan');
    assert(planned.bytes > 50000, `the plan recorded ${planned.bytes} bytes`);
    return { ok: true, detail: `${Math.round(done.bytes / 1024)} kB in ${onDisk.parts} part(s) through the player's own connection (1 open, none refused), played back from the disk; a plan recorded ${Math.round(planned.bytes / 1024)} kB by itself` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    await evaluate(page, `(async () => {
      const d = await chrome.storage.local.get('recordings');
      const root = await navigator.storage.getDirectory();
      await root.removeEntry('recordings', { recursive: true }).catch(() => {});
      await chrome.storage.local.remove('recordings');
      const got = await chrome.storage.local.get('settings');
      await chrome.storage.local.set({ settings: { ...got.settings, recordingEnabled: false } });
    })()`).catch(() => {});
  }
}
