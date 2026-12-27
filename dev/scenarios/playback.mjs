// Scenarios of dev/playcheck.mjs: films and episodes played: the engines, seeking, errors, subtitles and sound.
// Run by name, `node dev/playcheck.mjs <name>`; what each one is for is said
// over it, and in the list at the top of dev/playcheck.mjs.

import { connectionStats, MULTI_EPISODES, MOCK_PORT, sleep, evaluate, waitFor, DEVTOOLS_PORT, CONNECTED, M3U_ACCOUNT, NOW_TITLE, OVERLAY_TITLE, PLAYING, THROTTLE, WAIT_VIEW, bare, click, clickFirstChannel, clickFirstEpisode, errorsSeen, failureAfterClick, messagesSeen, mouseClick, openLiveList, playEpisode, playEpisodeRow, playFirstChannel, pressKey, videoState, watchErrors, watchMessages } from './shared.mjs';

const CUES_DELAY_MS = 1500;

/** The viewer's own choice from the player's subtitle selector, by its name
 *  in the menu; the name chosen, or null when the menu does not offer it. */
const pickSubtitle = (page, name) => evaluate(page, `(() => { const select = document.getElementById('subs');
  const option = [...select.options].find((o) => o.textContent.startsWith(${JSON.stringify(name)}));
  if (!option) return null;
  select.value = option.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return option.textContent; })()`, { gesture: true });

/** What the player shows: the choice in the menu, the track under the
 *  picture, and the boxes the layer is drawing. */
const subtitleState = (page) => evaluate(page, `(() => { const v = document.getElementById('video');
  return { picked: document.getElementById('subs').value,
    showing: [...v.textTracks].filter((t) => t.mode === 'showing').map((t) => t.label),
    boxes: document.querySelectorAll('#subdisplay .cue').length }; })()`);

/* ---------------------------------------------------------------- set-up */

export async function buffering(page) {
  const problems = [];
  // Slower than the header takes to read within ten seconds: the share
  // grows over the 256 kB the unpacker reads first, and the wait outlasts
  // the moment the time waited and Cancel come in.
  process.env.KEPULI_MOCK_THROTTLE = String(22 * 1024);
  await playEpisodeRow(page, 0);
  const seen = [];
  const t0 = Date.now();
  for (;;) {
    const view = await evaluate(page, WAIT_VIEW);
    if (await evaluate(page, PLAYING)) break;
    if (Date.now() - t0 > 40000) throw new Error(`no picture in 40 s; the overlay said "${view.title}"`);
    seen.push(view);
    await sleep(250);
  }
  if (process.env.KEPULI_TRACE) console.log(seen.map((v) => `${v.title} | ${v.figures} | ${v.elapsed}`).filter((x, i, all) => x !== all[i - 1]).join('\n'));
  const shares = seen.filter((v) => /^Buffering \d/.test(v.title)).map((v) => parseFloat(v.title.replace(/^Buffering /, '')));
  if (shares.length < 3) problems.push(`the start showed a share ${shares.length} times`);
  // The header read before it, on the same slow connection, is told too.
  const examined = seen.filter((v) => /^Examining the file \d/.test(v.title)).length;
  if (examined < 3) problems.push(`the header read showed a share ${examined} times`);
  // A step without figures of its own shows none of the step before.
  if (seen.some((v) => v.title === 'Connecting…' && v.figures)) problems.push('Connecting showed the figures of the step before');
  if (shares.some((v, i) => i && v < shares[i - 1])) problems.push(`the share went back: ${shares.join(', ')}`);
  if (!seen.some((v) => v.bar > 0)) problems.push('no bar');
  // The speed stands with the bytes, or — the film's bit rate known —
  // under them against what the film needs.
  if (!seen.some((v) => / \/ /.test(v.figures) && (/, .*\/s$/.test(v.figures) || / Mbit\/s \| needs .* Mbit\/s$/.test(v.slow)))) {
    problems.push(`no bytes against a total with a speed: ${[...new Set(seen.map((v) => `${v.figures} ${v.slow}`))].slice(-3).join(' | ')}`);
  }
  if (!seen.some((v) => /^1\d s$/.test(v.elapsed))) problems.push('no time waited after ten seconds');
  if (!seen.some((v) => v.actions.includes('Cancel'))) problems.push('no Cancel after ten seconds');
  if (seen.some((v) => v.stall)) problems.push('the start was shown as a stall');
  const after = await evaluate(page, WAIT_VIEW);
  if (after.overlay || after.load) problems.push('the account stayed after the picture started');
  // A seek far outside the buffer on a connection slower than the film
  // (its bit rate is some 21 kB/s): the stall shows over the picture,
  // says the connection is too slow, and goes once the picture moves.
  process.env.KEPULI_MOCK_THROTTLE = String(10 * 1024);
  await evaluate(page, `document.getElementById('video').currentTime = 80`);
  const stalls = [];
  const t1 = Date.now();
  for (;;) {
    const view = await evaluate(page, WAIT_VIEW);
    if (view.t > 81 && !view.overlay) break;
    if (Date.now() - t1 > 45000) throw new Error(`the seek did not play on in 45 s; the overlay said "${view.title}" (${view.figures})`);
    stalls.push(view);
    await sleep(250);
  }
  process.env.KEPULI_MOCK_THROTTLE = '';
  const stalled = stalls.filter((v) => v.overlay && v.stall);
  if (!stalled.length) problems.push('the seek showed no stall');
  if (stalled.some((v) => v.title !== 'Buffering…')) problems.push(`the stall's title: ${[...new Set(stalled.map((v) => v.title))].join(', ')}`);
  if (stalled.some((v) => v.actions.length)) problems.push('the stall offered buttons');
  if (stalled.some((v) => v.text)) problems.push(`the stall had a line of text: ${stalled.find((v) => v.text).text}`);
  if (!stalled.some((v) => /^0[.,]\d+ Mbit\/s \| needs 0[.,]\d+ Mbit\/s$/.test(v.slow) && v.amber && v.bar < 100)) {
    problems.push(`no slow connection shown: ${[...new Set(stalled.map((v) => `${v.slow} (bar ${v.bar}${v.amber ? ' amber' : ''})`))].join(' | ')}`);
  }
  const last = seen.at(-1) || {};
  return {
    ok: !problems.length,
    detail: problems.length ? problems.join('; ') : `start ${shares[0]}…${shares.at(-1)} % over ${seen.length} looks ("${last.figures}"), ${(stalled.length / 4).toFixed(1)} s stalled ("${stalled.at(-1)?.slow}")`,
  };
}

export async function filmbuffering(page) {
  const firefox = process.env.KEPULI_BROWSER === 'firefox';
  process.env.KEPULI_MOCK_THROTTLE = String(30 * 1024);
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await click(page, '#groups', 'Nordic');
    await click(page, '#list', 'Northern Lights', { gesture: true });
    const seen = [];
    const t0 = Date.now();
    for (;;) {
      if (await evaluate(page, PLAYING)) break;
      if (Date.now() - t0 > 40000) throw new Error('no picture in 40 s');
      seen.push(await evaluate(page, WAIT_VIEW));
      await sleep(250);
    }
    if (process.env.KEPULI_TRACE) console.log(seen.map((v) => `${v.title} | ${v.figures}`).filter((x, i, all) => x !== all[i - 1]).join('\n'));
    const shareOf = (label) => seen.filter((v) => v.title.startsWith(`${label} `) && /\d/.test(v.title))
      .map((v) => parseFloat(v.title.slice(label.length + 1)));
    const index = shareOf('Reading the file’s index');
    const shares = shareOf('Buffering');
    const problems = [];
    if (firefox) {
      // Two steps, each of a size known to the byte: the index, then the
      // samples to the first picture. Neither share may go back.
      if (index.length < 2) problems.push(`the index read showed a share ${index.length} times`);
      if (shares.length < 2) problems.push(`the start showed a share ${shares.length} times`);
      for (const [name, list] of [['index', index], ['start', shares]]) {
        if (list.some((v, i) => i && v < list[i - 1])) problems.push(`the ${name}'s share went back: ${list.join(', ')}`);
      }
      const steps = seen.map((v) => (/^Reading.*\d/.test(v.title) ? 'index' : /^Buffering \d/.test(v.title) ? 'start' : null)).filter(Boolean);
      if (steps.lastIndexOf('index') > steps.indexOf('start')) problems.push('the index was read after the start');
    } else if (shares.length || index.length || seen.some((v) => v.bar != null && !/^Examining the file/.test(v.title))) {
      // The examination of the file is not the browser's own player, and
      // its share is one the player knows (the header's bytes of 256 kB):
      // a cold Chrome on the CI runner refused the first film of its
      // life, the player read the header and the browser then played it.
      problems.push('the browser\'s own player showed a share it cannot know');
    }
    const after = await evaluate(page, WAIT_VIEW);
    if (after.overlay || after.load) problems.push('the account stayed after the picture started');
    const examined = seen.some((v) => /^Examining the file/.test(v.title)) ? 'the file examined first, ' : '';
    return { ok: !problems.length, detail: problems.length ? problems.join('; ') : `${seen.length} looks, ${examined}${index.length ? `index ${index[0]}…${index.at(-1)} %, ` : ''}${shares.length ? `start ${shares[0]}…${shares.at(-1)} %` : 'no share'}, last "${seen.at(-1)?.title} ${seen.at(-1)?.figures}"` };
  } finally {
    process.env.KEPULI_MOCK_THROTTLE = '';
  }
}

export async function emptyfile(page) {
  process.env.KEPULI_MOCK_EMPTY = '1';
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
    await click(page, '#groups', 'Nordic Noir');
    await click(page, '#list', 'Silent Fjord');
    await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 0`, 'the series page');
    const t0 = Date.now();
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    let text = '';
    for (let i = 0; i < 160; i++) {
      text = await evaluate(page, `document.getElementById('overlay').hidden ? '' : document.getElementById('overlay-text').textContent`);
      if (/server sent nothing/i.test(text)) break;
      await sleep(250);
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    // Our own empty read may still be counted at the provider: the account
    // must not be asked, nor another viewer blamed.
    await sleep(3000);
    const after = await evaluate(page, `document.getElementById('overlay-text').textContent`);
    const buttons = await evaluate(page, `[...document.querySelectorAll('#overlay button')].map((b) => b.textContent.trim()).filter(Boolean).join(' / ')`);
    const ok = /server sent nothing/i.test(after) && !/connection|in use/i.test(after) && Number(secs) < 10;
    return { ok, detail: `after ${secs} s: "${after}" [${buttons}]` };
  } finally {
    process.env.KEPULI_MOCK_EMPTY = '';
  }
}

export async function tsasmp4(page) {
  process.env.KEPULI_MOCK_TS_AS_MP4 = '1';
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await click(page, '#groups', 'Nordic');
    await click(page, '#list', 'Northern Lights', { gesture: true });
    const titles = new Set();
    const t0 = Date.now();
    let playing = false;
    while (Date.now() - t0 < 30000) {
      if ((playing = await evaluate(page, PLAYING))) break;
      titles.add(await evaluate(page, OVERLAY_TITLE));
      await sleep(250);
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    // The film is not what its name says: the header is read and the
    // engine for MPEG-TS started, with no wait for a connection between.
    const waited = [...titles].some((x) => /waiting for the connection|failed/i.test(x));
    return { ok: playing && !waited, detail: `${playing ? 'playing' : 'no picture'} after ${secs} s; titles ${[...titles].filter(Boolean).join(' / ') || 'none'}` };
  } finally {
    process.env.KEPULI_MOCK_TS_AS_MP4 = '';
  }
}

export async function refusedfile(page) {
  process.env.KEPULI_MOCK_REFUSED_FILE = '1';
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
    await click(page, '#groups', 'Nordic Noir');
    await click(page, '#list', 'Silent Fjord');
    await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 0`, 'the series page');
    const t0 = Date.now();
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    let text = '';
    for (let i = 0; i < 160; i++) {
      text = await evaluate(page, `document.getElementById('overlay').hidden ? '' : document.getElementById('overlay-text').textContent`);
      if (/answered with error 400/i.test(text)) break;
      await sleep(250);
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    // Our own empty read may still be counted at the provider: the account
    // must not be asked, nor another viewer blamed.
    await sleep(3000);
    const after = await evaluate(page, `document.getElementById('overlay-text').textContent`);
    const buttons = await evaluate(page, `[...document.querySelectorAll('#overlay button')].map((b) => b.textContent.trim()).filter(Boolean).join(' / ')`);
    const ok = /answered with error 400/i.test(after) && !/connection|in use/i.test(after) && Number(secs) < 10;
    return { ok, detail: `after ${secs} s: "${after}" [${buttons}]` };
  } finally {
    process.env.KEPULI_MOCK_REFUSED_FILE = '';
  }
}

export async function badgateway(page) {
  process.env.KEPULI_MOCK_BAD_GATEWAY = '1';
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
    await click(page, '#groups', 'Nordic Noir');
    await click(page, '#list', 'Silent Fjord');
    await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 0`, 'the series page');
    const t0 = Date.now();
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    let text = '';
    for (let i = 0; i < 160; i++) {
      text = await evaluate(page, `document.getElementById('overlay').hidden ? '' : document.getElementById('overlay-text').textContent`);
      if (/answered with error 502/i.test(text)) break;
      await sleep(250);
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    // Our own empty read may still be counted at the provider: the account
    // must not be asked, nor another viewer blamed.
    await sleep(3000);
    const after = await evaluate(page, `document.getElementById('overlay-text').textContent`);
    const buttons = await evaluate(page, `[...document.querySelectorAll('#overlay button')].map((b) => b.textContent.trim()).filter(Boolean).join(' / ')`);
    const ok = /answered with error 502/i.test(after) && !/connection|in use/i.test(after) && Number(secs) < 10;
    return { ok, detail: `after ${secs} s: "${after}" [${buttons}]` };
  } finally {
    process.env.KEPULI_MOCK_BAD_GATEWAY = '';
  }
}

/**
 * A server that takes the request and never answers: an episode and a
 * channel are given up within seconds, not the half minute of the start
 * timeout.
 */
export async function noanswer(page) {
  process.env.KEPULI_MOCK_NO_ANSWER = '1';
  try {
    const episode = await failureAfterClick(page, clickFirstEpisode(page), 40000);
    const channel = await failureAfterClick(page, clickFirstChannel(page), 40000);
    const ok = /failed/i.test(episode.title) && /failed/i.test(channel.title) && episode.secs < 13 && channel.secs < 13;
    return { ok, detail: `episode after ${episode.secs.toFixed(1)} s: "${episode.title}: ${episode.text}"; channel after ${channel.secs.toFixed(1)} s: "${channel.title}: ${channel.text}"` };
  } finally {
    process.env.KEPULI_MOCK_NO_ANSWER = '';
  }
}

export async function longfilm(page) {
  if (!process.env.KEPULI_MOCK_LONG) return { ok: true, detail: 'skipped: KEPULI_MOCK_LONG names no folder of long files' };
  const secs = Number(process.env.KEPULI_LONG_SECS || 240);
  await playEpisode(page);
  const first = await evaluate(page, `document.getElementById('video').duration`);
  const samples = [];
  const t0 = Date.now();
  let bad = null;
  while (Date.now() - t0 < secs * 1000) {
    await sleep(5000);
    const s = await evaluate(page, `(() => { const v = document.getElementById('video'); const b = v.buffered;
      return { at: Math.round((Date.now() - ${t0}) / 1000), t: +v.currentTime.toFixed(1), d: +(+v.duration).toFixed(1), end: b.length ? +b.end(b.length - 1).toFixed(1) : 0,
        ended: v.ended, paused: v.paused, overlay: document.getElementById('overlay').hidden ? '' : document.getElementById('overlay').innerText.replace(/\s+/g, ' ').slice(0, 100) }; })()`);
    samples.push(s);
    if (s.d < first - 1 || s.ended || s.overlay) { bad = s; break; }
  }
  const last = samples[samples.length - 1];
  // Then to the last quarter minute, and on to the end: the seek reads from
  // the keyframe before it, and the film ends where it ends.
  let end = null;
  if (!bad) {
    await evaluate(page, `document.getElementById('video').currentTime = ${Math.max(0, first - 15)}`);
    for (let i = 0; i < 90 && !end; i++) {
      await sleep(1000);
      const s = await evaluate(page, `(() => { const v = document.getElementById('video'); return { t: +v.currentTime.toFixed(1), d: +(+v.duration).toFixed(1), ended: v.ended }; })()`);
      if (s.ended) end = s;
    }
  }
  const engine = await evaluate(page, `document.getElementById('video').src.split(':')[0]`);
  const ok = !bad && last.t > Math.min(secs * 0.8, first - 5) && end && Math.abs(end.t - first) < 2 && Math.abs(end.d - first) < 2;
  return { ok, detail: `engine "${engine}"; end ${JSON.stringify(end)}; duration ${first} s; ${samples.map((s) => `${s.at}s:t=${s.t}/d=${s.d}/buf=${s.end}${s.paused ? ' paused' : ''}${s.overlay ? ' "' + s.overlay + '"' : ''}`).join(' ')}` };
}

export async function seek(page) {
  const T1 = 90, T2 = 100;
  // Bounded range reads — the seek table — are slowed down so that the
  // second seek lands while the first one's fetch is in flight.
  await evaluate(page, `(() => { const orig = window.fetch.bind(window);
    window.fetch = async (url, init) => { const range = init && init.headers && init.headers.Range;
      const res = await orig(url, init);
      if (range && /^bytes=\\d+-\\d+$/.test(range)) await new Promise((r) => setTimeout(r, ${CUES_DELAY_MS}));
      return res; }; return true; })()`);
  await playEpisode(page);
  await evaluate(page, `document.getElementById('video').currentTime = ${T1}`);
  await sleep(400);
  await evaluate(page, `document.getElementById('video').currentTime = ${T2}`);
  let last = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 20000) {
    last = await videoState(page);
    if (last.t > T2 + 1.5 && !last.paused) return { ok: true, detail: `playing at ${last.t} s, buffered ${last.buffered}` };
    await sleep(1000);
  }
  return { ok: false, detail: `stuck at ${last.t} s, buffered ${last.buffered}` };
}

export async function death(page, { server }) {
  // The player's own warnings, for the report: they say which path was taken.
  await evaluate(page, `(() => { window.__log = []; for (const k of ['warn', 'error']) { const o = console[k].bind(console);
    console[k] = (...a) => { window.__log.push(a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 120)); o(...a); }; } return true; })()`);
  await playEpisode(page);
  // The server goes away under the open download: its sockets are cut and
  // it stops listening, so the resumes find nothing. (DevTools' offline
  // emulation would not do: it leaves a download in flight alone.)
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  let last = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    last = await videoState(page);
    if (last.overlay && /Playback stopped/.test(last.overlay)) {
      const retry = last.actions.some((a) => /try again|retry|yritä/i.test(a));
      return { ok: retry, detail: `after ${((Date.now() - t0) / 1000).toFixed(1)} s: "${last.overlay}" actions ${last.actions.join(' / ')}` };
    }
    await sleep(1000);
  }
  const log = await evaluate(page, 'window.__log.slice(-6)');
  return { ok: false, detail: `no message in 40 s; picture at ${last.t} s, overlay ${last.overlay}; log: ${JSON.stringify(log)}` };
}

/**
 * A film with a resume position is abandoned before its metadata arrived,
 * for an episode. The episode must start from the beginning, not from the
 * film's position.
 */
export async function resume(page) {
  const list = await (await fetch(`http://127.0.0.1:${MOCK_PORT}/player_api.php?username=demo&password=demo&action=get_vod_streams`)).json();
  const film = list.find((m) => /Northern Lights/.test(m.name));
  if (!film) throw new Error('the demo has no film called Northern Lights');
  await evaluate(page, `chrome.storage.local.get('settings').then((got) => chrome.storage.local.set({
    settings: { ...got.settings, resumeEnabled: true },
    resume: { ['1:' + ${JSON.stringify(String(film.stream_id))}]: { position: 60, duration: 120, at: Date.now() } } }))`);
  await page.call('Page.reload');
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection after the reload');
  // Sent slowly, the film's metadata takes a second or two to arrive: time
  // enough to switch to the episode before it.
  process.env.KEPULI_MOCK_THROTTLE = String(THROTTLE);
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await click(page, '#groups', 'Nordic');
  await click(page, '#list', 'Northern Lights', { gesture: true });
  await sleep(400);
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await click(page, '#groups', 'Nordic Noir');
  await click(page, '#list', 'Silent Fjord');
  await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 0`, 'the series page');
  await evaluate(page, `document.querySelector('#list .row').click()`, { gesture: true });
  await waitFor(page, PLAYING, 'the episode');
  await sleep(2000);
  const st = await videoState(page);
  process.env.KEPULI_MOCK_THROTTLE = '';
  return { ok: st.t < 30, detail: `the episode is at ${st.t} s (the film's resume position was 60 s)` };
}

/**
 * The account allows one connection, and the mock now holds the player to
 * it: a stream asked for while another is open is refused, and every
 * overlap is recorded. Three rounds.
 *
 * Strict: the episode is started five times in quick succession, then the
 * next one, then a seek. No stream may have been asked for over another.
 *
 * Lagging: the server goes on counting a closed stream for a few seconds,
 * as the provider's does. Started over, the episode is first refused; the
 * player must wait for the release and start by itself, never showing the
 * failure.
 *
 * Lagging, a film: the browser's own player holds its stream as the other
 * engines do — another tab asking is answered — and started over under the
 * lag, the film plays again without a failure or a second stream.
 *
 * Another tab: a stand-in tab holds the stream and answers the player's
 * channel. The failure must name the tab and offer Play here, which ends
 * the other tab's stream and plays.
 */
export async function connections(page, { requests }) {
  const OVERLAY_TITLE = `(document.getElementById('overlay').hidden ? '' : document.getElementById('overlay-title').textContent)`;
  const notes = [];
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    // Strict.
    await playEpisode(page);
    const stream = requests.find((u) => /^\/series\/.*\.mkv/.test(u));
    if (!stream) throw new Error('no episode stream was requested');
    for (let i = 0; i < 5; i++) {
      await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
      await sleep(i % 2 ? 1500 : 300);
    }
    await waitFor(page, PLAYING, 'the episode after the restarts', 40000);
    await evaluate(page, `document.querySelectorAll('#list .row')[1].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the second episode', 40000);
    await sleep(2000);
    await evaluate(page, `document.getElementById('video').currentTime = 60`);
    await waitFor(page, `document.getElementById('video').currentTime > 61`, 'playback after the seek', 40000);
    // A film goes through the browser's own player, which asks for its
    // ranges by itself: started over too, it must keep to one as well.
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await click(page, '#groups', 'Nordic');
    for (let i = 0; i < 3; i++) {
      await click(page, '#list', 'Northern Lights', { gesture: true });
      await sleep(i === 1 ? 1500 : 400);
    }
    await waitFor(page, PLAYING, 'the film after the restarts', 40000);
    await evaluate(page, `document.getElementById('video').currentTime = 60`);
    await waitFor(page, `document.getElementById('video').currentTime > 61`, 'the film after the seek', 40000);
    const strict = connectionStats();
    if (strict.overlaps.length || strict.refused.length) {
      return { ok: false, detail: `strict: ${strict.overlaps.length} overlap(s) ${strict.overlaps.slice(0, 3).join(' | ')}; refused ${strict.refused.slice(0, 3).join(' | ')}` };
    }
    notes.push(`strict: no overlap in ${requests.filter((u) => /^\/(series|movie)\//.test(u)).length} stream requests, peak ${strict.peak}`);

    // Lagging.
    process.env.KEPULI_MOCK_RELEASE_MS = '5000';
    await evaluate(page, `(() => { window.__titles = [];
      new MutationObserver(() => window.__titles.push(${OVERLAY_TITLE})).observe(document.getElementById('overlay'), { attributes: true, childList: true, subtree: true });
      return true; })()`);
    const refusedBefore = connectionStats().refused.length;
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    try { await waitFor(page, PLAYING, 'the episode after the server let go', 40000); }
    catch (err) { throw new Error(`${err.message}: titles ${JSON.stringify(await evaluate(page, 'window.__titles'))}, text "${await evaluate(page, "document.getElementById('overlay-text').textContent")}", refused ${JSON.stringify(connectionStats().refused.slice(refusedBefore))}`); }
    const titles = [...new Set(await evaluate(page, 'window.__titles'))].filter(Boolean);
    const refusedLag = connectionStats().refused.length - refusedBefore;
    if (!titles.includes('Waiting for the connection') || titles.includes('Playback failed') || !refusedLag) {
      return { ok: false, detail: `lagging: ${refusedLag} refused, overlay titles ${JSON.stringify(titles)}` };
    }
    notes.push(`lagging: ${refusedLag} refused, waited (${titles.join(' → ')}) and played`);

    // Lagging, a film. A fresh page has let nothing go, and the episode's
    // count runs out before the film is asked for: only the film's own
    // release can be what the server is counting when it is started over.
    // Playing, the film must be what the tab holds — another tab asking is
    // answered — and started over, it must play again without a failure
    // shown or a second stream. Chrome's own loader asks again by itself
    // for a range that is refused, so there the wait need not be seen.
    await page.call('Page.reload');
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection after the reload');
    await sleep(5500);
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await click(page, '#groups', 'Nordic');
    await click(page, '#list', 'Northern Lights', { gesture: true });
    await waitFor(page, PLAYING, 'the film', 40000);
    await sleep(1000);
    // A channel of the page's own reaches the player's, as another tab's would.
    const answered = await evaluate(page, `new Promise((resolve) => { const tab = new BroadcastChannel('kepuli-playback'); const id = 'film-' + Date.now();
      tab.onmessage = ({ data }) => { if (data.type === 'holding' && data.id === id) { tab.close(); resolve(true); } };
      setTimeout(() => { tab.close(); resolve(false); }, 1000);
      tab.postMessage({ type: 'ask', id, account: ${JSON.stringify(`http://127.0.0.1:${MOCK_PORT}/demo`)} }); })`);
    if (!answered) return { ok: false, detail: 'lagging film: the tab playing a film does not answer that it holds the connection' };
    // A tab on another account holds none of this one's connections.
    const otherAccount = await evaluate(page, `new Promise((resolve) => { const tab = new BroadcastChannel('kepuli-playback'); const id = 'other-' + Date.now();
      tab.onmessage = ({ data }) => { if (data.type === 'holding' && data.id === id) { tab.close(); resolve(true); } };
      setTimeout(() => { tab.close(); resolve(false); }, 1000);
      tab.postMessage({ type: 'ask', id, account: 'http://elsewhere.example:80/demo' }); })`);
    if (otherAccount) return { ok: false, detail: 'lagging film: the tab answered a tab of another account that it holds the connection' };
    await evaluate(page, `(() => { window.__titles = [];
      new MutationObserver(() => window.__titles.push(${OVERLAY_TITLE})).observe(document.getElementById('overlay'), { attributes: true, childList: true, subtree: true });
      return true; })()`);
    const refusedFilm = connectionStats().refused.length;
    const overlapsFilm = connectionStats().overlaps.length;
    await click(page, '#list', 'Northern Lights', { gesture: true });
    await sleep(500);
    await waitFor(page, PLAYING, 'the film after the server let go', 40000);
    const filmTitles = [...new Set(await evaluate(page, 'window.__titles'))].filter(Boolean);
    const filmRefused = connectionStats().refused.length - refusedFilm;
    const filmOverlaps = connectionStats().overlaps.length - overlapsFilm;
    if (filmTitles.includes('Playback failed') || filmOverlaps) {
      return { ok: false, detail: `lagging film: ${filmRefused} refused, ${filmOverlaps} overlap(s) ${connectionStats().overlaps.slice(-2).join(' | ')}, overlay titles ${JSON.stringify(filmTitles)}` };
    }
    notes.push(`lagging film: holding answered; ${filmRefused} refused, played again (${filmTitles.join(' → ')})`);

    // Another tab: the page itself stands in for it, the stream held by a
    // fetch of its own and the channel answered as the player's would.
    process.env.KEPULI_MOCK_RELEASE_MS = '';
    await page.call('Page.reload');
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection after the reload');
    await sleep(500);
    await evaluate(page, `(() => { const ctrl = new AbortController(); window.__other = { yielded: false };
      fetch(${JSON.stringify(`http://127.0.0.1:${MOCK_PORT}`)} + ${JSON.stringify(stream)}, { signal: ctrl.signal })
        .then((r) => r.body.getReader()).then(async (reader) => { for (;;) { const { done } = await reader.read(); if (done) break; } }).catch(() => {});
      const tab = new BroadcastChannel('kepuli-playback');
      tab.onmessage = ({ data }) => {
        if (window.__other.yielded) return;
        if (data.type === 'ask') tab.postMessage({ type: 'holding', id: data.id });
        if (data.type === 'yield') { ctrl.abort(); window.__other.yielded = true; tab.postMessage({ type: 'yielded', id: data.id }); }
      };
      return true; })()`);
    await sleep(1000);
    await playEpisodeRow(page, 0);
    await waitFor(page, `[...document.querySelectorAll('#overlay button')].some((b) => b.textContent === 'Play here')`, 'Play here', 40000);
    // The whole text: the stream's own sentence comes first, and is longer
    // than videoState's short excerpt since it says what to do next.
    const named = await evaluate(page, `document.getElementById('overlay-text').textContent`);
    if (!/another tab/.test(named)) return { ok: false, detail: `another tab: the failure says "${named}"` };
    // The account's reason stands in for the stream's advice: changing the
    // playback mode cannot free a connection, and saying both contradicts.
    if (/TS or HLS|external player|Try again/.test(named)) return { ok: false, detail: `another tab: the failure still gives the format advice next to the account's reason: "${named}"` };
    await evaluate(page, `[...document.querySelectorAll('#overlay button')].find((b) => b.textContent === 'Play here').click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the episode taken over from the other tab', 40000);
    notes.push(`another tab: "${named}", taken over`);
    return { ok: true, detail: notes.join('; ') };
  } finally {
    process.env.KEPULI_MOCK_LIMIT = '';
    process.env.KEPULI_MOCK_RELEASE_MS = '';
  }
}

/**
 * The download breaks once, early in a cluster, and the server is there for
 * the resume. The frames that were waiting from the cluster before — audio
 * for a full segment, video for a keyframe — must be read again, or the
 * buffer keeps a hole that playback cannot cross.
 */
export async function reconnect(page) {
  const { readFileSync } = await import('node:fs');
  const file = readFileSync(new URL('../mock/media/episode.mkv', import.meta.url));
  const id = Buffer.from([0x1f, 0x43, 0xb6, 0x75]);
  let at = -1, cluster = -1;
  while ((at = file.indexOf(id, at + 1)) !== -1) { if (at > 300000) { cluster = at; break; } }
  if (cluster < 0) throw new Error('no cluster after 300 kB in the demo episode');
  process.env.KEPULI_MOCK_CUT_AT = String(cluster + 6000);
  await playEpisode(page);
  // The break comes a few seconds in and the rest of the file follows the
  // resume; once it is all in, the buffer tells whether a hole was left.
  const ranges = () => evaluate(page, `(() => { const b = document.getElementById('video').buffered; return [...Array(b.length)].map((_, i) => [b.start(i), b.end(i)]); })()`);
  let got = [];
  for (let i = 0; i < 40; i++) {
    got = await ranges();
    if (got.length && got[got.length - 1][1] >= 110) break;
    await sleep(1000);
  }
  const holes = got.slice(1).map((r, i) => `${got[i][1].toFixed(1)}-${r[0].toFixed(1)}`);
  // Playback across the place of the break: a hole would stop it there.
  const target = got.length > 1 ? got[0][1] - 2 : 28;
  await evaluate(page, `document.getElementById('video').currentTime = ${target.toFixed(1)}`);
  let t = 0;
  for (let i = 0; i < 12; i++) { await sleep(1000); t = (await videoState(page)).t; if (t > target + 8) break; }
  const ok = got.length === 1 && t > target + 8;
  return { ok, detail: `${got.length} buffered range(s)${holes.length ? ', hole at ' + holes.join(', ') : ''}; from ${target.toFixed(1)} s playback reached ${t} s in 12 s` };
}

/**
 * The screen kept on while a picture plays (js/wakelock.js): a phone went
 * dark mid-programme. The lock is asked for when a channel starts, let go
 * when it is paused and asked for again when it plays on.
 */
export async function wakelock(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: the lock is watched through Chrome\'s DevTools protocol' };
  await openLiveList(page, 3);
  await evaluate(page, `(() => { window.__locks = []; const real = navigator.wakeLock.request.bind(navigator.wakeLock);
    navigator.wakeLock.request = (type) => real(type).then((lock) => { const entry = { type, released: false }; window.__locks.push(entry);
      lock.addEventListener('release', () => { entry.released = true; }); return lock; });
    return true; })()`);
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await waitFor(page, PLAYING, 'the channel', 40000);
  await sleep(500);
  const held = () => evaluate(page, `window.__locks.filter((l) => !l.released).length`);
  const playing = await held();
  await evaluate(page, `document.getElementById('video').pause()`, { gesture: true });
  await sleep(500);
  const paused = await held();
  await evaluate(page, `document.getElementById('video').play()`, { gesture: true });
  await sleep(800);
  const again = await held();
  assert(playing === 1 && paused === 0 && again === 1, `locks held: playing ${playing}, paused ${paused}, playing again ${again}`);
  return { ok: true, detail: 'held while the channel played, let go on pause, held again on play' };
}

/**
 * The iPhone's own full screen player (the full screen button there) takes
 * the bare video and leaves the page's subtitle layer behind; the page
 * hid the browser's own drawing, and the subtitles were gone in full
 * screen. It says so on the video alone (webkitbeginfullscreen and
 * webkitendfullscreen), and the browser draws them for its duration.
 */
export async function iossubs(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await waitFor(page, `document.body.dataset.subrender`, 'the subtitle display');
  const mode = () => evaluate(page, `document.body.dataset.subrender`);
  const before = await mode();
  await evaluate(page, `document.getElementById('video').dispatchEvent(new Event('webkitbeginfullscreen'))`);
  const inside = await mode();
  await evaluate(page, `document.getElementById('video').dispatchEvent(new Event('webkitendfullscreen'))`);
  const after = await mode();
  assert(before === 'overlay' && inside === 'native' && after === 'overlay', `subtitles drawn by: before ${before}, in the iPhone's full screen ${inside}, after ${after}`);
  return { ok: true, detail: 'the page draws them, the browser in the iPhone\'s full screen player, the page again after it' };
}

/**
 * The subtitles' default look, the same in every browser: 100 %, which is
 * 4.25 % of the picture's height and the lowest line 6 % of the
 * picture's height above its bottom edge, the owner's measured choice. The
 * page draws them in Chrome and Firefox alike, so both are measured here
 * against the picture rather than the window.
 */
export async function subsize(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => { const s = { ...settings }; delete s.subtitleScale; delete s.subtitleLift; delete s.subtitleSize; return chrome.storage.local.set({ settings: s }); })`);
  await page.call('Page.reload');
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the player again');
  await playEpisode(page);
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length > 0`, 'a cue in the layer', 30000);
  // Playing, with the pointer away: the controls hide after three seconds
  // and the subtitles come down to their own height.
  await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
  await waitFor(page, `!document.getElementById('videowrap').classList.contains('controls') && document.querySelectorAll('#subdisplay .cue').length > 0`, 'the controls hidden', 15000);
  await sleep(400);
  const m = await evaluate(page, `(() => { const wrap = document.getElementById('videowrap'); const pic = parseFloat(getComputedStyle(wrap).getPropertyValue('--pic-h')); const bar = parseFloat(getComputedStyle(wrap).getPropertyValue('--pic-bar')) || 0;
    const layer = document.getElementById('subdisplay'); const cue = layer.querySelector('.cue');
    return { pic, size: parseFloat(getComputedStyle(cue).fontSize), above: wrap.getBoundingClientRect().bottom - bar - layer.getBoundingClientRect().bottom }; })()`);
  const again = m.above;
  const sizeShare = m.size / m.pic, liftShare = again / m.pic;
  assert(Math.abs(sizeShare - 0.0425) < 0.002 || m.size === 14, `the size is ${(sizeShare * 100).toFixed(2)} % of the picture (${m.size} px of ${m.pic})`);
  assert(Math.abs(liftShare - 0.06) < 0.01, `the lowest line stands ${(liftShare * 100).toFixed(1)} % of the picture above its bottom`);
  return { ok: true, detail: `the text ${(sizeShare * 100).toFixed(2)} % of the picture's height (100 %, the size agreed), the lowest line ${(liftShare * 100).toFixed(1)} % above its bottom` };
}

/**
 * The header's full screen button takes the whole player full screen, out
 * of the browser's bars, and its words follow; the picture's own full
 * screen (f) then goes on top of it and comes back to the player still
 * full screen, rather than doing nothing because something already is.
 */
export async function screenbutton(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const label = () => evaluate(page, `document.getElementById('btn-screen').getAttribute('aria-label')`);
  const FULL = `document.fullscreenElement === document.documentElement`;
  assert(await label() === 'Full screen', `the button's label before: ${await label()}`);
  // A real press: Firefox takes a script's click for no gesture and
  // refuses it full screen.
  await mouseClick(page, '#btn-screen');
  await waitFor(page, FULL, 'the player full screen');
  // The label follows the fullscreenchange event, a moment after the
  // element changed: asked at once, it was the old one now and then.
  await waitFor(page, `document.getElementById('btn-screen').getAttribute('aria-label') === 'Leave full screen'`, 'the label in full screen', 3000)
    .catch(async () => assert(false, `the button's label in full screen: ${await label()}`));
  await playEpisode(page);
  await evaluate(page, `document.activeElement.blur()`);
  await pressKey(page, 'f', 'KeyF', 70);
  await waitFor(page, `document.fullscreenElement?.id === 'videowrap'`, 'the picture full screen over the player');
  await pressKey(page, 'f', 'KeyF', 70);
  await waitFor(page, FULL, 'back to the player still full screen');
  await mouseClick(page, '#btn-screen');
  await waitFor(page, `!document.fullscreenElement`, 'out of full screen');
  await waitFor(page, `document.getElementById('btn-screen').getAttribute('aria-label') === 'Full screen'`, 'the label after', 3000)
    .catch(async () => assert(false, `the button's label after: ${await label()}`));
  return { ok: true, detail: 'the button took the player full screen and back, its label following; f put the picture over it and returned to the player full screen' };
}

/**
 * An episode — Matroska, unpacked into MediaSource — started again from
 * where it was left. The reading began at the right cluster, but nothing
 * moved the picture there: it stood at 0 in front of a buffer that began
 * at 48 s and said "Connecting…" for good.
 */
export async function resumemkv(page) {
  await evaluate(page, `chrome.storage.local.get('settings').then((got) => chrome.storage.local.set({ settings: { ...got.settings, resumeEnabled: true } }))`);
  await page.call('Page.reload');
  // The old page still answers for a moment, connected: the wait would be
  // over before the reload began.
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection after the reload');
  await playEpisode(page);
  await evaluate(page, `document.getElementById('video').currentTime = 45`);
  await sleep(7000);
  await evaluate(page, `document.getElementById('video').pause()`);
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await waitFor(page, `document.getElementById('video').currentTime > 40 && !document.getElementById('video').paused && document.getElementById('overlay').hidden`, 'the episode from its resume point');
  const t0 = await evaluate(page, `document.getElementById('video').currentTime`);
  await sleep(2000);
  const t1 = await evaluate(page, `document.getElementById('video').currentTime`);
  return { ok: t1 > t0 + 1, detail: `started again at ${t0.toFixed(1)} s and went on to ${t1.toFixed(1)} s` };
}

/**
 * The iPhone refuses play() with sound outside a tap. A channel restarted
 * out of one (a reconnect, a return from another app in Orion) got the
 * overlay "press play" over the picture's own play button, with no button
 * of its own, and the start timed out behind it: the channel could not be
 * started again. Here play() is refused until the scenario's tap, which
 * stands for the viewer's (Firefox's driver has no trusted gesture to give).
 */
export async function blockedplay(page) {
  await openLiveList(page, 2);
  await evaluate(page, `(() => { const own = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!window.__tapped) return Promise.reject(new DOMException('refused without a tap', 'NotAllowedError'));
      return own.call(this);
    }; return true; })()`);
  await evaluate(page, `(() => { window.__log = []; for (const k of ['warn', 'error', 'info']) { const o = console[k].bind(console);
    console[k] = (...a) => { window.__log.push(((Date.now() % 100000) / 1000).toFixed(1) + ' ' + a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 140)); o(...a); }; } return true; })()`);
  // The row clicked without a gesture, as a restart starts without one.
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`);
  const offered = `[...document.querySelectorAll('#overlay button')].some((b) => b.textContent.trim() === 'Play' && b.offsetParent)`;
  await waitFor(page, offered, 'the overlay\'s Play', 15000);
  // Past the live start's 20-second timeout: the start waits for the tap.
  await sleep(22000);
  const waited = await videoState(page);
  const stillOffered = await evaluate(page, offered);
  await evaluate(page, `(() => { window.__tapped = true;
    [...document.querySelectorAll('#overlay button')].find((b) => b.textContent.trim() === 'Play')?.click(); })()`, { gesture: true });
  let played = true;
  try { await waitFor(page, PLAYING, 'the channel after Play', 15000); } catch { played = false; }
  const after = await videoState(page);
  const log = stillOffered && played ? [] : await evaluate(page, 'window.__log.slice(-8)');
  return { ok: stillOffered && played, detail: `${log.length ? JSON.stringify(log) + ' ' : ''}after 22 s: "${waited.overlay}" [${waited.actions.join(' / ')}]; after Play: ${played ? 'playing' : `not playing, "${after.overlay}"`}` };
}

export async function clickpause(page) {
  const paused = () => evaluate(page, `document.getElementById('video').paused`);
  const spot = (fromBottom = null) => evaluate(page, `(() => { const r = document.getElementById('video').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: ${fromBottom === null ? 'r.top + r.height * 0.4' : `r.bottom - ${fromBottom}`} }; })()`);
  const press = async ({ x, y }, count = 1, gap = 0) => {
    await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    for (let i = 1; i <= count; i++) {
      if (i > 1 && gap) await sleep(gap);
      await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: i });
      await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: i });
    }
  };
  // A double click as a hand makes one in Chrome: some 150 ms between the
  // two, and the second press never ends in a click — full screen opens on
  // it and the release is lost (measured in the dev Chrome). Held here for
  // longer than the wait for a second click, so that a pause still waiting
  // for it would go off.
  const doubleClick = async (at) => {
    if (page.doubleClick) return page.doubleClick(at.x, at.y);
    await press(at, 1);
    await sleep(150);
    await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', x: at.x, y: at.y, button: 'left', clickCount: 2 });
    await sleep(400);
    await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'left', clickCount: 2 });
  };
  const seen = [];

  await playEpisode(page);
  const center = await spot();
  await press(center); await sleep(700);
  seen.push(`click ${await paused() ? 'paused' : 'played on'}`);
  const pausedByClick = await paused();
  await press(center); await sleep(700);
  seen.push(`again ${await paused() ? 'paused' : 'played on'}`);
  const resumedByClick = !(await paused());
  await doubleClick(center);
  // Firefox's own controls can take the double click and put the video
  // element itself in full screen, as the subtitles scenario allows too.
  await waitFor(page, `['videowrap', 'video'].includes(document.fullscreenElement?.id)`, 'full screen from a double click');
  await sleep(700);
  const doubleKeptPlaying = !(await paused());
  seen.push(`double click ${doubleKeptPlaying ? 'kept playing' : 'paused'} in full screen`);
  await evaluate(page, `document.exitFullscreen()`);
  await waitFor(page, `!document.fullscreenElement`, 'leaving full screen');
  if (await paused()) await evaluate(page, `document.getElementById('video').play()`, { gesture: true });
  // Within the control bar's strip the app does nothing: whatever happens
  // there is the browser's button, and an empty part of the bar stays as
  // it was.
  const bar = await spot(20);
  await press(bar); await sleep(700);
  const barLeftAlone = !(await paused());
  seen.push(`control bar ${barLeftAlone ? 'left alone' : 'paused'}`);
  // In Firefox the bar's press is its own controls' and pauses, which is
  // allowed above; the tap is then measured from a playing film again, or
  // it would read the bar's pause as its own.
  if (await paused()) await evaluate(page, `document.getElementById('video').play()`, { gesture: true });
  await sleep(500);
  // A tap is the touch controls' own: on the iPhone the tap on their play
  // button also reached the page as a click, whose pause came 280 ms after
  // the film had started, and a paused film could not be played on (Orion).
  // A finger's press and the click it ends in leave the film playing; the
  // click is called a mouse's, as the iPhone's WebKit calls it.
  await evaluate(page, `(() => { const v = document.getElementById('video'); const r = v.getBoundingClientRect(); const at = { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.4, bubbles: true, cancelable: true, button: 0 };
    v.dispatchEvent(new PointerEvent('pointerdown', { ...at, pointerType: 'touch' })); v.dispatchEvent(new PointerEvent('click', { ...at, detail: 1, pointerType: 'mouse' })); })()`);
  await sleep(700);
  const tapLeftAlone = !(await paused());
  seen.push(`a tap ${tapLeftAlone ? 'left to the touch controls' : 'paused'}`);
  await evaluate(page, `document.getElementById('video').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }))`);

  await playFirstChannel(page);
  const live = await spot();
  await press(live); await sleep(700);
  const liveKeptPlaying = !(await paused());
  seen.push(`live click ${liveKeptPlaying ? 'kept playing' : 'paused'}`);

  // Firefox's own controls keep the clicks to themselves, live channels
  // included, and the page never sees them: there the click on a live
  // channel and on the bar are the browser's, and are only reported.
  const firefox = process.env.KEPULI_BROWSER === 'firefox';
  const ok = pausedByClick && resumedByClick && doubleKeptPlaying && tapLeftAlone && (firefox || (barLeftAlone && liveKeptPlaying));
  return { ok, detail: seen.join(', ') };
}

export async function fullscreenControl(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const firefox = process.env.KEPULI_BROWSER === 'firefox';
  assert(!(await evaluate(page, `document.getElementById('btn-fullscreen')`)), 'the player still has a full screen button of its own');
  assert(!(await evaluate(page, `(document.getElementById('video').getAttribute('controlslist') || '').includes('nofullscreen')`)), 'the browser\'s full screen button is hidden');
  await playEpisode(page);
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length > 0 || document.body.dataset.subrender === 'native'`, 'a subtitle cue');
  // The browser's own button takes the bare video, as a script asking the
  // video does: the browser draws the subtitles for the duration, at the
  // chosen height, and the layer stands empty.
  if (!firefox) {
    await evaluate(page, `document.getElementById('video').requestFullscreen()`, { gesture: true });
    await waitFor(page, `document.fullscreenElement?.id === 'video'`, 'the bare video full screen');
    await waitFor(page, `document.body.dataset.subrender === 'native'`, 'the browser drawing the subtitles');
    const native = await evaluate(page, `(() => { const v = document.getElementById('video');
      const shown = [...v.textTracks].find((t) => t.mode === 'showing');
      const cue = shown && shown.cues && shown.cues[0];
      return { layer: document.querySelectorAll('#subdisplay .cue').length, line: cue ? cue.line : null, snap: cue ? cue.snapToLines : null }; })()`);
    assert(native.layer === 0 && typeof native.line === 'number' && native.snap === false, `the bare video's subtitles: ${JSON.stringify(native)}`);
    await evaluate(page, `document.exitFullscreen()`);
    await waitFor(page, `!document.fullscreenElement && document.body.dataset.subrender === 'overlay'`, 'the layer back after full screen');
  }
  // A double click on the picture: the browser's controls take the bare
  // video by themselves, and a script may not ask without a gesture.
  const at = await evaluate(page, `(() => { const r = document.getElementById('video').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 }; })()`);
  if (page.doubleClick) await page.doubleClick(at.x, at.y);
  else {
    await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
    for (let i = 1; i <= 2; i++) {
      await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', ...at, button: 'left', clickCount: i });
      await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at, button: 'left', clickCount: i });
    }
  }
  await waitFor(page, `['video', 'videowrap'].includes(document.fullscreenElement?.id)`, 'full screen from a double click');
  const subs = await evaluate(page, `document.fullscreenElement.id + ' ' + document.body.dataset.subrender`);
  // In Chrome the player takes the double click and gives the wrapper, as f.
  assert(subs === 'videowrap overlay' || (firefox && subs === 'video native'), `the subtitles in full screen: ${subs}`);
  await evaluate(page, `document.exitFullscreen()`);
  await waitFor(page, `!document.fullscreenElement`, 'out of full screen');
  // f takes the wrapper, the subtitle layer with it.
  let key = 'not tried';
  if (!firefox) {
    await pressKey(page, 'f', 'KeyF', 70);
    await waitFor(page, `document.fullscreenElement?.id === 'videowrap'`, 'full screen from f');
    key = await evaluate(page, `document.fullscreenElement.id + ' ' + document.body.dataset.subrender + ' ' + document.querySelectorAll('#subdisplay .cue').length`);
    assert(/^videowrap overlay [1-9]/.test(key), `f: ${key}`);
    await evaluate(page, `document.exitFullscreen()`);
    await waitFor(page, `!document.fullscreenElement`, 'out of full screen');
  }
  return { ok: true, detail: `no button of the player's own, the browser's shown; ${firefox ? '' : 'the browser\'s full screen draws the subtitles itself at the chosen height; '}a double click goes full screen with the subtitles (${subs}); f: ${key}` };
}

export async function subtitles(page) {
  await playEpisode(page);
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length > 0`, 'a cue in the layer');
  // One box per active cue, drawn by the layer while the track stays showing.
  const first = await evaluate(page, `(() => { const v = document.getElementById('video'); const shown = [...v.textTracks].filter((t) => t.mode === 'showing');
    return { render: document.body.dataset.subrender, showing: shown.length, active: shown[0] ? shown[0].activeCues.length : 0,
      boxes: document.querySelectorAll('#subdisplay .cue').length, meta: document.querySelector('#infostrip .playback-fact-subtitles dd').textContent }; })()`);
  if (first.render !== 'overlay' || first.showing !== 1 || !first.boxes || first.boxes !== first.active) return { ok: false, detail: `the layer: ${JSON.stringify(first)}` };
  if (!/^English, Finnish/.test(first.meta)) return { ok: false, detail: `the details say ${JSON.stringify(first.meta)}` };

  // The viewer's own choice from the selector, which nothing here used to
  // make: the track under the picture follows it, "No subtitles" empties
  // the layer, and neither leaves an error behind — a choice of track was
  // reported as taking the whole player down with it.
  await watchErrors(page);
  const finnish = await pickSubtitle(page, 'Finnish');
  if (!finnish) return { ok: false, detail: 'the selector offers no Finnish track' };
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length > 0`, 'a cue from the chosen track');
  const chosen = await subtitleState(page);
  if (chosen.showing.length !== 1 || chosen.showing[0] !== finnish || chosen.picked === 'off') {
    return { ok: false, detail: `after choosing ${finnish}: ${JSON.stringify(chosen)}` };
  }
  await pickSubtitle(page, 'No subtitles');
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length === 0`, 'the layer to empty');
  const off = await subtitleState(page);
  if (off.showing.length || off.picked !== 'off') return { ok: false, detail: `after switching off: ${JSON.stringify(off)}` };
  // Back on, so that the rest of the scenario has a track to work with.
  await pickSubtitle(page, 'English');
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length > 0`, 'the cues to return');
  const broke = await errorsSeen(page);
  if (broke.length) return { ok: false, detail: `choosing a track threw: ${broke.join(' / ')}` };

  // A two-line cue is one box with the lines stacked inside it.
  const box = await evaluate(page, `(() => { const v = document.getElementById('video'); const tr = [...v.textTracks].find((t) => t.mode === 'showing');
    for (let i = tr.cues.length - 1; i >= 0; i--) tr.removeCue(tr.cues[i]);
    tr.addCue(new VTTCue(0, 100000, 'One line,\\nand another.'));
    return new Promise((r) => setTimeout(() => { const boxes = [...document.querySelectorAll('#subdisplay .cue')];
      const range = document.createRange(); range.selectNodeContents(boxes[0]);
      r({ boxes: boxes.length, lines: new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size }); }, 500)); })()`);
  if (box.boxes !== 1 || box.lines !== 2) return { ok: false, detail: `a two-line cue: ${JSON.stringify(box)}` };
  // A double click takes the picture to full screen with its subtitles.
  const at = await evaluate(page, `(() => { const r = document.getElementById('video').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (page.doubleClick) await page.doubleClick(at.x, at.y);
  else for (const clickCount of [1, 2]) {
    await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', x: at.x, y: at.y, button: 'left', clickCount });
    await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'left', clickCount });
  }
  await sleep(1000);
  const full = await evaluate(page, `(() => ({ element: document.fullscreenElement && document.fullscreenElement.id,
    boxes: document.querySelectorAll('#subdisplay .cue').length, render: document.body.dataset.subrender,
    nativeCues: [...document.getElementById('video').textTracks].filter(t => t.mode === 'showing').reduce((n,t) => n + (t.activeCues?.length || 0), 0),
    // The browser's drawing holds the viewer's height only if it is in the
    // cue: the line is where the layer would put the lowest line.
    lines: [...document.getElementById('video').textTracks].filter(t => t.mode === 'showing').flatMap(t => [...(t.activeCues || [])]).map(c => [c.snapToLines, c.lineAlign, c.line]),
    expected: (() => { const v = document.getElementById('video'), h = v.clientHeight, pic = Math.min(h, v.clientWidth * v.videoHeight / v.videoWidth);
      const lift = parseFloat(getComputedStyle(document.body).getPropertyValue('--sub-lift'));
      return Math.round((100 - ((h - pic) / 2 + pic * lift) / h * 100) * 10) / 10; })() }))()`);
  await evaluate(page, `document.fullscreenElement && document.exitFullscreen()`);
  await sleep(600);
  const wrapper = full.element === 'videowrap' && full.boxes === 1 && full.render === 'overlay';
  // The browser's controls own the double click and take the bare video:
  // its own text track must then draw the cue, at the viewer's height; the
  // layer returns on exit.
  const native = full.element === 'video'
    && full.render === 'native' && full.nativeCues > 0
    && full.lines.every(([snap, align, line]) => snap === false && align === 'end' && Math.abs(line - full.expected) < 0.2);
  if (!wrapper && !native) return { ok: false, detail: `full screen: ${JSON.stringify(full)}` };
  if (!await evaluate(page, `document.body.dataset.subrender === 'overlay' && document.querySelectorAll('#subdisplay .cue').length === 1`)) {
    return { ok: false, detail: 'subtitle overlay did not return after full screen' };
  }
  // The choice is a language, and the next episode opens on it: the track
  // numbers are the file's own and say nothing about the one after it.
  await pickSubtitle(page, 'Finnish');
  await sleep(500);
  await playEpisode(page, 2);
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length > 0`, 'a cue in the next episode');
  const remembered = await subtitleState(page);
  if (!remembered.showing[0] || !remembered.showing[0].startsWith('Finnish')) {
    return { ok: false, detail: `the next episode opened on ${JSON.stringify(remembered)}` };
  }

  // A file with no subtitles: the details below the player say so.
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelectorAll('#groups .group').length > 1`, 'the movie groups');
  await evaluate(page, `document.querySelectorAll('#groups .group')[1].click()`);
  await click(page, '#list', 'Crossfire Alley', { gesture: true });
  await waitFor(page, PLAYING, 'the movie');
  await waitFor(page, `/No subtitles/.test((document.querySelector('#infostrip .playback-fact-subtitles dd') || {}).textContent || '')`, 'the details of the movie', 10000);
  return { ok: true, detail: `one box for ${first.active} cue, two lines in one box, the selector switches track and off without a word of complaint, full screen on ${full.element} with ${full.render} subtitles, ${remembered.showing[0]} remembered for the next episode, the movie says "No subtitles"` };
}

// The loudest tone the video element plays, measured through an
// AnalyserNode rather than assumed from the route the player chose.
const TONE = `(() => {
  const v = document.getElementById('video');
  if (!window.__tone) {
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 8192;
    // The element has to stay connected to the destination as well, or
    // it falls silent the moment Web Audio takes its output.
    ctx.createMediaElementSource(v).connect(analyser);
    analyser.connect(ctx.destination);
    window.__tone = { ctx, analyser, data: new Float32Array(analyser.frequencyBinCount) };
  }
  const { ctx, analyser, data } = window.__tone;
  return ctx.resume().then(() => new Promise((done) => setTimeout(() => {
    analyser.getFloatFrequencyData(data);
    let peak = 1;
    for (let i = 2; i < data.length; i++) if (data[i] > data[peak]) peak = i;
    done({ hz: Math.round((peak * ctx.sampleRate) / analyser.fftSize), db: Math.round(data[peak]) });
  }, 1200)));
})()`;

/**
 * Which audio track is heard. The demo episode's three tracks each carry a
 * tone of their own — English 440 Hz, Finnish 660 Hz, the English AC-3
 * commentary 880 Hz — so the choice can be measured rather than assumed:
 * the element's own output goes through an AnalyserNode and the loudest
 * bin says which track is playing.
 *
 * The automatic choice must take the English AAC: it is the file's default
 * and it goes through untouched. Asking for Finnish must move it to the
 * Finnish track, and the commentary must not be picked either way.
 */
export async function audio(page, { requests, target }) {

  const heard = async (index) => {
    await playEpisode(page, index);
    const tone = await evaluate(page, TONE);
    return tone;
  };

  const auto = await heard(2);
  const played = requests.filter((url) => /\/series\/.*\.mkv$/.test(url)).pop() || '';
  const id = played.slice(played.lastIndexOf('/') + 1, -4);
  if (!MULTI_EPISODES.has(id)) return { ok: false, detail: `the third row is episode ${id}, which is not the three-track one` };
  if (Math.abs(auto.hz - 440) > 12) return { ok: false, detail: `the automatic choice sounds at ${auto.hz} Hz (${auto.db} dB), expected the English track's 440 Hz` };

  // The selector offers all three, with the English one chosen.
  const menu = await evaluate(page, `(() => { const s = document.getElementById('audio');
    const mark = s.closest('.select-mark')?.querySelector('svg')?.getBoundingClientRect();
    return { hidden: s.hidden, options: [...s.options].map((o) => o.textContent), value: s.value, mark: Boolean(mark?.width) }; })()`);
  if (menu.hidden || menu.options.length !== 3) return { ok: false, detail: `the selector: ${JSON.stringify(menu)}` };
  // Its speaker mark, as the other two selectors have theirs.
  if (!menu.mark) return { ok: false, detail: 'the audio selector shows no mark before its value' };
  // A third selector on a row that was already full: every button has to
  // stay on screen, at the narrowest width the layout is drawn for as well.
  for (const width of [1024, 1280, 1512]) {
    await page.call('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    const row = await evaluate(page, `(() => { const acts = document.querySelector('.now-actions');
      const edge = acts.closest('section').getBoundingClientRect().right;
      return { cutOff: Math.round(Math.max(...[...acts.children].filter((c) => !c.hidden).map((c) => c.getBoundingClientRect().right)) - edge),
        buttons: acts.querySelectorAll('button').length }; })()`);
    if (row.cutOff > 0) { await page.call('Emulation.clearDeviceMetricsOverride'); return { ok: false, detail: `at ${width} px the player's row runs ${row.cutOff} px past its column` }; }
  }
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  // In alphabetical order by what each reads as, not in the file's.
  if (!/^English \(AAC/.test(menu.options[0]) || !/Commentary/.test(menu.options[1]) || !/^Finnish \(AAC/.test(menu.options[2])) {
    return { ok: false, detail: `the selector names them ${JSON.stringify(menu.options)}` };
  }

  // The change mid-playback: the picture must not go back to buffering,
  // and the sound must come back as the other track.
  const before = await videoState(page);
  await evaluate(page, `(() => { const s = document.getElementById('audio');
    s.value = [...s.options].find((o) => /Finnish/.test(o.textContent)).value;
    s.dispatchEvent(new Event('change')); return true; })()`, { gesture: true });
  const switched = await evaluate(page, TONE);
  const after = await videoState(page);
  if (Math.abs(switched.hz - 660) > 12) return { ok: false, detail: `after the change it sounds at ${switched.hz} Hz (${switched.db} dB), expected 660 Hz` };
  if (after.paused || after.t <= before.t) return { ok: false, detail: `the picture stopped at ${after.t} s (it was at ${before.t} s)` };
  // The commentary is AC-3: choosing it takes the decoded route, decoder
  // and encoder and all, which is the switch that changes the buffer's
  // format rather than only its contents.
  await evaluate(page, `(() => { const s = document.getElementById('audio');
    s.value = [...s.options].find((o) => /Commentary/.test(o.textContent)).value;
    s.dispatchEvent(new Event('change')); return true; })()`, { gesture: true });
  const commentary = await evaluate(page, TONE);
  if (Math.abs(commentary.hz - 880) > 12) return { ok: false, detail: `the commentary sounds at ${commentary.hz} Hz (${commentary.db} dB), expected 880 Hz` };

  // The remembered language, as the settings hold it between episodes.
  await evaluate(page, `chrome.storage.local.set({ settings: { lang: 'en', epgEnabled: true, resumeEnabled: false, subtitleLang: 'eng', audioLang: 'fi' } })`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection after the reload');
  const finnish = await heard(2);
  if (Math.abs(finnish.hz - 660) > 12) return { ok: false, detail: `with Finnish asked for it sounds at ${finnish.hz} Hz (${finnish.db} dB), expected the Finnish track's 660 Hz` };
  return { ok: true, detail: `episode ${id}: automatic ${auto.hz} Hz, switched to Finnish ${switched.hz} Hz with the picture running from ${before.t} to ${after.t} s, to the AC-3 commentary ${commentary.hz} Hz, audioLang fi opens at ${finnish.hz} Hz, and the row fits at 1024-1512 px` };
}

export async function nextepisode(page) {
  await playEpisode(page, 0);
  const first = await evaluate(page, NOW_TITLE);
  const toEnd = `(v => { v.currentTime = v.duration - 1.5; })(document.getElementById('video'))`;
  await evaluate(page, toEnd);
  await waitFor(page, `document.getElementById('overlay-title').textContent === ${JSON.stringify('Next episode')} && !document.getElementById('overlay').hidden`, 'the countdown', 30000);
  const countdown = await evaluate(page, `document.getElementById('overlay-text').textContent`);
  await waitFor(page, `${NOW_TITLE} !== ${JSON.stringify(first)}`, 'the next episode', 20000);
  await waitFor(page, PLAYING, 'the next episode playing');
  const second = await evaluate(page, NOW_TITLE);
  await sleep(1000);
  await evaluate(page, toEnd);
  await waitFor(page, `!document.getElementById('overlay').hidden && document.getElementById('overlay-actions').children.length === 2`, 'the second countdown', 30000);
  await evaluate(page, `document.querySelectorAll('#overlay-actions button')[1].click()`);
  await sleep(11000);
  const stayed = await evaluate(page, `${NOW_TITLE} === ${JSON.stringify(second)} && document.getElementById('overlay').hidden`);
  await openLiveList(page);
  await evaluate(page, `document.getElementById('list').focus()`);
  await pressKey(page, 'n', 'KeyN', 78);
  // The demo's episode names repeat, so the number tells them apart.
  await waitFor(page, `/episode 3$/.test(document.getElementById('now-sub').textContent)`, 'n to the third episode', 15000);
  const third = await evaluate(page, `${NOW_TITLE} + ' ' + document.getElementById('now-sub').textContent`);
  return { ok: stayed, detail: `"${countdown}"; ${first} → ${second}, Cancel stayed: ${stayed}; n from the channels: ${third}` };
}

export async function continuewatching(page) {
  await evaluate(page, `chrome.storage.local.get('settings').then((got) => chrome.storage.local.set({ settings: { ...got.settings, resumeEnabled: true } }))`);
  await page.call('Page.reload');
  // The old page still answers for a moment, connected: the wait would be
  // over before the reload began.
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection after the reload');
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await click(page, '#groups', 'Nordic');
  await click(page, '#list', 'Northern Lights', { gesture: true });
  await waitFor(page, PLAYING, 'the film');
  await evaluate(page, `document.getElementById('video').currentTime = 40`);
  await sleep(6000);
  await evaluate(page, `document.getElementById('video').currentTime = 45`);
  await sleep(1000);
  await playFirstChannel(page);
  await evaluate(page, `document.querySelector('#tabs [data-tab="recent"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length >= 2`, 'the history');
  const order = await evaluate(page, `[...document.querySelectorAll('#list .rowgroup > :first-child, #list .row')]
    .map((node) => (node.classList.contains('row') ? '' : '# ') + node.textContent.trim().slice(0, 24))`);
  const ok = /^# Continue watching/.test(order[0]) && /Northern Lights/.test(order[1]) && order[2]?.startsWith('# ');
  return { ok, detail: order.join(' | ') };
}

/** Every Range the page asks the media for, with the answer's status, in window.__ranges. */
const recordRanges = (page) => evaluate(page, `(() => { window.__ranges = []; const orig = window.fetch.bind(window);
  window.fetch = async (url, init) => { const range = init && init.headers && init.headers.Range;
    try { const res = await orig(url, init); if (range) window.__ranges.push(range + ' ' + res.status); return res; }
    catch (err) { if (range) window.__ranges.push(range + ' ' + err.name); throw err; } };
  return true; })()`);

/**
 * #7 and #8 together, as a viewer meets them: one connection on the
 * account, the server counting a closed stream for four seconds, and a seek
 * outside the buffer. The seek lets the connection go and asks at once for
 * the seek table, then for the download from the target's cluster; both
 * are refused while the count runs. The seek must arrive by asking again —
 * not end the episode with "the server answered 400", and not give the
 * table up, which would read the file through to the target.
 */
export async function seeklag(page) {
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await recordRanges(page);
    await playEpisode(page);
    process.env.KEPULI_MOCK_RELEASE_MS = '4000';
    await watchMessages(page);
    const before = connectionStats();
    const from = await evaluate(page, 'window.__ranges.length');
    const T = 90;
    await evaluate(page, `document.getElementById('video').currentTime = ${T}`);
    let last = null;
    const t0 = Date.now();
    while (Date.now() - t0 < 60000) {
      last = await videoState(page);
      if (last.t > T + 2 && !last.paused) break;
      if (last.overlay && /failed|stopped/i.test(last.overlay)) break;
      await sleep(1000);
    }
    const after = connectionStats();
    const refused = after.refused.length - before.refused.length;
    const ranges = (await evaluate(page, 'window.__ranges')).slice(from);
    const { titles, toasts } = await messagesSeen(page);
    const readThrough = ranges.some((r) => /^bytes=0-\s/.test(r));
    const tableLost = toasts.some((m) => /seek table/.test(m));
    const ok = last.t > T + 2 && !last.paused && refused > 0 && !titles.includes('Playback failed') && !readThrough && !tableLost
      && after.overlaps.length === before.overlaps.length;
    return { ok, detail: `${refused} refused; at ${last.t} s after ${((Date.now() - t0) / 1000).toFixed(0)} s; ranges ${ranges.join(', ')}; titles ${JSON.stringify(titles)}; toasts ${JSON.stringify(toasts)}` };
  } finally {
    process.env.KEPULI_MOCK_LIMIT = '';
    process.env.KEPULI_MOCK_RELEASE_MS = '';
  }
}

/**
 * #8 on its own: the seek table cannot be read at all during one seek —
 * every read fails as a dropped network does — so that seek reads the file
 * through, and says why. The next seek must ask for the table again, and
 * jump to the target's cluster rather than read the file from the start.
 */
export async function cuesretry(page) {
  await evaluate(page, `(() => { window.__failCues = false; window.__ranges = []; const orig = window.fetch.bind(window);
    window.fetch = async (url, init) => { const range = init && init.headers && init.headers.Range;
      if (range && /^bytes=\\d+-\\d+$/.test(range) && window.__failCues) { window.__ranges.push(range + ' failed'); throw new TypeError('Failed to fetch'); }
      const res = await orig(url, init); if (range) window.__ranges.push(range + ' ' + res.status); return res; };
    return true; })()`);
  await playEpisode(page);
  await watchMessages(page);
  await evaluate(page, `window.__failCues = true; document.getElementById('video').currentTime = 90`);
  await waitFor(page, `window.__toasts.some((m) => /seek table/.test(m))`, 'the notice that the table could not be read', 40000);
  const failed = (await evaluate(page, 'window.__ranges')).filter((r) => r.endsWith('failed')).length;
  await evaluate(page, `window.__failCues = false`);
  const from = await evaluate(page, 'window.__ranges.length');
  const T = 10;
  await evaluate(page, `document.getElementById('video').currentTime = ${T}`);
  let last = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    last = await videoState(page);
    if (last.t > T + 2 && !last.paused) break;
    await sleep(1000);
  }
  const ranges = (await evaluate(page, 'window.__ranges')).slice(from);
  const { toasts } = await messagesSeen(page);
  const table = ranges.some((r) => /^bytes=\d+-\d+ 206$/.test(r));
  const jumped = ranges.some((r) => /^bytes=[1-9]\d*- 206$/.test(r)) && !ranges.some((r) => /^bytes=0-/.test(r));
  const ok = failed > 1 && table && jumped && last.t > T + 2 && !last.paused && !toasts.some((m) => /has no seek table/.test(m));
  return { ok, detail: `${failed} failed table reads in the first seek; the second seek asked ${ranges.join(', ')} and is at ${last.t} s; toasts ${JSON.stringify(toasts)}` };
}

/**
 * A channel whose address redirects to a host the browser has not allowed:
 * the request fails there with nothing to read, which was said as "the
 * server did not answer" and left at that. Now nothing is said to have
 * failed: the overlay says a permission is needed and offers the one for
 * every address, the only one that covers a host the browser does not
 * name; by both engines' starts, an address that says nothing and one
 * that ends in ".m3u8".
 */
export async function redirectaway(page, { target, requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  // The mock's own host allowed and nothing else, whatever the profile
  // holds; the grant itself is Chrome's dialog, which no script answers.
  const allowed = `window.perms = (globalThis.browser || chrome).permissions; window.realContains = window.realContains || perms.contains;
    perms.contains = async (p) => (p.origins || []).every((o) => o.includes('127.0.0.1'));`;
  try {
    for (const as of ['htm', 'm3u8']) {
      const account = { ...M3U_ACCOUNT, url: `http://127.0.0.1:${MOCK_PORT}/playlist-away.m3u?as=${as}`, name: 'Away list', id: `paway${as}` };
      await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(account)}, accounts: ${JSON.stringify([account])}, ui: { tab: 'live' } })`);
      requests.length = 0;
      await page.call('Page.navigate', { url: bare(target.url) });
      await sleep(1000);
      await waitFor(page, CONNECTED, `the list of redirecting channels (${as})`);
      await evaluate(page, allowed);
      await openLiveList(page, 2);
      await evaluate(page, `document.querySelector('#list .row').click()`, { gesture: true });
      await waitFor(page, `[...document.querySelectorAll('#overlay-actions button')].some((b) => b.textContent.trim() === 'Allow all addresses')`,
        `the offer to allow every address (${as})`, 20000);
      const said = await evaluate(page, `document.getElementById('overlay-title').textContent + ': ' + document.getElementById('overlay-text').textContent + ' [' + document.getElementById('overlay-actions').textContent.trim() + ']'`);
      assert(/^Permission needed: .*another address/.test(said) && !/did not answer/.test(said) && /\[Allow all addresses\]$/.test(said), `the overlay says "${said}"`);
      assert(requests.some((r) => r.startsWith(`/relinker/away.${as}`)), `the relinker was not asked (${as})`);
    }
  } finally {
    await evaluate(page, `if (window.realContains) { perms.contains = window.realContains; delete window.realContains; }`).catch(() => {});
  }
  return { ok: true, detail: 'a channel redirected to a host not allowed says a permission is needed and offers "Allow all addresses", as MPEG-TS and as HLS' };
}

/**
 * A channel sent in several picture sizes: the largest plays whatever bit
 * rate the playlist claims for it, the selector under the picture changes
 * it, and one that comes too slowly gives way to the next. DASH likewise.
 */
export async function quality(page, { target, requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const video = `document.getElementById('video')`;
  const rungs = () => requests.map((r) => /\.ts\?rung=(\d+)/.exec(r)?.[1]).filter(Boolean);
  const picker = `(() => { const q = document.getElementById('quality'); return { hidden: q.hidden, value: q.value, options: [...q.options].map((o) => o.text) }; })()`;
  const pick = (value) => evaluate(page, `(() => { const q = document.getElementById('quality'); q.value = ${JSON.stringify(value)}; q.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`, { gesture: true });
  const open = async (path, id) => {
    const account = { ...M3U_ACCOUNT, url: `http://127.0.0.1:${MOCK_PORT}/${path}`, name: 'Sizes', id };
    await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(account)}, accounts: ${JSON.stringify([account])}, ui: { tab: 'live' } })`);
    requests.length = 0;
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the list');
    await openLiveList(page, 2);
    await evaluate(page, `document.querySelector('#list .row').click()`, { gesture: true });
  };
  try {
    process.env.KEPULI_MOCK_LADDER = '1';
    await open('playlist.m3u', 'pq1');
    await waitFor(page, `${PLAYING} && ${video}.currentTime > 1`, 'the channel in its largest size', 25000);
    const first = await evaluate(page, picker);
    assert(!first.hidden && first.value === '' && first.options.length === 4 && first.options[0].includes('2160p') && first.options.slice(1).join() === '2160p,1080p,720p', `the selector: ${JSON.stringify(first)}`);
    assert(rungs().length && rungs().every((r) => r === '2160'), `the sizes asked for: ${rungs()}`);
    await pick('720p');
    await waitFor(page, `document.getElementById('quality').value === '720p'`, 'the choice kept in the selector', 5000);
    const from = requests.length, until = Date.now() + 20000;
    while (!requests.slice(from).some((r) => /\.ts\?rung=720/.test(r)) && Date.now() < until) await sleep(200);
    const at = await evaluate(page, `${video}.currentTime`);
    await waitFor(page, `${video}.currentTime > ${at} + 6 && !${video}.paused`, 'the picture going on in the size picked', 25000);
    assert(rungs().at(-1) === '720', `after the choice: ${rungs()}`);
    process.env.KEPULI_MOCK_LADDER = 'slow';
    await open('playlist.m3u', 'pq2');
    await waitFor(page, `document.getElementById('quality').options[0]?.text.includes('1080p')`, 'a size that comes too slowly given up', 40000);
    await waitFor(page, `${PLAYING} && document.getElementById('quality').value === ''`, 'the next size playing', 25000);
    assert(rungs().includes('1080'), `after the slow size: ${rungs()}`);
    process.env.KEPULI_MOCK_LADDER = '1';
    await open('playlist-dash.m3u', 'pq3');
    await waitFor(page, `${PLAYING} && ${video}.currentTime > 1`, 'the DASH channel', 25000);
    const dashed = await evaluate(page, picker);
    assert(!dashed.hidden && dashed.options.slice(1).join() === '720p,360p' && !requests.some((r) => /\/dash\/2\//.test(r)), `the DASH channel's selector: ${JSON.stringify(dashed)}`);
    await pick('360p');
    const till = Date.now() + 20000;
    while (requests.filter((r) => /\/dash\/2\/\d+\.m4s/.test(r)).length < 2 && Date.now() < till) await sleep(200);
    const then = await evaluate(page, `${video}.currentTime`);
    // Past what was held of the size before.
    await waitFor(page, `${video}.currentTime > ${then} + 9 && !${video}.paused`, 'the DASH picture going on in the size picked', 30000);
    return { ok: true, detail: `2160p played though it claimed 99 Mbit/s, 720p when picked, 1080p when 2160p came too slowly; DASH went from 720p to 360p` };
  } finally { delete process.env.KEPULI_MOCK_LADDER; }
}

/**
 * A playlist channel whose address is a DASH manifest (.mpd): no engine
 * played one, and the channel failed as a stream of MPEG-TS that never
 * came. The player's own reader (js/dash.js) plays it, both tracks, and
 * asks the manifest again for what follows.
 */
export async function dash(page, { target, requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const account = { ...M3U_ACCOUNT, url: `http://127.0.0.1:${MOCK_PORT}/playlist-dash.m3u`, name: 'DASH list', id: 'pdash' };
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(account)}, accounts: ${JSON.stringify([account])}, ui: { tab: 'live' } })`);
  requests.length = 0;
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the DASH list');
  await openLiveList(page, 2);
  const video = `document.getElementById('video')`;
  await evaluate(page, `(window.__w = [], ['warn', 'error'].forEach((k) => { const o = console[k]; console[k] = (...a) => { window.__w.push(a.map((x) => String(x?.stack || x)).join(' ')); o.apply(console, a); }; }), true)`);
  await evaluate(page, `document.querySelector('#list .row').click()`, { gesture: true });
  // Said with what the player made of it: the overlay's words and the console's.
  await waitFor(page, PLAYING, 'a DASH channel').catch(async (err) => {
    throw new Error(`${err.message}: ${await evaluate(page, `JSON.stringify({ said: document.getElementById('overlay-text').textContent, log: window.__w.slice(-6), t: ${video}.currentTime, ready: ${video}.readyState, held: [...Array(${video}.buffered.length)].map((_, i) => [${video}.buffered.start(i), ${video}.buffered.end(i)]) })`)}}`);
  });
  const from = await evaluate(page, `${video}.currentTime`);
  // Nine seconds on is the third segment of four seconds at the least: more
  // than a channel just started names in its first manifest.
  await waitFor(page, `${video}.currentTime > ${from} + 9 && !${video}.paused`, 'the picture going on', 40000);
  const seen = await evaluate(page, `({ w: ${video}.videoWidth, sound: ${video}.webkitAudioDecodedByteCount ?? -1, ahead: ${video}.buffered.end(${video}.buffered.length - 1) - ${video}.currentTime })`);
  const asked = (pattern) => requests.filter((r) => pattern.test(r)).length;
  assert(seen.w === 1280 && seen.sound !== 0, `the picture and its sound: ${JSON.stringify(seen)}`);
  assert(asked(/^\/dash\/live\.mpd/) >= 3 && asked(/^\/dash\/0\/\d+\.m4s/) >= 3 && asked(/^\/dash\/1\/\d+\.m4s/) >= 3, `asked: manifest ${asked(/live\.mpd/)}, picture ${asked(/\/dash\/0\/\d/)}, sound ${asked(/\/dash\/1\/\d/)}`);
  // The sound two segments ahead of the picture: the first of each have no
  // moment in common, and the picture was sent there and stayed at zero.
  process.env.KEPULI_MOCK_DASH_AHEAD = '8';
  try {
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the DASH list again');
    await openLiveList(page, 2);
    await evaluate(page, `document.querySelector('#list .row').click()`, { gesture: true });
    await waitFor(page, `${PLAYING} && ${video}.currentTime > 1`, 'a DASH channel whose sound runs ahead', 25000);
  } finally { delete process.env.KEPULI_MOCK_DASH_AHEAD; }
  return { ok: true, detail: `a DASH channel plays, also with its sound two segments ahead, at ${seen.w} px with sound, ${asked(/^\/dash\/0\/\d+\.m4s/)} picture and ${asked(/^\/dash\/1\/\d+\.m4s/)} sound segments over ${asked(/live\.mpd/)} manifests` };
}

/**
 * A server that fails only now and then: the film's header was read
 * earlier and is in the cache, and then the provider's proxy answers 502
 * (measured on a real provider). The failure must name the 502, found by
 * asking the server once more — not ask the account, whose count would
 * hold only our own request, nor blame another viewer.
 */
export async function flakyserver(page) {
  const url = await evaluate(page, `fetch('http://127.0.0.1:${MOCK_PORT}/player_api.php?username=demo&password=demo&action=get_vod_streams').then((r) => r.json()).then((list) => {
    const m = list.find((x) => /^Northern Lights/.test(x.name)); return 'http://127.0.0.1:${MOCK_PORT}/movie/demo/demo/' + m.stream_id + '.' + m.container_extension; })`);
  // The header read of an earlier visit, kept as the player keeps it.
  await evaluate(page, `import('./js/probe.js').then((m) => m.probe(${JSON.stringify(url)})).then((info) => info.container)`);
  process.env.KEPULI_MOCK_BAD_GATEWAY = '1';
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await click(page, '#groups', 'Nordic');
    const t0 = Date.now();
    await click(page, '#list', 'Northern Lights', { gesture: true });
    let text = '';
    for (let i = 0; i < 160; i++) {
      text = await evaluate(page, `document.getElementById('overlay').hidden ? '' : document.getElementById('overlay-text').textContent`);
      if (/answered with error 502/i.test(text)) break;
      await sleep(250);
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    await sleep(3000);
    const after = await evaluate(page, `document.getElementById('overlay-text').textContent`);
    const ok = /answered with error 502/i.test(after) && !/connection|in use|another device/i.test(after);
    return { ok, detail: `after ${secs} s: "${after}"` };
  } finally {
    process.env.KEPULI_MOCK_BAD_GATEWAY = '';
  }
}

/**
 * The browser has no WebCodecs encoder, as Firefox for Android 152 has
 * none: the AC-3 episode must still play with sound, decoded and encoded
 * to AAC in wasm, instead of the "no encoder" overlay it gave before.
 */
export async function wasmaudio(page, { target }) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs a script set before the page loads, which the Marionette driver does not offer' };
  await page.call('Page.enable');
  const { identifier } = await page.call('Page.addScriptToEvaluateOnNewDocument', { source: `delete globalThis.AudioEncoder; delete globalThis.AudioDecoder;` });
  try {
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection without WebCodecs');
    const gone = await evaluate(page, `typeof AudioEncoder`);
    if (gone !== 'undefined') return { ok: false, detail: `AudioEncoder is still ${gone}` };
    await playEpisode(page, 1);
    const state = await videoState(page);
    const tone = await evaluate(page, TONE);
    // The episode's channels sound at 880 (the beep), 330, 60, 440 and
    // 550 Hz; any of them loud enough is the decoded track arriving.
    const heard = [880, 330, 440, 550, 60].some((hz) => Math.abs(tone.hz - hz) <= 12) && tone.db > -70;
    if (state.overlay || !heard) return { ok: false, detail: `"${state.overlay || ''}" ${(state.actions || []).join(' / ')}; loudest ${tone.hz} Hz at ${tone.db} dB` };
    return { ok: true, detail: `without WebCodecs the AC-3 episode plays at ${state.t} s and sounds at ${tone.hz} Hz (${tone.db} dB): the wasm AAC encoder took the decoded track` };
  } finally {
    await page.call('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }
}

/**
 * Whatever is opened has an address of its own, wherever it was opened
 * from: a film from the start page or from a tile under the picture (a
 * copy the list does not show, one card a title), a series from the
 * channels' tab. The address names it in its own list, and a reload stands
 * on it there. Before, the address stayed on the list beside it and left
 * the film out, as that list did not hold it.
 */
export async function filmaddress(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const app = `(await import('./js/state.js'))`;
  process.env.KEPULI_MOCK_VERSIONS = '1';
  try {
    await openLiveList(page, 3);
    // A film half seen, on the start page's Continue watching.
    await evaluate(page, `(async () => { const { state } = ${app}; const config = await import('./js/config.js');
      state.settings = await config.saveSettings({ resumeEnabled: true });
      const film = (await state.lib.ensureFull('movie')).find((f) => String(f.id) === '5000');
      state.recents = await config.pushRecent(film);
      // Within the mock's two-minute file: at 300 s Firefox resumed past
      // its end and the film stood still.
      state.resume.set('1:5000', { position: 30, duration: 120, at: Date.now() });
      (await import('./js/languageui.js')).renderIdleOverlay(); return true; })()`);
    await waitFor(page, `document.querySelector('.idle-cards .idle-card')`, 'the film under Continue watching');
    const channels = await evaluate(page, `location.hash`);
    // A real click: Firefox lets a film play only on the viewer's gesture.
    await mouseClick(page, '.idle-cards .idle-card');
    await waitFor(page, PLAYING, 'the film from the start page', 30000);
    await waitFor(page, `/^#\\/movie\\/[^?]+\\?movie=5000$/.test(location.hash)`, 'the film\'s own address', 5000).catch(() => {});
    const fromHome = await evaluate(page, `location.hash`);
    assert(/^#\/movie\/[^?]+\?movie=5000$/.test(fromHome), `from the start page (over ${channels}) the address is ${fromHome}`);
    // Another copy of it, from the tile under the picture.
    await waitFor(page, `document.querySelector('.related-tile')`, 'the other copies', 20000);
    const copy = await evaluate(page, `document.querySelector('.related-tile').title`);
    await evaluate(page, `document.querySelector('.related-tile').scrollIntoView({ block: 'nearest' })`);
    await mouseClick(page, '.related-tile');
    await waitFor(page, `(async () => { const { state } = ${app}; return state.playing && String(state.playing.id) !== '5000'; })()`, 'the copy playing', 30000);
    await sleep(500);
    const fromTile = await evaluate(page, `(async () => { const { state } = ${app}; return { hash: location.hash, id: String(state.playing.id) }; })()`);
    assert(new RegExp(`^#/movie/[^?]+\\?movie=${fromTile.id}$`).test(fromTile.hash), `"${copy}" from its tile: ${JSON.stringify(fromTile)}`);
    // The address reloaded: the films, the list standing on the title's card.
    await page.call('Page.reload');
    await waitFor(page, CONNECTED, 'the connection');
    await waitFor(page, `(async () => { const { state } = ${app}; const row = state.rows[state.cursor];
      return state.tab === 'movie' && row && row.k === 1 && /^#\\/movie\\//.test(location.hash) && /movie=/.test(location.hash); })()`, 'the film\'s list after the reload', 30000);
    const landed = await evaluate(page, `(async () => { const { state } = ${app}; const row = state.rows[state.cursor]; return { hash: location.hash, row: row.n, id: String(row.id) }; })()`);
    assert(['5000', fromTile.id].includes(landed.id), `after the reload: ${JSON.stringify(landed)}`);
    // A series from the channels' tab.
    await openLiveList(page, 3);
    const series = await evaluate(page, `(async () => { const { state } = ${app}; const item = (await state.lib.ensureFull('series'))[0];
      await (await import('./js/seriesui.js')).openSeries(item); return String(item.id); })()`);
    await sleep(500);
    const seriesHash = await evaluate(page, `location.hash`);
    assert(new RegExp(`^#/series/[^?]+\\?series=${series}$`).test(seriesHash), `a series from the channels: ${seriesHash}`);
    return { ok: true, detail: `start page ${fromHome}; "${copy}" ${fromTile.hash}; reloaded on "${landed.row}"; series ${seriesHash}` };
  } finally {
    delete process.env.KEPULI_MOCK_VERSIONS;
  }
}
