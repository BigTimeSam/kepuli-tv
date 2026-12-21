// Scenarios of dev/playcheck.mjs: the lists: groups, search, favourites, filters, the address.
// Run by name, `node dev/playcheck.mjs <name>`; what each one is for is said
// over it, and in the list at the top of dev/playcheck.mjs.

import { createServer, MOCK_PORT, MOCK_T0, session, sleep, evaluate, waitFor, DEVTOOLS_PORT, runner, ACTIVE_GROUP, CONNECTED, ORDER_PICK, OVERLAY, PLAYING, XTREAM_ACCOUNT, bare, checkModal, click, mouseClick, openLiveList, playEpisode, playFirstChannel, pressKey } from './shared.mjs';

/** "All" on the Channels tab, which needs the whole list — slow to arrive here. */
async function loadAll(page) {
  await openLiveList(page);
  const before = await evaluate(page, ACTIVE_GROUP);
  await click(page, '#groups', 'All');
  await waitFor(page, `!document.getElementById('list-progress').hidden`, 'the loading strip', 5000);
  return before;
}

export async function cancel(page) {
  let before;
  // The load lives in the list column now, not in a modal over everything, so
  // what has to keep working is Escape wherever the focus is, the strip's own
  // Cancel, and the player underneath being live throughout.
  for (const control of ['Escape', 'lp-cancel']) {
    before = await loadAll(page);
    // (the player's menu when something plays; with nothing on it is not there, and the picture's own place stands for the player)
    const live = await evaluate(page, `(() => { const more = document.getElementById('btn-more'); const b = more.getClientRects().length > 0 ? more : document.getElementById('videowrap');
      return !b.disabled && b.getClientRects().length > 0 && b.contains(document.elementFromPoint(
        Math.round(b.getBoundingClientRect().left + b.getBoundingClientRect().width / 2),
        Math.round(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2))); })()`);
    if (!live) throw new Error('the loading strip left the player unreachable');
    if (control === 'Escape') await pressKey(page, 'Escape', 'Escape', 27);
    else await evaluate(page, `document.getElementById('${control}').click()`);
    await waitFor(page, `document.getElementById('list-progress').hidden`, `${control} cancels loading`, 5000);
    if (await evaluate(page, ACTIVE_GROUP) !== before) throw new Error(`${control} did not restore the previous group`);
  }
  await sleep(500);
  const after = await evaluate(page, `({ overlay: ${OVERLAY}, active: ${ACTIVE_GROUP}, rows: document.querySelectorAll('#list .row').length, toast: document.getElementById('toast').textContent.trim() })`);
  // The overlay may say "Nothing playing": only an error counts against.
  const ok = !/failed|error/i.test(after.overlay || '') && after.active === before && after.rows > 0;
  return { ok, detail: `Escape and Cancel abort loading with the player reachable throughout; group "${before}" → "${after.active}", ${after.rows} rows, overlay ${after.overlay}, toast "${after.toast}"` };
}

export async function timeout(page) {
  const before = await loadAll(page);
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < 35000) {
    // The list's own error goes to a toast over the rows on screen (or to
    // the list's empty state when there are none), never over the player.
    last = await evaluate(page, `({ open: !document.getElementById('list-progress').hidden, overlay: ${OVERLAY}, active: ${ACTIVE_GROUP},
      toast: document.getElementById('toast').hidden ? '' : document.getElementById('toast').textContent.trim(),
      empty: (document.querySelector('#list .empty') || {}).textContent || '' })`);
    if (!last.open && /did not answer within/.test(last.toast + last.empty)) {
      const ok = !/failed/i.test(last.overlay || '') && last.active === before;
      return { ok, detail: `after ${((Date.now() - t0) / 1000).toFixed(1)} s: "${last.toast || last.empty}"; group "${before}" → "${last.active}", overlay ${last.overlay ? '"' + last.overlay + '"' : 'hidden'}` };
    }
    await sleep(500);
  }
  return { ok: false, detail: `after 35 s the strip is ${last.open ? 'still showing' : 'gone'}, toast "${last.toast}", overlay ${last.overlay}` };
}

/** A search takes over from the group, and the group comes back when the search is cleared. */
export async function search(page) {
  await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
  await waitFor(page, `document.querySelectorAll('#groups .group').length > 1`, 'the sidebar');
  const before = await evaluate(page, ACTIVE_GROUP);
  const type = (text) => evaluate(page, `(() => { const s = document.getElementById('search'); s.value = ${JSON.stringify(text)}; s.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await type('aurora');
  await waitFor(page, `${ACTIVE_GROUP}.startsWith('All') && document.getElementById('list-progress').hidden && document.querySelectorAll('#list .row').length > 0`, 'the search results', 15000);
  const hits = await evaluate(page, `document.querySelectorAll('#list .row').length`);
  await type('');
  await sleep(600);
  const after = await evaluate(page, ACTIVE_GROUP);
  return { ok: after === before, detail: `"${before}" → search (${hits} rows under "All") → cleared → "${after}"` };
}

// DevTools' own bitmask for the keys held down with the key: Alt 1, Ctrl 2,
// Cmd 4, Shift 8.
const CTRL = 2;

const CMD = 4;

/**
 * The keys keep working after a button has been clicked with the mouse, and
 * a key held down with Cmd or Ctrl is left to the browser.
 */
export async function keys(page) {
  await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the channel rows');
  // Guide with the mouse, then Esc.
  await mouseClick(page, '#btn-guide');
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide', 10000);
  await sleep(500);
  await pressKey(page, 'Escape', 'Escape', 27);
  await sleep(500);
  const guideClosed = !(await evaluate(page, `document.getElementById('main').classList.contains('guide')`));
  // A tab with the mouse, then an arrow in the list.
  await mouseClick(page, '#tabs [data-tab="movie"]');
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0 && document.querySelector('#tabs [data-tab="movie"]').classList.contains('active')`, 'the movie rows');
  await sleep(300);
  await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
  await sleep(300);
  const cursorMoved = await evaluate(page, `Boolean(document.querySelector('#list .row.selected'))`);
  const focus = await evaluate(page, `document.activeElement.tagName + (document.activeElement.id ? '#' + document.activeElement.id : '')`);
  // Cmd+F and Ctrl+F are the browser's search box, not the app's: only the
  // bare f takes the picture to full screen. Each of the two is measured on
  // its own, because full screen is a toggle: pressed one after the other
  // they would undo each other and leave the state looking right.
  const fullscreen = async (key, modifiers) => {
    await pressKey(page, key, 'KeyF', 70, modifiers);
    await sleep(600);
    const id = await evaluate(page, `(document.fullscreenElement || {}).id || ''`);
    await evaluate(page, `document.fullscreenElement && document.exitFullscreen()`);
    await sleep(500);
    return id;
  };
  const withCmd = await fullscreen('f', CMD);
  const withCtrl = await fullscreen('f', CTRL);
  const bare = await fullscreen('f', 0);
  const fullscreenKey = !withCmd && !withCtrl && bare === 'videowrap';
  return { ok: guideClosed && cursorMoved && fullscreenKey, detail: `Esc after the Guide click ${guideClosed ? 'closed' : 'did not close'} the guide; ArrowDown after the tab click ${cursorMoved ? 'moved' : 'did not move'} the cursor; focus on ${focus}; Cmd+F went to ${withCmd || 'nothing'} and Ctrl+F to ${withCtrl || 'nothing'}, a bare f to ${bare || 'nothing'}` };
}

/**
 * A group that cannot be fetched while a channel plays: the message must
 * not cover the picture, and the sidebar must return to the group whose
 * rows are on screen.
 */
export async function listerror(page) {
  await playFirstChannel(page);
  // Playing does not change the group, so this is the one the failed
  // switch below has to come back to.
  const before = await evaluate(page, ACTIVE_GROUP);
  process.env.KEPULI_MOCK_FAIL_LISTS = '1';
  try {
    await click(page, '#groups', 'Finland');
    await sleep(1500);
    const st = await evaluate(page, `({ overlay: ${OVERLAY}, playing: ${PLAYING}, active: ${ACTIVE_GROUP}, toast: document.getElementById('toast').hidden ? '' : document.getElementById('toast').textContent.trim() })`);
    const ok = !st.overlay && st.playing && st.active === before && /500/.test(st.toast);
    return { ok, detail: `overlay ${st.overlay ? '"' + st.overlay + '"' : 'hidden'}, ${st.playing ? 'still playing' : 'not playing'}, group "${before}" → "${st.active}", toast "${st.toast}"` };
  } finally {
    process.env.KEPULI_MOCK_FAIL_LISTS = '';
  }
}

/**
 * A star repaints its own row and nothing else. Storage hands a list back
 * with its objects' keys sorted, and this tab's own star was taken for
 * another tab's change: the whole list, the countries and the topics were
 * drawn again, and on a phone the view flashed at every star (channels,
 * films and series alike). Counted here as the list's replaced rows and
 * any change to the sidebar or the topics.
 */
export async function starquiet(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const seen = [];
  for (const tab of ['live', 'movie']) {
    await evaluate(page, `document.querySelector('#tabs [data-tab="${tab}"]').click()`);
    await waitFor(page, `document.querySelector('#list .row .row-star, #list .card .card-star')`, `the ${tab} list`, 30000);
    await sleep(1200);
    await evaluate(page, `(() => { window.__redrawn = { rows: 0, side: 0 };
      new MutationObserver((ms) => { for (const m of ms) for (const n of [...m.addedNodes, ...m.removedNodes]) if (n.nodeType === 1 && (n.classList.contains('row') || n.classList.contains('card'))) window.__redrawn.rows++; })
        .observe(document.getElementById('list'), { childList: true, subtree: true });
      for (const id of ['groups', 'subcats']) new MutationObserver((ms) => { window.__redrawn.side += ms.length; }).observe(document.getElementById(id), { childList: true, subtree: true });
      return true; })()`);
    await evaluate(page, `document.querySelector('#list .row .row-star, #list .card .card-star').click()`);
    await sleep(1500);
    const redrawn = await evaluate(page, 'window.__redrawn');
    await evaluate(page, `document.querySelector('#list .row .row-star, #list .card .card-star').click()`);
    await sleep(600);
    assert(redrawn.rows === 0 && redrawn.side === 0, `${tab}: a star redrew ${redrawn.rows} rows and changed the sidebar or topics ${redrawn.side} times`);
    seen.push(`${tab}: no row redrawn, sidebar and topics untouched`);
  }
  return { ok: true, detail: seen.join('; ') };
}

// The list's order at its foot: the selector's choices with the one in
// force starred, and a choice made as its list makes it.
const ORDER_CHOICES = `[...(document.getElementById('list-order')?.options || [])].map((o) => o.value + (o.selected ? '*' : ''))`;

/**
 * The order of a channel list from its foot, as the films' list or covers
 * is chosen there: by name or by channel number, the mark lit for the one
 * in force, the list re-sorted at once, and the choice the same one
 * Settings' Channel order holds.
 */
export async function channelorder(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await openLiveList(page, 3);
  const read = () => evaluate(page, `(async () => { const { settings } = await chrome.storage.local.get('settings');
    const select = document.getElementById('list-order'), mark = document.querySelector('#listinfo .order-pick svg');
    return { choices: [...select.options].map((o) => o.textContent), shown: select.selectedOptions[0].textContent, mark: Boolean(mark), label: select.getAttribute('aria-label'),
      names: [...document.querySelectorAll('#list .row .row-name')].map((n) => n.textContent.trim()), stored: settings && settings.channelSort }; })()`);
  const byName = await read();
  assert(JSON.stringify(byName.choices) === JSON.stringify(['Name (A–Z)', 'Name (Z–A)', 'Channel number']) && byName.shown === 'Name (A–Z)' && byName.mark && byName.label === 'Channel order',
    `the order's selector: ${JSON.stringify(byName)}`);
  const sorted = [...byName.names].sort((a, b) => a.localeCompare(b));
  assert(JSON.stringify(byName.names) === JSON.stringify(sorted), `by name the rows are ${byName.names.join(', ')}`);
  await evaluate(page, ORDER_PICK('za'));
  await waitFor(page, `document.getElementById('list-order')?.value === 'za' && document.querySelector('#list .row .row-name')?.textContent.trim() !== ${JSON.stringify(byName.names[0])}`, 'Z–A from the selector');
  const backwards = await read();
  const descending = [...backwards.names].sort((a, b) => b.localeCompare(a));
  assert(backwards.stored === 'za' && backwards.shown === 'Name (Z–A)'
    && JSON.stringify(backwards.names) === JSON.stringify(descending) && backwards.names[0] !== byName.names[0], `Z–A: ${JSON.stringify(backwards)}`);
  await evaluate(page, ORDER_PICK('num'));
  await waitFor(page, `chrome.storage.local.get('settings').then((d) => d.settings.channelSort === 'num') && document.getElementById('list-order')?.value === 'num'`, 'the number order');
  await sleep(400);
  const byNumber = await read();
  assert(byNumber.stored === 'num' && JSON.stringify(byNumber.names) !== JSON.stringify(byName.names), `by number: ${JSON.stringify(byNumber)}`);
  await evaluate(page, ORDER_PICK('az'));
  await waitFor(page, `chrome.storage.local.get('settings').then((d) => d.settings.channelSort === 'az') && document.getElementById('list-order')?.value === 'az'`, 'the name order');
  await sleep(400);
  const back = await read();
  // The virtual list draws as many rows as fit, one more or less after a
  // scroll: the rows both drawings share are compared.
  const shared = Math.min(back.names.length, byName.names.length);
  assert(back.stored === 'az' && JSON.stringify(back.names.slice(0, shared)) === JSON.stringify(byName.names.slice(0, shared)), `back by name: ${JSON.stringify(back)}`);
  // The selector opens the page's own list (js/picker.js), as "Playback
  // mode" does, upwards from the foot; and the foot begins with the tab's
  // mark and the count with its word, whole. Six marks a fingertip wide
  // had left an iPad's column "15".
  const box = await evaluate(page, `(() => { const r = document.getElementById('list-order').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top }; })()`);
  await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await sleep(300);
  const opened = await evaluate(page, `(() => { const pop = document.querySelector('.picker-pop'), count = document.querySelector('.listinfo-count'), first = document.getElementById('listinfo').firstElementChild;
    const out = { options: pop ? [...pop.querySelectorAll('.picker-option')].map((o) => o.textContent.trim()) : null, above: pop ? pop.getBoundingClientRect().bottom <= ${box.top} + 1 : false,
      count: count.textContent, whole: count.scrollWidth <= count.clientWidth + 1, mark: first.matches('svg.tab-icon') && first.getBoundingClientRect().width > 0 };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return out; })()`);
  assert(JSON.stringify(opened.options) === JSON.stringify(['Name (A–Z)', 'Name (Z–A)', 'Channel number']) && opened.above && /^\d+ channels$/.test(opened.count) && opened.whole && opened.mark,
    `the selector's list and the foot's count: ${JSON.stringify(opened)}`);
  return { ok: true, detail: `by name ${byName.names.slice(0, 3).join(', ')}…; by number ${byNumber.names.slice(0, 3).join(', ')}…, stored and shown in Settings; and back; the order's list opens upwards beside "${opened.count}"` };
}

/**
 * A film's length among the filters: two handles from the shortest to the
 * longest film whose length is known, the list cut to the range when a
 * handle is let go, the choice shown as a removable chip, and every film
 * left inside the range. The mock gives lengths in a film's details only,
 * as many providers do, so the slider appears as the visible rows' details
 * arrive. KEPULI_LENGTH_SHOT=<file> keeps a picture of the cut list.
 */
export async function lengthfilter(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `document.querySelector('[data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1 && document.getElementById('list-progress').hidden`, 'movie rows');
  await evaluate(page, `document.getElementById('media-filters').open = true`);
  await waitFor(page, `!document.querySelector('.length-filter').hidden`, 'the length slider once lengths are known', 20000);
  // "Show only favourites" at the foot of "Filter movies": the starred
  // film alone, its chip and Reset beside it, and back.
  // A star changes the card where it is: repainting the list for it
  // rebuilt every card and loaded its picture again, a flash of the list.
  const film = await evaluate(page, `(() => { const row = document.querySelector('#list .row'); window.__starred = row; row.querySelector('.row-star').click(); return row.querySelector('.row-name, .card-title')?.textContent.trim(); })()`, { gesture: true });
  const kept = await evaluate(page, `(() => { const row = document.querySelector('#list .row'); return { same: row === window.__starred, on: row.querySelector('.row-star').classList.contains('on'), spoken: row.getAttribute('aria-label') }; })()`);
  assert(kept.same && kept.on && /Favourites/.test(kept.spoken), `the starred card was rebuilt or not marked: ${JSON.stringify(kept)}`);
  await evaluate(page, `document.querySelector('#media-filters .media-filter-favs input').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length === 1`, 'the favourite alone');
  const favsOnly = await evaluate(page, `({ name: document.querySelector('#list .row .row-name, #list .row .card-title')?.textContent.trim(),
    chips: [...document.querySelectorAll('#active-media-filters button')].map((b) => b.textContent) })`);
  assert(favsOnly.name === film && favsOnly.chips.join() === 'Show only favourites,Reset', `only the favourites: ${JSON.stringify({ film, favsOnly })}`);
  await evaluate(page, `document.querySelector('#active-media-filters .media-filter-reset').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1 && document.getElementById('active-media-filters').hidden`, 'the list back after Reset');
  await evaluate(page, `document.querySelector('#list .row .row-star').click()`, { gesture: true });
  const before = await evaluate(page, `(() => { const [a, b] = document.querySelectorAll('.length-filter input'); return { min: +a.min, max: +a.max, from: +a.value, to: +b.value, text: document.querySelector('.length-filter output').textContent, rows: document.querySelectorAll('#list .row').length }; })()`);
  assert(before.min < before.max && before.from === before.min && before.to === before.max && before.text === 'Any length', `the slider at rest: ${JSON.stringify(before)}`);
  // The upper handle down to the middle, let go there.
  const middle = Math.round((before.min + before.max) / 2 / 5) * 5;
  await evaluate(page, `(() => { const b = document.querySelectorAll('.length-filter input')[1]; b.value = ${middle}; b.dispatchEvent(new Event('input')); b.dispatchEvent(new Event('change')); })()`);
  await waitFor(page, `[...document.querySelectorAll('#media-filters-active .filter-chip, .filter-chip')].some((c) => /Duration/.test(c.textContent))`, 'the length chip');
  const after = await evaluate(page, String.raw`(() => {
    const minutes = (text) => { const h = /(\d+)h/.exec(text), m = /(\d+) min/.exec(text); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); };
    return { text: document.querySelector('.length-filter output').textContent, count: document.querySelector('#media-filters .section-count').textContent,
      lengths: [...document.querySelectorAll('#list .row')].map((r) => r.querySelector('.row-duration, .card-meta')?.textContent || '').map(minutes) }; })()`);
  assert(after.lengths.length && after.lengths.every((m) => m > 0 && m <= middle) && /–/.test(after.text), `cut to ≤ ${middle} min: ${JSON.stringify(after)}`);
  // Settled, the cut list stays as it is: a loop once drew it again every
  // 400 ms while a length was chosen (an idle reading queue asking for a
  // refilter, the refilter's paint asking the queue), and its covers flashed.
  await sleep(1500);
  await evaluate(page, `(() => { window.__first = document.querySelector('#list .row'); window.__paints = 0;
    window.__watch = new MutationObserver((m) => { window.__paints += m.filter((r) => r.type === 'childList').length; });
    window.__watch.observe(document.getElementById('list'), { childList: true, subtree: true }); return true; })()`);
  await sleep(2500);
  const steady = await evaluate(page, `(() => { window.__watch.disconnect(); return { same: document.querySelector('#list .row') === window.__first, paints: window.__paints }; })()`);
  assert(steady.same && steady.paints === 0, `the cut list kept being drawn again: ${JSON.stringify(steady)}`);
  // A screen reader hears the handle's value as a length, not a bare number.
  const spoken = await evaluate(page, `document.querySelectorAll('.length-filter input')[1].getAttribute('aria-valuetext')`);
  assert(spoken && /min|h/.test(spoken) && !/^\d+$/.test(spoken), `the handle reads as ${JSON.stringify(spoken)}`);
  // Under All the length is out of force and the lengths are not read:
  // a scroll through the whole catalogue asked the provider for every
  // film's details, a request each. The range is kept for the next
  // category (below), its chip and the slider out of sight here.
  const cutRows = after.lengths.length;
  await evaluate(page, `performance.clearResourceTimings(); true`);
  await click(page, '#groups', 'All');
  await waitFor(page, `document.querySelectorAll('#list .row').length > ${cutRows}`, 'the whole catalogue under All');
  for (let i = 0; i < 4; i++) { await evaluate(page, `document.getElementById('list').scrollTop += 600; true`); await sleep(300); }
  await sleep(800);
  const all = await evaluate(page, `({ slider: !document.querySelector('.length-filter').hidden,
    chip: [...document.querySelectorAll('.filter-chip')].some((c) => /Duration/.test(c.textContent)),
    asked: performance.getEntriesByType('resource').filter((e) => /get_vod_info/.test(e.name)).length,
    spinner: !document.querySelector('#media-filters .section-spinner').hidden })`);
  assert(!all.slider && !all.chip && !all.asked && !all.spinner, `under All: ${JSON.stringify(all)}`);
  // In another category the range keeps the scale it was chosen on: only
  // the films inside it show there, and their lengths alone made the track
  // as short as the range, the handles at both its ends.
  // Their lengths forgotten, as a category not opened before has none
  // (the mock gives a length in the list as well: that goes too, and the
  // filters' own memory of what they read).
  await evaluate(page, `(async () => { const { state, mediaFilters } = await import('./js/state.js'); state.lib.details.clear(); state.lib.movieAttempts.clear(); mediaFilters.facts = new WeakMap();
    for (const list of [state.rows, state.titleRows, state.lib.full?.movie || [], ...state.lib.byCategory.values()]) for (const item of list) { delete item.details; delete item.durationSec; } return true; })()`);
  await click(page, '#groups', 'Action');
  await sleep(1200);
  const elsewhere = await evaluate(page, `(() => { const [a, b] = document.querySelectorAll('.length-filter input'); return { from: +a.value, to: +b.value, min: +a.min, max: +b.max }; })()`);
  assert(elsewhere.to === middle && elsewhere.max > middle, `the range in another category: ${JSON.stringify(elsewhere)}`);
  // The films there whose lengths are not known yet are in the list, marked,
  // after any that fit: left out, they were never read and the list stayed
  // empty. Read as they show, those that do not fit drop out.
  assert(await evaluate(page, `document.querySelectorAll('#list .row').length > 0`), 'the list empty in a category whose lengths were not known');
  await waitFor(page, String.raw`(() => { const minutes = (text) => { const h = /(\d+)h/.exec(text), m = /(\d+) min/.exec(text); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); };
    const rows = [...document.querySelectorAll('#list .row')];
    return rows.length > 0 && rows.every((r) => !/length unknown/.test(r.textContent) && minutes(r.querySelector('.row-duration, .card-meta')?.textContent || '') > 0
      && minutes(r.querySelector('.row-duration, .card-meta')?.textContent || '') <= ${middle}); })()`, 'the lengths read and the films that fit left', 20000);
  if (process.env.KEPULI_LENGTH_SHOT) {
    const fs = await import('node:fs');
    const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(process.env.KEPULI_LENGTH_SHOT, Buffer.from(data, 'base64'));
  }
  // The chip takes the choice away again.
  await evaluate(page, `[...document.querySelectorAll('.filter-chip')].find((c) => /Duration/.test(c.textContent)).click()`);
  await waitFor(page, `![...document.querySelectorAll('.filter-chip')].some((c) => /Duration/.test(c.textContent))`, 'the length chip gone');
  // Under a finger: WebKit gives a handle no press of its own, so a drag
  // along the track moves the nearer handle (on an iPhone neither moved),
  // and both handles lie on the line (they stood 3 px above it there).
  // Chrome alone: Firefox's driver has no touch emulation.
  if (DEVTOOLS_PORT) {
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  try {
    await sleep(300);
    const finger = await evaluate(page, `(async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const field = document.querySelector('.length-filter'), pair = field.querySelector('.range-pair'), [a, b] = pair.querySelectorAll('input');
      if (field.hidden) return { hidden: true };
      const box = pair.getBoundingClientRect(), y = box.top + box.height / 2, line = parseFloat(getComputedStyle(pair, '::before').top) + 2;
      const fire = (type, x) => pair.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', clientX: box.left + box.width * x, clientY: y, button: 0 }));
      const seen = { coarse: matchMedia('(hover: none)').matches, was: [+a.value, +b.value], min: +a.min, max: +a.max,
        centres: [a, b].map((input) => { const r = input.getBoundingClientRect(); return Math.round((r.top + r.height / 2 - box.top - line) * 10) / 10; }), height: Math.round(a.getBoundingClientRect().height) };
      let changes = 0; for (const input of [a, b]) input.addEventListener('change', () => { changes += 1; });
      fire('pointerdown', 0.1); fire('pointermove', 0.3); seen.during = [+a.value, +b.value, changes]; fire('pointerup', 0.3);
      fire('pointerdown', 0.95); fire('pointermove', 0.7); fire('pointerup', 0.7);
      await pause(300);
      return { ...seen, now: [+a.value, +b.value], changes, text: field.querySelector('output').textContent }; })()`);
    assert(!finger.hidden && finger.coarse, `the slider under a finger: ${JSON.stringify(finger)}`);
    assert(finger.during[0] > finger.was[0] && finger.during[1] === finger.was[1] && finger.during[2] === 0, `a finger's drag from the track's start moves the lower handle, the list cut only when it lifts: ${JSON.stringify(finger)}`);
    assert(finger.now[0] === finger.during[0] && finger.now[1] < finger.was[1] && finger.now[0] <= finger.now[1] && finger.changes === 2 && /–/.test(finger.text), `the upper handle under a finger: ${JSON.stringify(finger)}`);
    assert(finger.centres.every((off) => Math.abs(off) <= 1) && finger.height >= 40, `the handles' boxes about the track's line under a finger: ${JSON.stringify(finger)}`);
    await evaluate(page, `[...document.querySelectorAll('.filter-chip')].find((c) => /Duration/.test(c.textContent)).click()`);
  } finally {
    await page.call('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {});
  }
  }
  // At rest, or out of sight where no lengths are known (the category above).
  await waitFor(page, `![...document.querySelectorAll('.filter-chip')].some((c) => /Duration/.test(c.textContent))
    && (document.querySelector('.length-filter').hidden || document.querySelector('.length-filter output').textContent === 'Any length')`, 'the slider back at rest');
  return { ok: true, detail: `${before.min}–${before.max} min known; up to ${middle} min left ${after.lengths.length} films (${after.count}), "${after.text}"; out of force and nothing read under All (${all.asked} requests); kept its scale in another category; the chip reset it` };
}

/**
 * The logo is the way back to the start: from a series page with a search
 * in it and the guide open, to the channels, the first country, the top
 * of the list, and the empty player's page — what was playing stopped, the
 * channel first under History; a film playing stopped too, its place
 * kept under Continue watching.
 */
export async function home(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await playFirstChannel(page);
  const playing = await evaluate(page, `document.getElementById('now-title')?.textContent || ''`);
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await click(page, '#groups', 'Nordic Noir');
  await click(page, '#list', 'Silent Fjord');
  await waitFor(page, `!document.getElementById('detail').hidden`, 'the series page');
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await sleep(300);
  await mouseClick(page, '#btn-home');
  await waitFor(page, `document.querySelector('#tabs [data-tab="live"]').getAttribute('aria-selected') === 'true' && document.getElementById('detail').hidden
    && !document.getElementById('main').classList.contains('guide') && document.getElementById('list').getAttribute('aria-busy') === 'false'`, 'the start');
  const at = await evaluate(page, `({ group: document.querySelector('#groups .group[aria-selected="true"] .group-name')?.textContent, query: document.getElementById('search').value,
    top: document.getElementById('list').scrollTop, playing: Boolean(document.getElementById('video').currentSrc && !document.getElementById('video').paused), title: document.getElementById('now-title')?.textContent || '',
    label: document.getElementById('btn-home').getAttribute('aria-label'), idle: !document.getElementById('idle-home').hidden,
    watched: [...document.querySelectorAll('.idle-channel-wrap:not([hidden]) .idle-name')].map((n) => n.textContent) })`);
  assert(at.group && !at.query && at.top === 0 && !at.playing && !at.title && at.idle && at.watched[0] === playing && at.label === 'Kepuli-TV, to the start page', `the start: ${JSON.stringify(at)}`);
  // The player's menu has nothing to offer with nothing playing (recording
  // is off here): its button is gone, where it used to offer to reload a
  // stream that was not there. With recordings to show it is there, and
  // they are the one thing in it.
  const menu = await evaluate(page, `(() => { const seen = (id) => document.getElementById(id).getClientRects().length > 0; const rec = document.getElementById('btn-recordings-menu'); const was = rec.hidden;
    rec.hidden = true; const without = seen('btn-more'); rec.hidden = false; const withRec = seen('btn-more');
    document.getElementById('more-pop').hidden = false; const items = [...document.querySelectorAll('#more-pop .popitem')].filter((i) => i.getClientRects().length).map((i) => i.id); document.getElementById('more-pop').hidden = true;
    rec.hidden = was; return { without, withRec, items }; })()`);
  assert(!menu.without && menu.withRec && menu.items.join() === 'btn-recordings-menu', `the player's menu on the start page: ${JSON.stringify(menu)}`);
  // Asked for where the list and the start page stand side by side, the
  // start page is in sight and the request is not kept: the viewer went
  // on to another country, and a window made narrow after that (a phone
  // turned upright) showed the start page in place of the list in use.
  const other = await evaluate(page, `(() => { const group = [...document.querySelectorAll('#groups .group')].find((g) => g.getAttribute('aria-selected') !== 'true' && g.querySelector('.group-name'));
    group.click(); return group.querySelector('.group-name').textContent; })()`);
  await waitFor(page, `document.querySelector('#groups .group[aria-selected="true"] .group-name')?.textContent === ${JSON.stringify(other)} && document.getElementById('list').getAttribute('aria-busy') === 'false'`, `the country ${other}`);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  const narrowed = await evaluate(page, `({ list: document.querySelector('.listcol').getClientRects().length > 0, rows: document.querySelectorAll('#list .row').length, panes: document.getElementById('main').className })`);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  assert(narrowed.list && narrowed.rows > 0 && !/compact-watch/.test(narrowed.panes), `made narrow after the logo and another country: ${JSON.stringify(narrowed)}`);

  // A film playing — not paused — stops as well, its place kept among what
  // is left halfway.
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
  await evaluate(page, `document.getElementById('video').currentTime = 45`);
  await sleep(1500);
  await mouseClick(page, '#btn-home');
  await waitFor(page, `!document.getElementById('overlay').hidden && !document.getElementById('idle-home').hidden`, 'the empty player\'s page');
  const idle = await evaluate(page, `({ title: document.getElementById('now-title').textContent, cards: [...document.querySelectorAll('.idle-card-wrap:not([hidden]) .idle-name')].map((n) => n.textContent),
    tab: document.querySelector('#tabs [aria-selected="true"]').dataset.tab, src: Boolean(document.getElementById('video').currentSrc && !document.getElementById('video').paused) })`);
  assert(!idle.title && idle.cards.some((c) => /Northern Lights/.test(c)) && idle.tab === 'live' && !idle.src, `the start without playback: ${JSON.stringify(idle)}`);
  // The ✕ on a card forgets where it was left, card by card; with none
  // left, the heading goes too.
  const cards = () => evaluate(page, `[...document.querySelectorAll('.idle-cards .idle-name')].map((n) => n.textContent)`);
  // With a mouse the ✕ waits for the hover; where the browser says there is
  // no hover (a touch screen, or headless Chrome on Linux) it always shows.
  const { shown, hover } = await evaluate(page, `(() => { const b = document.querySelector('.idle-forget');
    return { shown: b ? getComputedStyle(b).opacity : null, hover: matchMedia('(hover: hover)').matches }; })()`);
  assert(shown === (hover ? '0' : '1'), `the ✕ ${hover ? 'shows without hover' : 'is hidden where there is no hover'}: ${shown}`);
  // Under a finger the cross is red only while pressed: the hover a tap
  // leaves behind kept it red, and made the next card's red as that card
  // slid into the removed one's place. Chrome alone: Firefox's driver has
  // no touch emulation.
  if (DEVTOOLS_PORT) {
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'coarse' }, { name: 'hover', value: 'none' }] });
  const spot = await evaluate(page, `(() => { const r = document.querySelector('.idle-forget').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: spot.x, y: spot.y });
  await sleep(400);
  const left = await evaluate(page, `(() => { const b = document.querySelector('.idle-forget'); return { hover: b.matches(':hover'), none: matchMedia('(hover: none)').matches, active: b.matches(':active'), colour: getComputedStyle(b).backgroundColor }; })()`);
  await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 });
  await page.call('Emulation.setEmulatedMedia', { features: [] });
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: false });
  assert(left.none && left.hover && !/200, 40, 50/.test(left.colour), `the cross of a card under the hover a finger left: ${JSON.stringify(left)}`);
  }
  const points = () => evaluate(page, `chrome.storage.local.get(null).then((d) => Object.entries(d).filter(([k]) => k.startsWith('resume')).reduce((n, [, v]) => n + Object.keys(v || {}).length, 0))`);
  const pointsBefore = await points();
  // Two presses take a card off: the first turns the cross red and takes
  // nothing, so a finger that missed a cover removes no title.
  const cardsBefore = (await cards()).length;
  await evaluate(page, `document.querySelector('.idle-forget').click()`);
  await sleep(300);
  const once = { cards: (await cards()).length, armed: await evaluate(page, `document.querySelector('.idle-forget').classList.contains('armed')`), said: await evaluate(page, `document.querySelector('.idle-forget').title`) };
  assert(once.cards === cardsBefore && once.armed && /^Press again to remove/.test(once.said), `after one press of the cross: ${JSON.stringify(once)}`);
  for (let left = (await cards()).length; left > 0; left--) {
    await evaluate(page, `(() => { const b = document.querySelector('.idle-forget'); if (!b.classList.contains('armed')) b.click(); b.click(); })()`);
    await waitFor(page, `document.querySelectorAll('.idle-cards .idle-name').length === ${left - 1}`, 'the card taken off');
  }
  const after = { heading: await evaluate(page, `[...document.querySelectorAll('#idle-home h3')].map((h) => h.textContent)`), before: pointsBefore, points: await points() };
  assert(!after.heading.includes('Continue watching') && after.points <= after.before, `after taking every card off: ${JSON.stringify(after)}`);
  // A tile of History has the same cross at its right: one press takes
  // nothing, the second takes the channel out of the history.
  const tiles = () => evaluate(page, `[...document.querySelectorAll('.idle-channel-wrap .idle-name')].map((n) => n.textContent)`);
  // A second channel in the history first, so that the section outlasts the one taken out.
  await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const config = await import('./js/config.js');
    const other = state.rows.find((r) => r.k === 0 && !state.recents.some((x) => x.k === 0 && String(x.id) === String(r.id)));
    state.recents = await config.pushRecent(other); (await import('./js/languageui.js')).renderIdleOverlay(); return true; })()`);
  // The page is drawn again as its picks arrive: the press comes after that.
  await sleep(2000);
  const tilesBefore = await tiles();
  const stored = () => evaluate(page, `import('./js/state.js').then((m) => m.state.recents.length)`);
  const storedBefore = await stored();
  const pressed = await evaluate(page, `(() => { const cross = document.querySelector('.idle-channel-wrap .idle-forget'); cross.click();
    return { tiles: document.querySelectorAll('.idle-channel-wrap .idle-name').length, armed: cross.classList.contains('armed'), said: cross.title }; })()`);
  assert(tilesBefore.length > 0 && pressed.tiles === tilesBefore.length && pressed.armed && /^Press again to remove/.test(pressed.said), `after one press of a History tile's cross: ${JSON.stringify(pressed)}`);
  await evaluate(page, `document.querySelector('.idle-channel-wrap .idle-forget.armed').click()`);
  await waitFor(page, `![...document.querySelectorAll('.idle-channel-wrap .idle-name')].some((n) => n.textContent === ${JSON.stringify(tilesBefore[0])})`, 'the tile taken out of History');
  assert(await stored() === storedBefore - 1, `the history after a tile was taken out: ${await stored()} entries, ${storedBefore} before`);
  const said = await evaluate(page, `document.getElementById('toast').hidden ? null : document.getElementById('toast-text').textContent`);
  assert(said === `${tilesBefore[0]} removed from history`, `said after a tile was taken out of History: "${said}"`);
  // The History section turned off in Settings goes from the page at once, and comes back on.
  const headings = () => evaluate(page, `[...document.querySelectorAll('#idle-home h3')].map((h) => h.textContent)`);
  assert((await headings()).includes('History'), 'no History section to turn off');
  const toggleRecent = async () => {
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await evaluate(page, `document.getElementById('tab-general').click()`);
    await evaluate(page, `document.getElementById('f-home-recent').click()`);
    await evaluate(page, `document.getElementById('f-save').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings saved');
  };
  await toggleRecent();
  await waitFor(page, `![...document.querySelectorAll('#idle-home h3')].some((h) => h.textContent === 'History')`, 'the History section gone');
  await toggleRecent();
  await waitFor(page, `[...document.querySelectorAll('#idle-home h3')].some((h) => h.textContent === 'History')`, 'the History section back');
  // From the guide's column a tile is played where it lives: the guide gives way.
  await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
  await waitFor(page, `document.querySelector('main').classList.contains('guide') && !document.getElementById('idle-home').hidden`, 'the guide over the empty player\'s page');
  await evaluate(page, `document.querySelector('.idle-channel').click()`, { gesture: true });
  await waitFor(page, `!document.querySelector('main').classList.contains('guide') && location.hash.startsWith('#/live') && ${PLAYING}`, 'the channel played in its list', 40000);
  await mouseClick(page, '#btn-home');
  // And with no guide open: a channel chosen on the page from the films'
  // tab is played in the channels' list, its row the one chosen there.
  await evaluate(page, `(async () => { (await import('./js/tracksui.js')).leavePlayback(); document.querySelector('#tabs [data-tab="movie"]').click(); return true; })()`);
  await waitFor(page, `location.hash.startsWith('#/movie') && !document.getElementById('idle-home').hidden && document.querySelector('.idle-channel')`, 'the start page beside the films');
  const chosen = await evaluate(page, `(() => { const tile = document.querySelector('.idle-channel'); const name = tile.querySelector('.idle-name').textContent; tile.click(); return name; })()`, { gesture: true });
  await waitFor(page, `location.hash.startsWith('#/live') && ${PLAYING}`, 'the channel of the start page played in the channels\' list', 40000);
  const inList = await evaluate(page, `document.querySelector('#list .row.selected .row-name')?.textContent.trim() || null`);
  assert(inList === chosen, `a channel chosen on the start page: "${chosen}" plays, the list's chosen row is "${inList}"`);
  await mouseClick(page, '#btn-home');
  return { ok: true, detail: `from a series page and the guide to the channels of ${at.group}, the top of the list and the empty player's page, ${playing} stopped and first under History; a playing film stopped, under Continue watching, and taken off it with the ✕ until the heading went; History off and on again from Settings; from the guide's column a channel played in its own list` };
}

/**
 * Where the viewer was is where the player opens again, by two routes that
 * answer different questions.
 *
 * The address names this tab's place — the tab, the group, the topic and
 * the series drilled into — and is written as each list settles, so a
 * refresh comes back into it with the stored view deleted underneath.
 * The stored view names the place any tab last settled on, and it is what
 * the toolbar icon opens on once the tab itself has been closed.
 *
 * What the account no longer offers is dropped by either route rather than
 * restored onto an empty list, and a search is a detour rather than a
 * place: neither brings one back.
 */
export async function restore(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const active = () => evaluate(page, ACTIVE_GROUP);
  const topic = () => evaluate(page, `((document.querySelector('#subcats .chip.active .chip-main') || {}).textContent || '').trim().replace(/\\s*\\d+$/, '')`);
  const rows = () => evaluate(page, `document.querySelectorAll('#list .row').length`);
  const tab = () => evaluate(page, `document.querySelector('#tabs [aria-selected="true"]').dataset.tab`);
  const stored = () => evaluate(page, `(async () => (await chrome.storage.local.get('ui')).ui)()`);
  const store = (patch) => evaluate(page, `(async () => {
    const { ui } = await chrome.storage.local.get('ui');
    await chrome.storage.local.set({ ui: { ...ui, ...${JSON.stringify(patch)} } });
  })()`);
  const settled = async (what) => {
    await waitFor(page, CONNECTED, `the connection after the reload (${what})`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, `the restored list (${what})`);
  };
  // The toolbar icon after the tab has been closed: a fresh address, so
  // only the stored view can say where the player was.
  const reopen = async (what) => {
    await page.call('Page.navigate', { url: bare(target.url) });
    await settled(what);
  };
  // F5: the address stands, and it is the address the place comes back from.
  const refresh = async (what) => {
    await page.call('Page.reload');
    await settled(what);
  };
  const hash = () => evaluate(page, `location.hash`);
  const title = () => evaluate(page, `document.title`);
  const crumb = () => evaluate(page, `((document.querySelector('#crumbs span') || {}).textContent || '').trim()`);
  // Nothing of the stored view is left: what comes back after this came
  // back from the address.
  const forget = () => evaluate(page, `chrome.storage.local.remove('ui')`);

  // A group other than the one the player opens on, and a topic within it.
  await openLiveList(page, 1);
  await evaluate(page, `document.querySelectorAll('#groups .group')[3].click()`);
  await waitFor(page, `document.querySelectorAll('#subcats .chip').length > 1`, 'the topic bar');
  const group = await active();
  await evaluate(page, `document.querySelectorAll('#subcats .chip')[1].querySelector('.chip-main').click()`);
  await waitFor(page, `document.querySelectorAll('#subcats .chip')[1].classList.contains('active')`, 'the chosen topic');
  const chosen = await topic();
  const narrowed = await rows();
  assert(chosen && narrowed > 0, `no topic to restore: "${chosen}", ${narrowed} rows`);

  // The address names the place, and the tab's title says it in words.
  // The sidebar row carries the favourite star in its text; the name alone
  // is what the address and the title are made of.
  const groupName = group.replace(/^[^\p{L}\p{N}]+/u, '');
  const chosenHash = await hash();
  assert(chosenHash === `#/live/${encodeURIComponent(groupName)}/${chosenHash.split('/')[3]}` && chosenHash.split('/').length === 4,
    `the address does not name the topic: "${chosenHash}" for "${groupName}"`);
  assert(await title() === `Channels › ${groupName} › ${chosen} — Kepuli-TV`,
    `the title does not follow the path: "${await title()}"`);

  // A refresh keeps the address, and the address alone brings the place
  // back: the stored view is gone before the page reloads.
  await forget();
  await refresh('the address');
  assert(await hash() === chosenHash, `the address changed over the refresh: "${chosenHash}" → "${await hash()}"`);
  assert(await active() === group, `the address lost the group: "${group}" → "${await active()}"`);
  assert(await topic() === chosen, `the address lost the topic: "${chosen}" → "${await topic()}"`);
  assert(await rows() === narrowed, `the address restored a different list: ${narrowed} → ${await rows()} rows`);

  await reopen('group and topic');
  assert(await active() === group, `the group was not restored: "${group}" → "${await active()}"`);
  assert(await topic() === chosen, `the topic was not restored: "${chosen}" → "${await topic()}"`);
  assert(await rows() === narrowed, `the restored list differs: ${narrowed} → ${await rows()} rows`);

  // A search is a detour rather than a place: it empties the group while it
  // runs, and a reload during one returns to where the search started. The
  // address says so while the search is on screen — it is the group the
  // search took over from, not the whole list it is reading — and the title
  // says what is on screen, the search included.
  await evaluate(page, `(() => { const s = document.getElementById('search'); s.value = 'news'; s.dispatchEvent(new Event('input')); })()`);
  await waitFor(page, `${ACTIVE_GROUP}.startsWith('All') && document.querySelectorAll('#list .row').length > 0`, 'the search results', 15000);
  assert(await hash() === chosenHash, `a search took the address with it: "${chosenHash}" → "${await hash()}"`);
  assert(await title() === 'Channels › Search: news — Kepuli-TV', `the title does not name the search: "${await title()}"`);
  await refresh('a search in the address');
  assert(await active() === group, `a refresh during a search lost the group: "${group}" → "${await active()}"`);
  assert(await topic() === chosen, `a refresh during a search lost the topic: "${chosen}" → "${await topic()}"`);
  assert(await evaluate(page, `document.getElementById('search').value === ''`), 'the search itself came back with the group');

  await evaluate(page, `(() => { const s = document.getElementById('search'); s.value = 'news'; s.dispatchEvent(new Event('input')); })()`);
  await waitFor(page, `${ACTIVE_GROUP}.startsWith('All') && document.querySelectorAll('#list .row').length > 0`, 'the search results again', 15000);
  await reopen('a search');
  assert(await active() === group, `a search took the stored view with it: "${group}" → "${await active()}"`);
  assert(await topic() === chosen, `a search took the stored topic with it: "${chosen}" → "${await topic()}"`);

  // A topic the account no longer offers leaves the group standing.
  await store({ sub: 'no-such-category' });
  await reopen('an unknown topic');
  assert(await active() === group, `an unknown topic lost the group: "${group}" → "${await active()}"`);
  assert(await evaluate(page, `document.querySelectorAll('#subcats .chip')[0].classList.contains('active')`), 'an unknown topic was restored onto the topic bar');
  assert(await rows() > narrowed, `an unknown topic kept the list narrowed: ${await rows()} rows`);

  // Nor does an unknown group leave the list empty under a sidebar pointing
  // at nothing: the stored view is not tied to an account, and a provider
  // renames its categories.
  await store({ group: 'Atlantis', sub: null });
  await reopen('an unknown group');
  assert(await active() !== 'Atlantis', 'an unknown group was restored');
  assert(await rows() > 0, 'an unknown group left the list empty');

  // The tab and its own group, which is a second entry in the same store.
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the movie list');
  const movies = await active();
  await reopen('the tab');
  assert(await tab() === 'movie', `the tab was not restored: "${await tab()}"`);
  assert(await active() === movies, `the movie group was not restored: "${movies}" → "${await active()}"`);

  // A tab left for another keeps its group over a restart as well: Movies ›
  // Finland chosen, the channels opened, the player closed and opened
  // again, and Movies came back at its first country.
  await evaluate(page, `document.querySelectorAll('#groups .group')[2].click()`);
  await waitFor(page, `${ACTIVE_GROUP} !== ${JSON.stringify(movies)} && document.querySelectorAll('#list .row').length > 0`, 'another movie group');
  const otherMovies = await active();
  await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the channels');
  await sleep(500);
  await reopen('a tab left for another');
  assert(await tab() === 'live', `the channels were not the tab restored: "${await tab()}"`);
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the movie list after the restart');
  assert(await active() === otherMovies, `the movies' group was forgotten over a restart: "${otherMovies}" → "${await active()}"`);

  // A series is a place of its own, and the deepest one the list has: the
  // address carries it, and a refresh comes back into the episodes rather
  // than to the list they were opened from.
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the series list');
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`);
  await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 0`, 'the episodes');
  const series = await crumb();
  const episodes = await rows();
  assert(series && (await hash()).includes('?series='), `the address does not name the series: "${await hash()}"`);
  assert((await title()).startsWith(`Series › `) && (await title()).includes(series), `the title does not name the series: "${await title()}"`);
  await forget();
  await refresh('a series');
  await waitFor(page, `!document.getElementById('detail').hidden`, 'the restored episodes');
  assert(await crumb() === series, `the series was not restored: "${series}" → "${await crumb()}"`);
  assert(await rows() === episodes, `the restored episode list differs: ${episodes} → ${await rows()} rows`);

  // The back button leaves the series, and the address follows it out.
  await evaluate(page, `document.querySelector('#crumbs button').click()`);
  await waitFor(page, `document.getElementById('crumbs').hidden`, 'the list behind the series');
  assert(!(await hash()).includes('series='), `the address kept the series after the back button: "${await hash()}"`);

  // An address typed into the bar is a navigation like any other.
  await evaluate(page, `location.hash = '#/live/' + encodeURIComponent(${JSON.stringify(groupName)})`);
  await waitFor(page, `document.querySelector('#tabs [aria-selected="true"]').dataset.tab === 'live'`, 'the tab the address named');
  await waitFor(page, `${ACTIVE_GROUP} === ${JSON.stringify(group)}`, 'the group the address named');

  // A favourite category is a place of its own inside the favourites, and
  // the address carries it as well: a refresh comes back into the category
  // rather than to the collection's root.
  await openLiveList(page, 1);
  await waitFor(page, `document.querySelectorAll('#subcats .chip .chip-star').length > 0`, 'a topic to make a favourite');
  await evaluate(page, `document.querySelector('#subcats .chip .chip-star').click()`);
  await evaluate(page, `document.querySelector('#tabs [data-tab="fav"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the favourites');
  await evaluate(page, `document.querySelector('#list .row').click()`);
  await waitFor(page, `!document.getElementById('crumbs').hidden && document.querySelectorAll('#list .row').length > 0`, 'the category contents');
  const category = await crumb();
  const inside = await rows();
  assert((await hash()).startsWith('#/favorites?cat='), `the address does not name the category: "${await hash()}"`);
  await forget();
  await refresh('a favourite category');
  await waitFor(page, `!document.getElementById('crumbs').hidden`, 'the restored category');
  assert(await crumb() === category, `the category was not restored: "${category}" → "${await crumb()}"`);
  assert(await rows() === inside, `the restored category differs: ${inside} → ${await rows()} rows`);
  await evaluate(page, `document.querySelector('#crumbs button').click()`);
  await openLiveList(page, 1);

  // "All" is a choice too, and a costly one: it is the whole type rather
  // than a group of it. The address tells it apart from a group not yet
  // chosen, so a refresh comes back to the whole list rather than to the
  // first group the player would otherwise open on.
  await evaluate(page, `document.querySelector('#groups .group.all').click()`);
  await waitFor(page, `${ACTIVE_GROUP}.startsWith('All') && document.querySelectorAll('#list .row').length > 0`, 'the whole channel list', 20000);
  const all = await rows();
  assert(await hash() === '#/live/-', `All is not in the address: "${await hash()}"`);
  await forget();
  await refresh('All');
  assert((await active()).startsWith('All'), `All was not restored: "${await active()}"`);
  assert(await rows() === all, `the restored list differs: ${all} → ${await rows()} rows`);

  const ui = await stored();
  return { ok: true, detail: `address and title follow the path; refresh restores group, topic, series, favourite category and All without the stored view; a typed address navigates; stored view brings back group, topic, tab, drops a search, an unknown topic and an unknown group; stored ${JSON.stringify(ui)}` };
}

/**
 * Refresh brings in what the provider added to a list already opened this
 * session, in place; and the cache's expired rows go, read by their time
 * alone (js/db.js, cachePurge), while a prefix read takes only its own.
 */
export async function refresh(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const names = () => evaluate(page, `[...document.querySelectorAll('#list .row')].map((r) => r.textContent)`);
  await openLiveList(page, 1);
  await evaluate(page, `[...document.querySelectorAll('#groups .group')].find((g) => g.textContent.includes('Finland')).click()`);
  await waitFor(page, `${ACTIVE_GROUP}.includes('Finland') && document.querySelectorAll('#list .row').length > 1`, 'Finland');
  const before = await names();
  assert(!before.some((n) => n.includes('Aurora Newcomer')), 'the new channel is there before it was added');
  // Another group and back: Finland's list is the one kept from earlier.
  await evaluate(page, `[...document.querySelectorAll('#groups .group')].find((g) => g.textContent.includes('Sweden')).click()`);
  await waitFor(page, `${ACTIVE_GROUP}.includes('Sweden')`, 'Sweden');
  await evaluate(page, `[...document.querySelectorAll('#groups .group')].find((g) => g.textContent.includes('Finland')).click()`);
  await waitFor(page, `${ACTIVE_GROUP}.includes('Finland') && document.querySelectorAll('#list .row').length > 1`, 'Finland again');
  process.env.KEPULI_MOCK_EXTRA_CHANNEL = '1';
  try {
    await evaluate(page, `document.getElementById('btn-refresh').click()`);
    await waitFor(page, `[...document.querySelectorAll('#list .row')].some((r) => r.textContent.includes('Aurora Newcomer'))`, 'the new channel after Refresh', 15000);
  } finally {
    process.env.KEPULI_MOCK_EXTRA_CHANNEL = '';
  }
  assert((await evaluate(page, ACTIVE_GROUP)).includes('Finland'), 'Refresh left the group');

  const purge = await evaluate(page, `(async () => {
    const db = await import('/js/db.js');
    const day = 24 * 3600e3, now = Date.now();
    const raw = await new Promise((resolve, reject) => { const r = indexedDB.open('kepuli-tv'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
    await new Promise((resolve) => { const t = raw.transaction('cache', 'readwrite'); const s = t.objectStore('cache');
      s.put({ value: 1, at: now - 8 * day }, 'x|vod:v2:old'); s.put({ value: 2, at: now - day }, 'x|vod:v2:new');
      s.put({ value: 3, at: now - 2 * day }, 'probe:h:movie:1.mkv'); s.put({ value: 4, at: now - 30 * day }, 'other');
      t.oncomplete = resolve; });
    raw.close();
    const ttl = (key) => (key.startsWith('probe:') ? 90 * day : key.includes('|vod:') ? 7 * day : null);
    const deleted = await db.cachePurge(ttl);
    const keys = await db.cacheSummary();
    const probes = (await db.cacheGetAll('probe:')).map(([k]) => k);
    return { deleted, old: keys.includes('x|vod:v2:old'), kept: ['x|vod:v2:new', 'probe:h:movie:1.mkv', 'other'].every((k) => keys.includes(k)), probes };
  })()`);
  assert(purge.deleted === 1 && !purge.old && purge.kept, `the purge: ${JSON.stringify(purge)}`);
  assert(JSON.stringify(purge.probes) === '["probe:h:movie:1.mkv"]', `the prefix read: ${JSON.stringify(purge.probes)}`);
  return { ok: true, detail: `Refresh showed the added channel in Finland's list opened earlier (${before.length} rows before); the purge deleted the one expired row and the prefix read took only the probe` };
}

/**
 * A reload whose address names a series opens it — unless the viewer has
 * gone somewhere else while the list underneath was on its way.
 */
export async function restorenav(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const id = await evaluate(page, `fetch('http://127.0.0.1:${MOCK_PORT}/player_api.php?username=demo&password=demo&action=get_series').then((r) => r.json()).then((l) => String(l[0].series_id))`);
  process.env.KEPULI_MOCK_SLOW_LIST = '5000';
  try {
    await evaluate(page, `history.replaceState(null, '', '#/series/-?series=${id}')`);
    await page.call('Page.reload');
    await sleep(1000);
    await waitFor(page, `document.querySelectorAll('#groups .group').length > 1 && document.querySelector('#tabs [aria-selected="true"]')?.dataset.tab === 'series'`, 'the series sidebar');
    // A group chosen while the whole list is still coming.
    const chosen = await evaluate(page, `(() => { const g = [...document.querySelectorAll('#groups .group')].find((n) => !/^All/.test(n.textContent.trim())); g.click(); return g.textContent.trim().replace(/\s*\d+$/, ''); })()`);
    await sleep(7000);
    const at = await evaluate(page, `({ hash: location.hash, crumb: ((document.querySelector('#crumbs span') || {}).textContent || '').trim(), group: ${ACTIVE_GROUP}, rows: document.querySelectorAll('#list .row').length })`);
    assert(!at.hash.includes('series=') && !at.crumb && at.group === chosen && at.rows > 0, `the restore went over the viewer's choice: ${JSON.stringify({ chosen, ...at })}`);
    return { ok: true, detail: `group ${chosen} chosen during the restore stayed, the series ${id} was not opened over it (${at.hash})` };
  } finally {
    process.env.KEPULI_MOCK_SLOW_LIST = '';
  }
}

/** Covers and catalogue metadata use the same DOM in both browsers. */
export async function catalogUi(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `document.querySelector('[data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1 && document.getElementById('list-progress').hidden`, 'movie rows');
  // Covers first: the duration reaches the line under a cover as it does a row.
  await waitFor(page, `document.querySelector('#list.covers .row.card') && [...document.querySelectorAll('#list .card-meta')].some((n) => /\\d+ ?min|\\dh/.test(n.textContent))`, 'movie duration on a cover');
  // An arrow moves the cursor and keeps the covers: each was built again as
  // a new image, hidden until it loaded, and the grid blinked at every press.
  await evaluate(page, `(() => { document.getElementById('list').focus(); for (const img of document.querySelectorAll('#list .card-poster')) img.dataset.kept = '1'; return true; })()`);
  await pressKey(page, 'ArrowRight', 'ArrowRight', 39);
  await pressKey(page, 'ArrowRight', 'ArrowRight', 39);
  await sleep(300);
  const arrows = await evaluate(page, `(() => { const imgs = [...document.querySelectorAll('#list .card-poster')];
    return { imgs: imgs.length, kept: imgs.filter((i) => i.dataset.kept).length, cursor: [...document.querySelectorAll('#list .row')].findIndex((r) => r.classList.contains('selected')) }; })()`);
  assert(arrows.imgs > 0 && arrows.kept === arrows.imgs && arrows.cursor >= 1, `the covers after two arrows: ${JSON.stringify(arrows)}`);
  await evaluate(page, `document.querySelector('.view-toggle button[aria-pressed="false"]').click()`);
  await waitFor(page, `!document.getElementById('list').classList.contains('covers') && document.querySelector('#list .row-duration')`, 'movie duration metadata');
  assert(await evaluate(page, `!document.getElementById('media-filters').hidden && document.getElementById('channel-filters').hidden`), 'the films\' filters in place of the channels\' tools');
  // Settings ends the bar, or the hamburger does where the bar does not fit
  // on one row: which depends on the fonts' widths, and the Linux runner's
  // differ from this machine's.
  const lastButton = await evaluate(page, `[...document.querySelector('.topbar-end').children].filter((c) => getComputedStyle(c).display !== 'none').at(-1)?.id`);
  assert(lastButton === 'btn-settings' || lastButton === 'btn-topmenu', `the top bar ends with ${lastButton}, not Settings or its menu`);
  const apply = (key,value) => evaluate(page, `(() => {const f=document.querySelector('#media-filters [name="${key}"]');f.value=${JSON.stringify(value)};f.dispatchEvent(new Event('change'));})()`);
  await apply('rating','8');
  await waitFor(page, `document.getElementById('list-progress').hidden && document.querySelectorAll('#list .row').length > 0`, 'rating filter');
  assert(await evaluate(page, String.raw`[...document.querySelectorAll('#list .row-sub')].every(n => Number(n.textContent.match(/★\s*([\d.]+)/)?.[1]) >= 8)`), 'low rating leaked into filtered movies');
  // The order is the list's foot's, not one of the filters: Reset leaves it.
  assert(await evaluate(page, `!document.querySelector('#media-filters [name="sort"]')`), 'an order among the filters');
  await evaluate(page, ORDER_PICK('rating'));
  await waitFor(page, `chrome.storage.local.get('settings').then((s) => s.settings.movieSort === 'rating') && document.getElementById('list-order')?.value === 'rating'`, 'the rating order');
  await sleep(400);
  const values = await evaluate(page, String.raw`[...document.querySelectorAll('#list .row-sub')].map(n=>Number(n.textContent.match(/★\s*([\d.]+)/)?.[1]))`);
  assert(values.every((v,i)=>!i || values[i-1]>=v), 'rating sort order');
  // Reset is with the chips of what is in force.
  await evaluate(page, `document.querySelector('#active-media-filters .media-filter-reset').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'filter reset');
  assert(await evaluate(page, `chrome.storage.local.get('settings').then((s) => s.settings.movieSort === 'rating' && document.getElementById('list-order')?.value === 'rating')`), 'Reset took the order with it');
  await evaluate(page, ORDER_PICK('az'));
  await waitFor(page, `chrome.storage.local.get('settings').then((s) => s.settings.movieSort === 'az') && document.getElementById('list-order')?.value === 'az'`, 'the name order again');
  await sleep(400);
  await evaluate(page, `document.querySelector('#list .row').click()`, {gesture:true});
  await waitFor(page, PLAYING, 'native movie playback');
  // The IMDb link is in the ☰ menu while the film plays, and under the
  // details' credits as a series' page has it.
  await waitFor(page, `!document.getElementById('more-imdb').hidden && document.querySelector('#infostrip .playback-facts')`, 'movie facts and the menu\'s IMDb item');
  assert(await evaluate(page, `document.getElementById('more-imdb').href.startsWith('https://www.imdb.com/')
    && [...document.querySelectorAll('#infostrip .title-links a')].some((a) => a.href.startsWith('https://www.imdb.com/'))`), 'IMDb link in the menu and under the details');
  await playEpisode(page);
  await waitFor(page, `document.querySelector('#detail .detail-cover.loaded:not(:disabled)')`, 'series cover');
  await evaluate(page, `document.querySelector('#detail .detail-cover').click()`);
  await waitFor(page, `document.querySelector('.poster-dialog[open] img')`, 'expanded cover');
  await checkModal(page, '.poster-dialog', 'poster');
  await evaluate(page, `document.querySelector('.poster-close').click()`);
  assert(await evaluate(page, `!document.querySelector('.poster-dialog[open]')`), 'cover did not close');
  await evaluate(page, `document.querySelector('[data-tab="recent"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length >= 2`, 'movie and episode history');
  // Exercise actual image loading and error handling without a remote provider.
  await evaluate(page, `import('./js/poster.js').then(({poster})=>{
    const host=document.createElement('div');host.id='cover-check';document.body.append(host);
    host.append(poster('row-logo','', 'channel'),poster('row-logo','data:image/png;base64,bm90aW1hZ2U=', 'channel'));
  })`);
  await waitFor(page, `!document.querySelector('#cover-check img')`, 'failed image fallback');
  assert(await evaluate(page, `[...document.querySelectorAll('#cover-check svg')].every(svg=>getComputedStyle(svg).visibility==='visible')`), 'channel placeholder hidden');
  await evaluate(page, `document.getElementById('cover-check').remove()`);
  await openLiveList(page);
  assert(await evaluate(page, `!document.getElementById('channel-filters').hidden && document.getElementById('media-filters').hidden`), 'channel navigation');
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'guide entry');
  await mouseClick(page, '#epg-close');
  assert(await evaluate(page, `!document.getElementById('main').classList.contains('guide') && document.activeElement.id==='btn-guide'`), 'guide return and focus');
  return {ok:true,detail:'movie duration, rating filter/sort/reset, native playback, IMDb/facts, series cover expansion, history, failed/missing logo fallback and guide return'};
}

/* ----------------------------------------------------------- viewing aids */

/**
 * The picks on the empty player's page (js/picks.js): from the favourite
 * and recently watched channels' programme data, a programme watched before
 * first and said so, one on now with its progress, and a click on a later
 * one setting its reminder.
 */
export async function picks(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const key = `http://127.0.0.1:${MOCK_PORT}/demo`;
  const ch = (id, n, epg) => ({ id: String(id), k: 0, n, epgId: epg, logo: `http://127.0.0.1:${MOCK_PORT}/img/logo/${id}.svg` });
  // What Aurora News 24 shows next, so that it can be "watched before".
  const next = await evaluate(page, `fetch('http://127.0.0.1:${MOCK_PORT}/player_api.php?username=demo&password=demo&action=get_short_epg&stream_id=1002&limit=3').then((r) => r.json()).then((d) => (d.epg_listings || []).map((p) => decodeURIComponent(escape(atob(p.title)))))`);
  const later = next.find((title, i) => i > 0);
  const interests = { [later.toLowerCase().replace(/\s*[·:]\s*episode.*$/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()]: { t: later, n: 2, at: Date.now() - 86400e3 } };
  await evaluate(page, `chrome.storage.local.set({ ui: { tab: 'live' }, ${JSON.stringify('favorites:' + key)}: [${JSON.stringify(ch(1000, 'Aurora One', 'auroraone.demo'))}, ${JSON.stringify(ch(1002, 'Aurora News 24', 'auroranews24.demo'))}], ${JSON.stringify('recents:' + key)}: [${JSON.stringify({ ...ch(1002, 'Aurora News 24', 'auroranews24.demo'), watchedAt: Date.now() - 3600e3 })}], ${JSON.stringify('interests:' + key)}: ${JSON.stringify(interests)} })`);
  // The page's clock (js/testclock.js) two minutes into the programme Aurora
  // One shows at the mock's now, so that a programme on now has the ten
  // minutes left a pick needs whatever the time of the run: near the end of
  // a programme, this failed.
  const onNow = await evaluate(page, `fetch('http://127.0.0.1:${MOCK_PORT}/player_api.php?username=demo&password=demo&action=get_short_epg&stream_id=1000&limit=1').then((r) => r.json()).then((d) => Number(d.epg_listings[0].start_timestamp) * 1000)`);
  const pageNow = Math.max(onNow + 2 * 60e3, MOCK_T0 - 15 * 60e3);
  await page.call('Page.navigate', { url: `${bare(target.url)}?testnow=${pageNow}` });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection');
  await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
  await waitFor(page, `document.querySelectorAll('.idle-pick:not([hidden])').length >= 2`, 'the picks', 20000);
  const cards = await evaluate(page, `[...document.querySelectorAll('.idle-pick:not([hidden])')].map((c) => ({ text: c.innerText.replace(/\\n/g, ' | '), on: c.classList.contains('on') }))`);
  assert(cards[0].text.includes(later.replace(/\s*[·:].*$/, '')) && /Watched before/.test(cards[0].text), `the first pick is not the one watched before: ${JSON.stringify(cards)}`);
  assert(cards.some((c) => c.on && /On now/.test(c.text)), `no pick on now: ${JSON.stringify(cards)}`);
  await evaluate(page, `document.querySelector('.idle-pick:not(.on)').click()`, { gesture: true });
  // A first reminder asks for notifications, as the reminders scenario
  // does: nothing went full screen in the CI's Chrome after this one
  // either, once the two new scenarios before it had moved it into the
  // part that remote and appturn are in (2026-11-29).
  runner.newWindowAfter = true;
  await waitFor(page, `document.querySelectorAll('.idle-pick.reminded').length === 1`, 'the reminder from a pick');
  // The card is marked as soon as the click lands; the stored list follows a
  // moment later, which on the CI runner was after a single look.
  const stored = `chrome.storage.local.get(${JSON.stringify('reminders:' + key)}).then((d) => (Object.values(d)[0] || []).length)`;
  await waitFor(page, `${stored}.then((n) => n === 1)`, 'the reminder stored', 10000).catch(() => {});
  const reminders = await evaluate(page, stored);
  assert(reminders === 1, `the reminder was not stored: ${reminders}`);
  // "Your channels" are the favourite ones: with none starred the page
  // offers no picks, though channels have been watched.
  const unstarred = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const kept = new Map(state.favorites);
    for (const [key, item] of kept) if (item.k === 0) state.favorites.delete(key);
    (await import('./js/languageui.js')).renderIdleOverlay();
    const out = { picks: document.querySelectorAll('#idle-home .idle-pick').length, watched: state.recents.filter((r) => r.k === 0).length };
    for (const [key, item] of kept) state.favorites.set(key, item);
    (await import('./js/languageui.js')).renderIdleOverlay();
    return out; })()`);
  assert(unstarred.picks === 0 && unstarred.watched > 0, `with no favourite channel the page shows ${unstarred.picks} picks (${unstarred.watched} channels watched)`);
  return { ok: true, detail: `${cards.length} picks, "${cards[0].text}" first; one on now; a click on a later one set its reminder; none without a favourite channel` };
}

/**
 * The first country a new account's channels open at follows the browser's
 * languages (js/name.js homeGroup): Swedish opens Sweden, Swedish in
 * Finland opens Finland (the region before the language), and British
 * English, which says nothing about where the reader is, leaves the first
 * of the sidebar (Canada, the mock's countries being in alphabetical order). The
 * browser's languages are set through the Accept-Language override, which
 * navigator.languages follows.
 */
export async function homecountry(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const { userAgent } = await page.call('Browser.getVersion');
  // The suite's settings fix the interface to English; lang names it for a
  // step, 'auto' being what a viewer who never opened Settings has.
  const firstOpen = async (languages, lang = 'en') => {
    await page.call('Network.setUserAgentOverride', { userAgent, acceptLanguage: languages });
    await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => chrome.storage.local.set({ settings: { ...settings, lang: ${JSON.stringify(lang)} }, config: ${JSON.stringify(XTREAM_ACCOUNT)}, accounts: ${JSON.stringify([XTREAM_ACCOUNT])}, ui: { tab: 'live' } }))`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'the channel rows');
    return evaluate(page, `({ langs: navigator.languages.join(','), group: ${ACTIVE_GROUP} })`);
  };
  try {
    const sv = await firstOpen('sv-SE,sv');
    assert(sv.langs.startsWith('sv') && sv.group.endsWith('Sweden'), `Swedish (${sv.langs}) opened ${sv.group}`);
    // Swedish in Finland: the region the browser names wins over the
    // language's country, although the interface (left on automatic) speaks
    // Swedish. Putting that derived language first opened Sweden.
    const svFi = await firstOpen('sv-FI,sv', 'auto');
    assert(svFi.langs.startsWith('sv-FI') && svFi.group.endsWith('Finland'), `Swedish in Finland (${svFi.langs}) opened ${svFi.group}`);
    const gb = await firstOpen('en-GB,en');
    assert(gb.group.endsWith('Canada'), `British English (${gb.langs}) opened ${gb.group}, not the first of the sidebar`);
    return { ok: true, detail: `${sv.langs} opened ${sv.group}; ${svFi.langs} opened ${svFi.group}; ${gb.langs} opened ${gb.group}` };
  } finally {
    await page.call('Network.setUserAgentOverride', { userAgent, acceptLanguage: '' }).catch(() => {});
    await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => chrome.storage.local.set({ settings: { ...settings, lang: 'en' } }))`).catch(() => {});
  }
}

/**
 * The films' categories chosen from the bar under the sidebar: the dialog
 * in its own words, the sidebar and All down to the two ticked, kept over
 * a reload; the series and the channels untouched.
 */
export async function categories(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const side = () => evaluate(page, `({ groups: [...document.querySelectorAll('#groups .group')].map((g) => g.dataset.id ?? g.textContent.trim()), foot: document.getElementById('btn-countries-text').textContent })`);
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await waitFor(page, `document.querySelectorAll('#groups .group').length > 3 && !document.getElementById('btn-countries').hidden`, 'the film categories');
    await evaluate(page, `document.getElementById('btn-countries').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('countries').open`, 'the dialog');
    const words = await evaluate(page, `[document.getElementById('countries-title').textContent, ...[...document.querySelectorAll('.choice-mode span')].map((s) => s.textContent)].join('|')`);
    assert(words === 'Filter categories|All categories|Favourite categories only|Categories I choose', `the dialog speaks of countries: ${words}`);
    await evaluate(page, `[...document.querySelectorAll('#countries-list .choice-row')].filter((r) => ['Drama', 'Nordic'].includes(r.dataset.name)).forEach((r) => r.querySelector('input').click())`);
    await evaluate(page, `document.getElementById('countries-save').click()`);
    await waitFor(page, `!document.getElementById('countries').open && document.querySelectorAll('#groups .group').length === 3`, 'the sidebar down to the two');
    const after = await side();
    assert(after.foot === 'Categories: 2/8', `the bar says ${after.foot}`);
    await page.call('Page.reload');
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection after the reload');
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await waitFor(page, `document.querySelectorAll('#groups .group').length === 3`, 'the choice kept over a reload');
    await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
    await waitFor(page, `document.querySelectorAll('#groups .group').length > 3 && document.getElementById('btn-countries-text').textContent === 'Filter categories'`, 'the series untouched');
    return { ok: true, detail: `Drama and Nordic ticked: the sidebar ${JSON.stringify(after.groups)}, "${after.foot}", kept over a reload; the series untouched` };
  } finally {
    await evaluate(page, `chrome.storage.local.get(null).then((d) => Promise.all(Object.keys(d).filter((k) => k.startsWith('channels')).map((k) => chrome.storage.local.set({ [k]: { ...d[k], movieCategories: [], seriesCategories: [] } }))))`).catch(() => {});
  }
}

/**
 * The sidebar's chosen row is in sight when its tab is come back to. The
 * strip is one box for every tab and kept the scroll of the tab that was
 * open: with a country chosen far down the channels' list, a visit to the
 * films brought the channels back with the strip at its top and the chosen
 * country below the edge. The strip is made short here so that the mock's
 * few groups scroll.
 */
export async function chosengroup(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const chosen = `document.querySelector('#groups [aria-selected="true"]')`;
  const seen = () => evaluate(page, `(() => { const box = document.getElementById('groups').getBoundingClientRect(); const row = ${chosen}; const at = row.getBoundingClientRect(); return { name: row.textContent.trim(), inSight: at.top >= box.top - 1 && at.bottom <= box.bottom + 1, scroll: Math.round(document.getElementById('groups').scrollTop) }; })()`);
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
    await waitFor(page, `document.querySelectorAll('#groups .group').length > 3`, 'the countries');
    await evaluate(page, `(() => { const g = document.getElementById('groups'); g.style.flex = 'none'; g.style.height = '90px'; })()`);
    await evaluate(page, `[...document.querySelectorAll('#groups .group')].at(-1).click()`);
    await waitFor(page, `[...document.querySelectorAll('#groups .group')].at(-1).getAttribute('aria-selected') === 'true'`, 'the last country chosen');
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await waitFor(page, `document.getElementById('groups').getAttribute('aria-label') === 'Genres' || document.querySelector('#tabs [data-tab="movie"]').getAttribute('aria-selected') === 'true'`, 'the films');
    await sleep(300);
    await evaluate(page, `document.getElementById('groups').scrollTop = 0`);
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
    await waitFor(page, `document.querySelector('#tabs [data-tab="live"]').getAttribute('aria-selected') === 'true' && ${chosen} && ${chosen} === [...document.querySelectorAll('#groups .group')].at(-1)`, 'the channels with their country chosen');
    const back = await seen();
    assert(back.inSight, `back on the channels the chosen "${back.name}" is out of sight (the strip scrolled to ${back.scroll})`);
    return { ok: true, detail: `"${back.name}" chosen at the foot of the countries, the films visited with the strip at its top: back on the channels it is in sight (the strip at ${back.scroll})` };
  } finally {
    await evaluate(page, `(() => { const g = document.getElementById('groups'); g.style.flex = ''; g.style.height = ''; })()`).catch(() => {});
  }
}

export async function filterfolds(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const fold = (id) => evaluate(page, `(() => { const d = document.getElementById(${JSON.stringify(id)}); return { open: d.open, label: d.querySelector('.section-label').textContent, count: d.querySelector('.section-count').textContent }; })()`);
  await openLiveList(page, 3);
  // While a country's channels load, the fold is not there: it said "0 / 0"
  // with a favourites switch over a list that had not come yet.
  const loading = await evaluate(page, `(async () => { const { beginListLoad } = await import('./js/state.js'); beginListLoad();
    return document.getElementById('channel-filters').hidden; })()`);
  assert(loading, '"Filter channels" in sight while the channels were loading');
  await click(page, '#groups', 'Finland');
  await waitFor(page, `document.querySelectorAll('#subcats .chip-main').length > 2`, 'the topics');
  const channels = await fold('channel-filters');
  const [all, every] = channels.count.split(' / ');
  assert(channels.open && channels.label === 'Filter channels' && /^\d+ \/ \d+$/.test(channels.count) && all === every,
    `"Filter channels" at first: ${JSON.stringify(channels)}`);
  // Enter on the fold's heading folds it and does nothing else: it used to
  // open the row under the list's cursor as well, and on the channel that
  // played that connected its stream again.
  const said = `({ open: document.getElementById('channel-filters').open, now: document.getElementById('now-title').textContent, src: document.getElementById('video').currentSrc || document.getElementById('video').src })`;
  const rowsThere = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); state.cursor = 0; document.querySelector('#channel-filters summary').focus(); return state.rows.length; })()`);
  assert(rowsThere > 0, 'no row for the cursor to stand on');
  const heading = await evaluate(page, said);
  // With its text, as the fold answers to the key's character.
  await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await sleep(2000);
  const folded = await evaluate(page, said);
  assert(folded.open !== heading.open, `Enter on "Filter channels" left the fold ${folded.open ? 'open' : 'closed'}`);
  assert(folded.now === heading.now && folded.src === heading.src, `Enter on "Filter channels" opened the row under the cursor: "${folded.now}"`);
  await evaluate(page, `(() => { document.getElementById('channel-filters').open = ${heading.open}; document.activeElement.blur(); })()`);
  await evaluate(page, `[...document.querySelectorAll('#subcats .chip-main')][1].click()`);
  await sleep(500);
  const topic = await fold('channel-filters');
  const [shown, total] = topic.count.split(' / ');
  assert(topic.label === 'Filter channels •' && Number(shown) < Number(total) && total === every, `"Filter channels" with a topic: ${JSON.stringify(topic)}`);
  // The topic is a chip under the fold, in sight with the fold closed, and
  // its × takes it away.
  const chip = await evaluate(page, `(() => { const host = document.getElementById('active-channel-filters'); return { shown: !host.hidden, text: host.querySelector('.filter-chip')?.textContent.trim(),
    topic: document.querySelector('#subcats .chip.active .chip-main')?.firstChild?.textContent.trim() }; })()`);
  assert(chip.shown && chip.text === chip.topic, `the topic's chip: ${JSON.stringify(chip)}`);
  await evaluate(page, `document.querySelector('#active-channel-filters .filter-chip').click()`);
  await waitFor(page, `document.getElementById('active-channel-filters').hidden && document.getElementById('channel-filters-label').textContent === 'Filter channels'`, 'the chip taking the topic away');
  // "Show only favourites" at the fold's foot: the starred channel alone,
  // the dot, its chip and Reset; a star taken away empties the list at
  // once, and Reset brings every channel back.
  const starredName = await evaluate(page, `(() => { const row = document.querySelectorAll('#list .row')[1]; row.querySelector('.row-star').click(); return row.querySelector('.row-name').textContent.trim(); })()`, { gesture: true });
  await evaluate(page, `document.getElementById('channel-favs').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length === 1`, 'the favourite channel alone');
  const favs = await evaluate(page, `({ name: document.querySelector('#list .row .row-name').textContent.trim(), label: document.getElementById('channel-filters-label').textContent,
    chips: [...document.querySelectorAll('#active-channel-filters button')].map((b) => b.textContent) })`);
  assert(favs.name === starredName && favs.label === 'Filter channels •' && favs.chips.join() === 'Show only favourites,Reset', `only the favourite channels: ${JSON.stringify({ starredName, favs })}`);
  await evaluate(page, `document.querySelector('#list .row .row-star').click()`, { gesture: true });
  await waitFor(page, `document.querySelectorAll('#list .row').length === 0`, 'the unstarred channel gone at once');
  // None left: the list says so as the films' filters do, with Reset.
  const emptied = await evaluate(page, `({ said: document.querySelector('#list .empty strong')?.textContent, reset: document.querySelector('#list .empty .primary')?.textContent })`);
  assert(emptied.said === 'No favourite channels here' && emptied.reset === 'Reset', `no favourite channel left: ${JSON.stringify(emptied)}`);
  await evaluate(page, `document.querySelector('#active-channel-filters .media-filter-reset').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1 && document.getElementById('active-channel-filters').hidden && !document.getElementById('channel-favs').checked`, 'every channel back after Reset');
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `!document.getElementById('media-filters').hidden && document.querySelector('#media-filters .section-count')?.textContent`, 'the films');
  const films = await fold('media-filters');
  assert(films.open && films.label === 'Filter movies' && /^\d+ \/ \d+$/.test(films.count), `"Filter movies" at first: ${JSON.stringify(films)}`);
  // Each fold is named for what its view lists: it was "Filter titles"
  // over the films and the series alike, beside "Filter channels".
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await waitFor(page, `document.querySelector('#media-filters .section-label')?.textContent === 'Filter series'`, '"Filter series" over the series');
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelector('#media-filters .section-label')?.textContent === 'Filter movies'`, '"Filter movies" again');
  // The choices outlast a reload: a rating and "Show only favourites" for
  // the films, "Show only favourites" for the channels.
  await evaluate(page, `(() => { const f = document.querySelector('#media-filters [name="rating"]'); f.value = '7'; f.dispatchEvent(new Event('change')); document.querySelector('#media-filters .media-filter-favs input').click(); document.getElementById('channel-favs').click(); return true; })()`);
  await sleep(600);
  await page.call('Page.reload');
  await sleep(1500);
  await waitFor(page, `document.querySelectorAll('#groups .group').length > 1 && document.getElementById('list-progress').hidden`, 'the player again', 20000);
  const ui = await evaluate(page, `chrome.storage.local.get('ui').then(({ ui }) => ({ channels: ui.channelFavsOnly, rating: ui.mediaFilters?.movie?.rating, favs: ui.mediaFilters?.movie?.favs }))`);
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `!document.getElementById('media-filters').hidden && document.querySelector('#media-filters .section-count')?.textContent`, 'the films again');
  const after = await evaluate(page, `({ rating: document.querySelector('#media-filters [name="rating"]').value, favs: document.querySelector('#media-filters .media-filter-favs input').checked,
    chips: [...document.querySelectorAll('#active-media-filters .filter-chip')].length, channels: document.getElementById('channel-favs').checked })`);
  assert(ui.channels === true && ui.rating === '7' && ui.favs === '1' && after.rating === '7' && after.favs && after.chips === 2 && after.channels, `the filters after a reload: ${JSON.stringify({ ui, after })}`);
  await evaluate(page, `document.querySelector('#active-media-filters .media-filter-reset').click()`);
  // The logo starts afresh: the channels' "Show only favourites" goes too,
  // and the list with it, also from the channels of the same country,
  // where nothing else asks for the list to be drawn again.
  await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
  await waitFor(page, `document.getElementById('channel-favs').checked && !document.getElementById('active-channel-filters').hidden`, 'the channels narrowed to the favourites');
  // The topics' bar in the fold keeps no ceiling from its own place: after
  // a reload one did, as an inline style that beat the fold's stylesheet,
  // and a long country's chips ran under "Show only favourites".
  const bar = await evaluate(page, `(() => { const bar = document.getElementById('subcats'); const last = [...bar.querySelectorAll('.chip')].at(-1);
    return { inFold: Boolean(bar.closest('#channel-filters')), maxHeight: bar.style.maxHeight, lastChip: last && Math.round(last.getBoundingClientRect().bottom),
      footer: Math.round(document.querySelector('#channel-filters .media-filter-footer').getBoundingClientRect().top) }; })()`);
  assert(bar.inFold && !bar.maxHeight && bar.lastChip <= bar.footer, `the topics in the fold after a reload: ${JSON.stringify(bar)}`);
  // Settled first: the tab's own drawing still under way once redrew the
  // list for the logo and hid a logo that left it narrowed.
  await sleep(1000);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await waitFor(page, `!document.getElementById('channel-favs').checked && document.getElementById('active-channel-filters').hidden && document.querySelectorAll('#list .row').length > 1
    && chrome.storage.local.get('ui').then(({ ui }) => ui.channelFavsOnly === false)`, 'the logo clearing the channels\' favourites and the list');
  return { ok: true, detail: `both open the first time; channels "${channels.count}", with a topic "${topic.label}" "${topic.count}", only the favourites, empty with Reset, and back; films "${films.count}"; the choices kept over a reload, cleared by the logo` };
}

/**
 * A cover from a provider on plain http, not on this machine's loopback:
 * Firefox upgraded such an image to https and showed nothing, logos and
 * covers alike, while the mock on 127.0.0.1 hid it (loopback is not
 * upgraded). An image is served on this machine's own network address
 * (with CORS, as the mock's are) and poster() is asked to show it; it has
 * to load in Chrome and in Firefox (there through a fetch, as a blob).
 */
export async function remoteimages(page) {
  const { networkInterfaces } = await import('node:os');
  const { createServer } = await import('node:http');
  const address = Object.values(networkInterfaces()).flat().find((a) => a && a.family === 'IPv4' && !a.internal)?.address;
  if (!address) return { ok: true, detail: 'no network address besides loopback here: nothing to test' };
  const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="135"><rect width="240" height="135" fill="#7c5cff"/></svg>';
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Access-Control-Allow-Origin': '*' });
    res.end(SVG);
  });
  await new Promise((done) => server.listen(0, address, done));
  const url = `http://${address}:${server.address().port}/logo.svg`;
  try {
    await evaluate(page, `(async () => { const { poster } = await import('./js/poster.js');
      const frame = poster('remote-image-test', ${JSON.stringify(url)}, 'channel'); frame.id = 'remote-image-test';
      document.body.append(frame); return true; })()`);
    await waitFor(page, `(() => { const img = document.querySelector('#remote-image-test img'); return Boolean(img && img.complete && img.naturalWidth > 0); })()`, 'the remote http image', 15000)
      .catch((err) => { throw new Error(`${err.message}: ${url} did not show`); });
    const src = await evaluate(page, `document.querySelector('#remote-image-test img').src.split(':')[0]`);
    return { ok: true, detail: `${url} showed (as ${src})` };
  } finally {
    await evaluate(page, `document.getElementById('remote-image-test')?.remove()`).catch(() => {});
    server.close();
  }
}

/**
 * A series whose provider names every episode "Silent Fjord – S01E01" or
 * "Silent Fjord S01E02 - Winter's End": its page shows the episodes by their
 * numbers and own titles ("Episode 2: Winter's End"), "Episode 1" where
 * there is none, and never the series' name
 * again — the page's heading and the code beside each row say it already.
 * Over the picture the series' name is there ("Silent Fjord – Episode 1"),
 * and "Episode 1" turns into "Jakso 1" with the interface language.
 */
export async function episodenames(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  process.env.KEPULI_MOCK_EPISODE_NAMES = '1';
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
    await click(page, '#groups', 'Nordic Noir');
    await click(page, '#list', 'Silent Fjord');
    await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 2`, 'the episodes');
    const rows = await evaluate(page, `[...document.querySelectorAll('#list .row')].slice(0, 3).map((r) => ({ name: r.querySelector('.row-name')?.textContent, code: r.querySelector('.row-ep')?.textContent }))`);
    assert(rows.every((r) => !/Silent Fjord/.test(r.name)), `the series' name is still on the rows: ${JSON.stringify(rows)}`);
    // No code at the row's end: the season is the chip chosen above the rows and the number is in the name.
    // (== null: what is undefined in the page comes from Firefox's driver as null.)
    assert(rows[0].name === 'Episode 1' && rows.every((r) => r.code == null), `an episode with no title of its own: ${JSON.stringify(rows)}`);
    assert(rows[1].name === "Episode 2: Winter's End" && !/S01E02/.test(rows[1].name), `an episode with a title: ${JSON.stringify(rows[1])}`);
    // Over the picture an episode is named with its series, and "Episode 1"
    // follows the interface language: it stayed English after a change to
    // Finnish, and the series' name was not there at all.
    const title = () => evaluate(page, `document.getElementById('now-title').textContent`);
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, `document.getElementById('now-title').textContent.includes('Episode')`, 'the episode over the picture');
    const untitled = await title();
    await evaluate(page, `import('./js/languageui.js').then((m) => m.applyLanguage('fi'))`);
    await sleep(500);
    const finnish = await title();
    await evaluate(page, `import('./js/languageui.js').then((m) => m.applyLanguage('en'))`);
    await sleep(300);
    await evaluate(page, `document.querySelectorAll('#list .row')[1].click()`, { gesture: true });
    await waitFor(page, `document.getElementById('now-title').textContent.includes('Winter')`, 'the titled episode over the picture');
    const titled = await title();
    assert(untitled === 'Silent Fjord – Episode 1' && finnish === 'Silent Fjord – Jakso 1', `the untitled episode over the picture: "${untitled}", in Finnish "${finnish}"`);
    assert(titled === "Silent Fjord – Winter's End", `the titled episode over the picture: "${titled}"`);
    // The number it lost is in the line under it, in words.
    const place = await evaluate(page, `document.getElementById('now-sub').textContent`);
    assert(/Season 1, episode 2$/.test(place), `under the titled episode: "${place}"`);
    // In the history the episode says its series and its own name, not
    // the provider's whole line with the code in it, and its menu leads
    // to the series' page, at the episode's season, with nothing started.
    const inHistory = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const pause = (ms) => new Promise((done) => setTimeout(done, ms));
      (await import('./js/tracksui.js')).leavePlayback(); await pause(300);
      document.querySelector('#tabs [data-tab="recent"]').click(); await pause(900);
      const index = state.rows.findIndex((r) => r.k === 3 && r.episode === 2), row = document.getElementById('row-' + index) || document.querySelectorAll('#list .row')[index];
      const name = row.querySelector('.row-name').textContent.trim();
      row.querySelector('.row-more').click(); await pause(400);
      const items = [...document.querySelectorAll('.row-menu button')];
      const menu = items.map((b) => b.textContent.trim());
      items.find((b) => b.textContent.trim() === 'Show the series')?.click(); await pause(2500);
      return { name, menu, tab: state.tab, view: state.detail?.view, series: state.detail?.item?.n, season: state.detail?.season, playing: Boolean(state.playing),
        selected: document.querySelector('#list .row.selected .row-name')?.textContent.trim() }; })()`);
    assert(inHistory.name === "Silent Fjord – Winter's End" && inHistory.menu.includes('Show the series'), `the episode in the history: ${JSON.stringify(inHistory)}`);
    assert(inHistory.tab === 'series' && inHistory.view === 'series' && inHistory.season === 1 && !inHistory.playing && /Winter's End/.test(inHistory.selected || ''), `Show the series from the history: ${JSON.stringify(inHistory)}`);
    // The season chosen is the one the page opens on the next time, here and after a reload.
    const seasonKept = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const pause = (ms) => new Promise((done) => setTimeout(done, ms));
      const chips = () => [...document.querySelectorAll('.season')];
      if (chips().length < 2) return { seasons: chips().length };
      const series = state.detail.item;
      chips()[1].click(); await pause(600);
      const chosen = document.querySelector('.season.active').textContent;
      document.querySelector('#tabs [data-tab="live"]').click(); await pause(500);
      document.querySelector('#tabs [data-tab="series"]').click(); await pause(500);
      await (await import('./js/seriesui.js')).openSeries(series); await pause(800);
      const stored = (await chrome.storage.local.get('ui')).ui?.seasons || {};
      return { seasons: chips().length, chosen, again: document.querySelector('.season.active')?.textContent, stored: Object.values(stored) }; })()`);
    assert(seasonKept.seasons >= 2 && seasonKept.chosen === 'Season 2' && seasonKept.again === 'Season 2' && seasonKept.stored.includes(2), `the season kept for the next visit: ${JSON.stringify(seasonKept)}`);
    return { ok: true, detail: `${rows.map((r) => `"${r.name}"`).join(', ')}; over the picture "${untitled}", "${finnish}" in Finnish, "${titled}"` };
  } finally {
    process.env.KEPULI_MOCK_EPISODE_NAMES = '';
    await evaluate(page, `import('./js/languageui.js').then((m) => m.applyLanguage('en'))`).catch(() => {});
  }
}

/**
 * What the covers and the details say beyond a film's name: the copies of
 * one film told apart on their covers, a film seen to the end marked, the
 * player's title without the year and its line naming the group, and the
 * details' end time, original title, linked credits, sound language and the
 * other copies and parts, one of which then plays.
 */
export async function filmdetails(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  process.env.KEPULI_MOCK_VERSIONS = '1';
  const app = `(await import('./js/state.js'))`;
  try {
    // The list from before the switch is in the cache: the film list fresh.
    await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
    await page.call('Page.reload');
    await waitFor(page, CONNECTED, 'the connection');
    // The reload restores the tab it left on, which can come after a click
    // made too early: the films' tab is asked for until it is the one shown.
    await waitFor(page, `(() => { const tab = document.querySelector('#tabs [data-tab="movie"]');
      if (tab.getAttribute('aria-selected') !== 'true') tab.click();
      return tab.getAttribute('aria-selected') === 'true' && [...document.querySelectorAll('#groups .group')].some((g) => g.textContent.includes('Action')); })()`, 'the film groups', 30000);
    await click(page, '#groups', 'Action', { timeout: 30000 });
    await waitFor(page, `document.querySelectorAll('#list .card').length > 8`, 'the Action covers', 30000);
    // A cover by its film's id: the list's own id for the row (rowDomId).
    const cardOf = (id) => `(async () => { const { state, vlist } = ${app}; const { rowDomId } = await import('./js/listnavigation.js');
      const i = state.rowIndex.get('1:' + ${JSON.stringify(id)}); if (i == null) return null;
      vlist.scrollToIndex(i); vlist.refresh(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return document.getElementById(rowDomId(i)); })()`;
    // One card a title: the film's other copies (an MKV, a 4K) are on its
    // own page, not in the list; a sequel is a title of its own.
    const covers = {};
    for (const id of ['5000', '90001', '90002', '90003']) {
      covers[id] = await evaluate(page, `(async () => Boolean(await ${cardOf(id)}))()`);
    }
    assert(covers['5000'] && !covers['90001'] && !covers['90002'] && covers['90003'], `the copies in the list: ${JSON.stringify(covers)}`);
    // A copy not shown starred (from its own page, say): the card becomes
    // that copy, starred, and "Show only favourites" keeps it.
    const swapped = await evaluate(page, `(async () => { const { state } = ${app}; const { toggleFavorite } = await import('./js/coversui.js');
      toggleFavorite(state.titleRows.find((x) => String(x.id) === '90001'));
      await new Promise((r) => setTimeout(r, 500));
      const shown = state.rows.some((x) => String(x.id) === '90001') && !state.rows.some((x) => String(x.id) === '5000');
      document.querySelector('#media-filters .media-filter-favs input').click();
      await new Promise((r) => setTimeout(r, 500));
      const kept = state.rows.map((x) => String(x.id));
      document.querySelector('#media-filters .media-filter-favs input').click();
      toggleFavorite(state.titleRows.find((x) => String(x.id) === '90001'));
      await new Promise((r) => setTimeout(r, 300));
      return { shown, kept }; })()`);
    assert(swapped.shown && swapped.kept.join() === '90001', `a starred copy in the list: ${JSON.stringify(swapped)}`);
    // Seen to the end, as the history marks it; another only started is not.
    await evaluate(page, `(async () => { const { state, vlist } = ${app}; const film = state.rows.find((x) => x.id === '5001');
      state.recents = [{ ...film, watchedAt: Date.now(), seen: Date.now() }, { ...state.rows.find((x) => x.id === '5002'), watchedAt: Date.now() }, ...state.recents];
      state.resume.delete('1:5001'); vlist.refresh(); })()`);
    const seen = await evaluate(page, `(async () => (await ${cardOf('5001')})?.querySelector('.card-flag.watched')?.textContent || null)()`);
    const started = await evaluate(page, `(async () => (await ${cardOf('5002')})?.querySelector('.card-flag.watched')?.textContent || null)()`);
    assert(seen === '✓' && started === null, `the film seen to the end, and one only started: ${JSON.stringify([seen, started])}`);
    // The first film playing.
    await evaluate(page, `(async () => (await ${cardOf('5000')}).click())()`, { gesture: true });
    await waitFor(page, PLAYING, 'the film', 30000);
    await waitFor(page, `document.querySelector('.related') && document.querySelector('.title-credit-original')`, 'the details', 20000);
    // With the technical details asked for in Settings: the sound's language is one of them.
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const config = await import('./js/config.js'); state.settings = await config.saveSettings({ techDetails: true });
      (await import('./js/infostrip.js')).renderInfoStrip(); return true; })()`);
    await sleep(500);
    const strip = await evaluate(page, `({ title: document.getElementById('now-title').textContent, sub: document.getElementById('now-sub').textContent,
      original: document.querySelector('.title-credit-original dd')?.textContent,
      people: [...document.querySelectorAll('.title-credits a.person')].map((a) => a.href).slice(0, 2), audio: document.querySelector('.playback-fact-audio dd')?.textContent,
      heads: [...document.querySelectorAll('.related h4')].map((h) => h.textContent),
      tiles: [...document.querySelectorAll('.related-row')].map((r) => [...r.querySelectorAll('.related-tile')].map((t) => t.title)),
      versions: [...(document.querySelector('.related-row')?.querySelectorAll('.related-meta') || [])].map((m) => m.textContent) })`);
    assert(strip.title === 'Steel Horizon' && strip.sub.startsWith('Action'), `the title and its line: ${JSON.stringify(strip)}`);
    assert(strip.original === 'Det stille fjellet' && strip.people.length && strip.people.every((h) => h.startsWith('https://www.imdb.com/find/?') && h.includes('s=nm')), `the credits: ${JSON.stringify(strip)}`);
    assert(/Norwegian/.test(strip.audio || ''), `the sound's language: ${strip.audio}`);
    assert(JSON.stringify(strip.heads) === JSON.stringify(['Other versions', 'In the same series', 'Similar']) && strip.tiles[0].length === 2 && strip.tiles[1].length === 2
      && strip.tiles[1][0].includes('The Return') && strip.versions.some((v) => v.includes('MKV')) && strip.versions.some((v) => v.includes('4K')), `the related titles: ${JSON.stringify(strip)}`);
    // Played to its last minutes, the film is marked seen in the history and on its cover.
    const fresh = await evaluate(page, `(async () => (await ${cardOf('5000')})?.querySelector('.card-flag.watched')?.textContent || null)()`);
    await evaluate(page, `(() => { const v = document.getElementById('video'); v.currentTime = v.duration * 0.98; })()`);
    await waitFor(page, `(async () => { const { state } = ${app}; return state.recents.find((r) => r.k === 1 && r.id === '5000')?.seen > 0; })()`, 'the film marked seen', 20000)
      .catch(async (err) => { throw new Error(`${err.message}: ${await evaluate(page, `(async () => { const { state } = ${app}; const v = document.getElementById('video');
        return JSON.stringify({ t: v.currentTime, d: v.duration, ended: v.ended, paused: v.paused, playing: state.playing?.id, resumeOn: state.settings.resumeEnabled,
          recent: state.recents.filter((r) => r.k === 1).slice(0, 3).map((r) => [r.id, r.seen]) }); })()`)}`); });
    const marked = await evaluate(page, `(async () => (await ${cardOf('5000')})?.querySelector('.card-flag.watched')?.textContent || null)()`);
    assert(fresh === null && marked === '✓', `the film playing, then seen to its end: ${JSON.stringify([fresh, marked])}`);
    // A part of the series plays from its tile.
    await evaluate(page, `document.querySelectorAll('.related-row')[1].querySelector('.related-tile').click()`, { gesture: true });
    await waitFor(page, `(async () => { const { state } = ${app}; return state.playing && state.playing.id === '90003'; })()`, 'the part from its tile', 20000);
    return { ok: true, detail: `covers ${JSON.stringify(covers)}; ✓ on the film seen; "${strip.title}" in ${strip.sub}; ${strip.ends}; original "${strip.original}"; sound ${strip.audio}; ${strip.tiles.map((r) => r.length).join(' + ')} related, ✓ once played to its end, a part played from its tile` };
  } finally {
    process.env.KEPULI_MOCK_VERSIONS = '';
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const config = await import('./js/config.js'); state.settings = await config.saveSettings({ techDetails: false }); return true; })()`).catch(() => {});
  }
}

/**
 * The favourites by name to begin with, and the latest added first from
 * the mark at their foot, which Settings keeps.
 */
export async function favorder(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const app = `(await import('./js/state.js'))`;
  await openLiveList(page, 3);
  // Three channels as the only favourites, added in an order that is not the alphabet's.
  await evaluate(page, `(async () => { const { state } = ${app}; const rows = state.rows.filter((r) => r.k === 0).slice(0, 3);
    const now = Date.now(); const order = [rows[1], rows[2], rows[0]];
    state.favorites = new Map(order.map((r, i) => ['0:' + r.id, { ...r, addedAt: now - (3 - i) * 60000 }])); })()`);
  await evaluate(page, `document.querySelector('#tabs [data-tab="fav"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length === 3`, 'the three favourites');
  const names = () => evaluate(page, `[...document.querySelectorAll('#list .row-name')].map((n) => n.textContent)`);
  const byName = await names();
  const sorted = [...byName].sort((a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }));
  assert(JSON.stringify(byName) === JSON.stringify(sorted), `by name: ${JSON.stringify(byName)}`);
  try {
    await evaluate(page, ORDER_PICK('added'));
    await waitFor(page, `chrome.storage.local.get('settings').then((s) => s.settings.favoritesSort === 'added') && document.getElementById('list-order')?.value === 'added'`, 'the latest added first');
    await sleep(400);
    const added = await names();
    const expected = await evaluate(page, `(async () => { const { state } = ${app}; return [...state.favorites.values()].sort((a, b) => b.addedAt - a.addedAt).map((f) => f.displayName || f.n); })()`);
    const saved = await evaluate(page, `chrome.storage.local.get('settings').then((s) => s.settings.favoritesSort)`);
    assert(added.length === 3 && added.every((n, i) => expected[i].endsWith(n) || expected[i] === n) && saved === 'added', `latest added first: ${JSON.stringify({ added, expected, saved })}`);
    await evaluate(page, ORDER_PICK('za'));
    await waitFor(page, `chrome.storage.local.get('settings').then((s) => s.settings.favoritesSort === 'za') && document.getElementById('list-order')?.value === 'za'`, 'Z–A from the selector');
    await sleep(400);
    const backwards = await names();
    const zaSaved = await evaluate(page, `chrome.storage.local.get('settings').then((s) => s.settings.favoritesSort)`);
    assert(JSON.stringify(backwards) === JSON.stringify([...byName].reverse()) && zaSaved === 'za', `Z–A: ${JSON.stringify({ backwards, zaSaved })}`);
    // A favourite category of channels has the channels' order at its foot.
    const group = await evaluate(page, `(async () => { const { state } = ${app}; return state.lib.groups.live.find((g) => g.name !== state.group && g.cats.length)?.name; })()`);
    await evaluate(page, `(async () => { const { state, refreshRows } = ${app}; const g = ${JSON.stringify(group)};
      state.favorites.set('c:live:g:' + g, { k: 'c', id: 'live:g:' + g, t: 'live', c: null, g, n: g }); await refreshRows(); })()`);
    await waitFor(page, `[...document.querySelectorAll('#list .row')].some((r) => r.textContent.includes(${JSON.stringify(group)}))`, 'the favourite category');
    await evaluate(page, `(async () => { const { state } = ${app}; const { openFavCategory } = await import('./js/collections.js'); await openFavCategory(state.favorites.get('c:live:g:' + ${JSON.stringify(group)})); })()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 1 && document.getElementById('list-order')`, 'the order at the category\'s foot', 20000);
    const inCategory = await evaluate(page, ORDER_CHOICES);
    assert(JSON.stringify(inCategory) === JSON.stringify(['az*', 'za', 'num']), `the orders in the favourite category: ${JSON.stringify(inCategory)}`);
    // The history: the latest watched first, by name from its mark, and the
    // same choice in Settings.
    await evaluate(page, `(async () => { const { state } = ${app}; const rows = [...state.favorites.values()].filter((r) => r.k === 0);
      const now = Date.now(); state.recents = [rows[1], rows[0], rows[2]].map((r, i) => ({ ...r, watchedAt: now - i * 60000 })); })()`);
    await evaluate(page, `document.querySelector('#tabs [data-tab="recent"]').click()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length === 3 && document.getElementById('list-order')`, 'the history');
    const history = await evaluate(page, ORDER_CHOICES);
    const watched = await names();
    const expectedWatched = await evaluate(page, `(async () => { const { state } = ${app}; return state.recents.map((r) => r.displayName || r.n); })()`);
    assert(JSON.stringify(history) === JSON.stringify(['watched*', 'az', 'za']) && watched.every((n, i) => expectedWatched[i].endsWith(n) || expectedWatched[i] === n),
      `the history at first: ${JSON.stringify({ history, watched, expectedWatched })}`);
    await evaluate(page, ORDER_PICK('az'));
    await waitFor(page, `chrome.storage.local.get('settings').then((s) => s.settings.historySort === 'az') && document.getElementById('list-order')?.value === 'az'`, 'the history by name');
    await sleep(400);
    const historyByName = await names();
    const stored = await evaluate(page, `chrome.storage.local.get('settings').then((d) => [d.settings.favoritesSort, d.settings.historySort])`);
    assert(JSON.stringify(historyByName) === JSON.stringify(byName) && stored.join() === 'za,az',
      `the history by name, and the orders kept: ${JSON.stringify({ historyByName, byName, stored })}`);
    // "Clear history" stands at the sidebar's foot and takes the kind
    // chosen: the films alone under Films, everything under All.
    const cleared = await evaluate(page, `(async () => { const { state } = ${app}; const config = await import('./js/config.js');
      const pause = (ms) => new Promise((done) => setTimeout(done, ms));
      const channels = [...state.favorites.values()].filter((r) => r.k === 0).slice(0, 2);
      await config.clearRecents();
      for (const item of [...channels, { k: 1, id: 'cleared-film', n: 'A film to clear', t: 'movie' }]) state.recents = await config.pushRecent(item);
      document.querySelector('#tabs [data-tab="live"]').click(); await pause(300);
      document.querySelector('#tabs [data-tab="recent"]').click(); await pause(600);
      const foot = document.getElementById('btn-clear-history'), kinds = () => [...document.querySelectorAll('#groups .group')].map((g) => g.textContent.trim());
      const out = { foot: !foot.hidden && foot.closest('#groups-col') !== null, inList: Boolean(document.querySelector('#listinfo .clear-history')?.getClientRects().length), before: kinds() };
      [...document.querySelectorAll('#groups .group')].at(-1).click(); await pause(500);
      foot.click(); await pause(100); out.armed = foot.classList.contains('armed'); foot.click(); await pause(900);
      out.afterFilms = state.recents.map((r) => r.k); out.stored = (await config.loadRecents()).map((r) => r.k); out.kinds = kinds();
      foot.click(); await pause(100); foot.click(); await pause(900);
      out.afterAll = state.recents.length; out.gone = foot.hidden;
      return out; })()`);
    assert(cleared.foot && !cleared.inList && cleared.armed && cleared.afterFilms.join() === '0,0' && cleared.stored.join() === '0,0' && cleared.afterAll === 0 && cleared.gone,
      `Clear history at the sidebar's foot, by the kind chosen: ${JSON.stringify(cleared)}`);
    return { ok: true, detail: `by name ${JSON.stringify(byName)}; latest added first ${JSON.stringify(added)}; Z–A ${JSON.stringify(backwards)}; the channels' orders in a favourite category; the history latest first, then by name; each kept as a setting; Clear history took the films alone under their kind and the rest under All` };
  } finally {
    await evaluate(page, `(async () => { const { state } = ${app}; const config = await import('./js/config.js'); state.settings = await config.saveSettings({ favoritesSort: 'az', historySort: 'watched' });
      for (const key of [...state.favorites.keys()]) if (key.startsWith('c:live:g:')) state.favorites.delete(key); })()`);
  }
}

/**
 * The keys on a strip of tiles act on the tile with the focus, not on the
 * list's row: on Continue watching an arrow steps to the next card and
 * leaves the list's cursor where it was, `s` stars the card's film rather
 * than the list's channel, and Delete forgets the card rather than doing
 * anything to the list. Before, all three reached the list.
 */
export async function tilekeys(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const app = `(await import('./js/state.js'))`;
  await openLiveList(page, 3);
  const films = await evaluate(page, `(async () => { const { state } = ${app}; const config = await import('./js/config.js');
    state.settings = await config.saveSettings({ resumeEnabled: true });
    const films = (await state.lib.ensureFull('movie')).slice(0, 3); const now = Date.now();
    for (const f of [...films].reverse()) state.recents = await config.pushRecent(f);
    for (const f of films) state.resume.set('1:' + f.id, { position: 300, duration: 3000, at: now });
    for (const f of films) state.favorites.delete('1:' + f.id);
    state.cursor = 1; const { vlist } = ${app}; vlist.refresh();
    (await import('./js/languageui.js')).renderIdleOverlay();
    return films.map((f) => String(f.id)); })()`);
  try {
    await waitFor(page, `document.querySelectorAll('.idle-cards .idle-card').length === 3`, 'three cards under Continue watching');
    const before = await evaluate(page, `(async () => { const { state } = ${app}; const row = state.rows[state.cursor]; return { cursor: state.cursor, key: row.k + ':' + row.id, starred: state.favorites.has(row.k + ':' + row.id) }; })()`);
    await evaluate(page, `document.querySelector('.idle-cards .idle-card').focus()`);
    await pressKey(page, 'ArrowRight', 'ArrowRight', 39);
    const stepped = await evaluate(page, `[...document.querySelectorAll('.idle-cards .idle-card')].indexOf(document.activeElement)`);
    await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
    await pressKey(page, 'ArrowUp', 'ArrowUp', 38);
    const moved = await evaluate(page, `(async () => { const { state } = ${app}; return { home: !!document.activeElement.closest('#idle-home'), cursor: state.cursor }; })()`);
    assert(stepped === 1 && moved.home && moved.cursor === before.cursor, `the arrows on a card: ${JSON.stringify({ before, stepped, moved })}`);
    await evaluate(page, `document.querySelectorAll('.idle-cards .idle-card')[1].focus()`);
    await pressKey(page, 's', 'KeyS', 83);
    const starred = await evaluate(page, `(async () => { const { state } = ${app}; return { film: state.favorites.has('1:' + ${JSON.stringify(films[1])}), row: state.favorites.has(${JSON.stringify(before.key)}),
      focus: document.activeElement?.className }; })()`);
    assert(starred.film && starred.row === before.starred, `s on a card: ${JSON.stringify(starred)}`);
    // The card carries no star of its own: it made the row heavy beside the cross.
    assert(await evaluate(page, `document.querySelectorAll('.idle-cards .idle-star').length`) === 0, 'a card of Continue watching still has a star');
    // Counted before, not taken for three: one card fewer is what Delete does.
    const cards = await evaluate(page, `document.querySelectorAll('.idle-cards .idle-card').length`);
    await evaluate(page, `document.querySelectorAll('.idle-cards .idle-card')[1].focus()`);
    await pressKey(page, 'Delete', 'Delete', 46);
    await waitFor(page, `document.querySelectorAll('.idle-cards .idle-card').length === ${cards - 1}`, `the card forgotten (${cards} before)`);
    const after = await evaluate(page, `(async () => { const { state } = ${app}; return { recents: state.recents.map((r) => String(r.id)), cursor: state.cursor, row: state.rows[state.cursor].k + ':' + state.rows[state.cursor].id }; })()`);
    assert(!after.recents.includes(films[1]) && after.recents.includes(films[0]) && after.cursor === before.cursor && after.row === before.key, `Delete on a card: ${JSON.stringify(after)}`);
    return { ok: true, detail: `the arrows stepped between the cards with the list's cursor kept at ${before.cursor}; s starred the card's film, not ${before.key}; Delete forgot the card` };
  } finally {
    await evaluate(page, `(async () => { const { state } = ${app}; for (const id of ${JSON.stringify(films)}) { state.favorites.delete('1:' + id); state.resume.delete('1:' + id); }
      const config = await import('./js/config.js'); for (const id of ${JSON.stringify(films)}) await config.setFavorite('1:' + id, null);
      state.recents = (await config.removeRecents(${JSON.stringify(films)}.map((id) => '1:' + id))) || state.recents; })()`);
  }
}

/**
 * The address names the guide (#/guide), a film in its list (?movie=)
 * and the history in its own word (#/history, the older #/recent still
 * read); a reload opens the guide again, and stands on the film without
 * playing it.
 */
export async function routes(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  await openLiveList(page, 3);
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `document.getElementById('main').classList.contains('guide') && location.hash.startsWith('#/guide')`, 'the guide in the address');
  const guide = await evaluate(page, `location.hash`);
  await page.call('Page.reload');
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection after the reload');
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide open again after the reload', 20000);
  const reopened = await evaluate(page, `location.hash`);
  await evaluate(page, `document.getElementById('epg-close').click()`);
  await waitFor(page, `!document.getElementById('main').classList.contains('guide') && location.hash.startsWith('#/live')`, 'the guide closed, the address the channels\'');
  // The history in its word, and the old one read and written over.
  await evaluate(page, `document.querySelector('#tabs [data-tab="recent"]').click()`);
  await waitFor(page, `location.hash.startsWith('#/history')`, 'the history\'s address');
  await evaluate(page, `location.hash = '#/recent?kind=channel'`);
  await waitFor(page, `location.hash === '#/history?kind=channel'`, 'the older address read and rewritten');
  // A film playing is in the address, and a reload stands on it.
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await click(page, '#groups', 'Action', { timeout: 30000 });
  // Read from the page, not from app.js's state: Firefox runs these
  // scripts in a sandbox of its own, where import() gives a second copy of
  // the module with nothing in it.
  await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the films');
  const name = `(row) => row?.querySelector('.row-name')?.textContent.trim()`;
  const film = await evaluate(page, `(${name})(document.querySelectorAll('#list .row')[2])`);
  await evaluate(page, `document.querySelectorAll('#list .row')[2].click()`, { gesture: true });
  await waitFor(page, `/[?&]movie=/.test(location.hash)`, 'the film in the address', 20000);
  const filmHash = await evaluate(page, `location.hash`);
  await page.call('Page.reload');
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection after the reload');
  await waitFor(page, `(${name})(document.querySelector('#list .row[aria-selected="true"]')) === ${JSON.stringify(film)}`, 'the film stood on after the reload', 20000);
  const back = await evaluate(page, `({ hash: location.hash, playing: Boolean(document.getElementById('video').currentSrc) })`);
  assert(back.hash === filmHash && !back.playing, `the reload: ${JSON.stringify({ filmHash, back })}`);
  return { ok: true, detail: `${guide} reopened as ${reopened}; #/recent?kind=channel became #/history?kind=channel; ${filmHash} stood on after a reload, not playing` };
}

/**
 * "Filter countries": all of them, the favourite ones, or those chosen,
 * one mode at a time; a tick in the list chooses the last, and the list
 * chosen is kept while another mode is on. The sidebar has no box of its
 * own for the favourites any more.
 */
export async function countryfilter(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const app = `(await import('./js/state.js'))`;
  await openLiveList(page, 3);
  const side = () => evaluate(page, `[...document.querySelectorAll('#groups .group')].map((g) => g.textContent.trim().replace(/^[☆★]/, '').replace(/\\s*[\\d\\s]+$/, ''))`);
  const open = async () => {
    await evaluate(page, `document.getElementById('btn-countries').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('countries').open`, 'Filter countries');
  };
  const save = async () => {
    await evaluate(page, `document.getElementById('countries-save').click()`);
    await waitFor(page, `!document.getElementById('countries').open`, 'the dialog closed');
    await sleep(400);
  };
  const before = await side();
  try {
    // Two countries starred.
    const starred = before.filter((g) => g !== 'All').slice(1, 3);
    await evaluate(page, `(async () => { const { state } = ${app};
      for (const g of ${JSON.stringify(starred)}) state.favorites.set('c:live:g:' + g, { k: 'c', id: 'live:g:' + g, t: 'live', c: null, g, n: g }); })()`);
    const box = await evaluate(page, `!!document.getElementById('groups-favonly')`);
    await open();
    const dialog = await evaluate(page, `({ title: document.getElementById('countries-title').textContent,
      modes: [...document.querySelectorAll('input[name="countries-mode"]')].map((r) => r.value + (r.checked ? '*' : '')),
      labels: [...document.querySelectorAll('.choice-mode span')].map((s) => s.textContent) })`);
    assert(!box && dialog.title === 'Filter categories' && dialog.modes.join() === 'all*,favorites,chosen'
      && dialog.labels.join('|') === 'All categories|Favourite categories only|Categories I choose', `the dialog: ${JSON.stringify({ box, dialog })}`);
    // The favourite countries only.
    await evaluate(page, `document.querySelector('input[name="countries-mode"][value="favorites"]').click()`);
    await save();
    const favs = await side();
    const button = await evaluate(page, `document.getElementById('btn-countries-text').textContent`);
    const storedFavs = await evaluate(page, `(async () => { const { state } = ${app}; return state.channelPrefs.countriesMode; })()`);
    assert(JSON.stringify(favs.filter((g) => g !== 'All').sort()) === JSON.stringify([...starred].sort()) && button === 'Categories: favourites' && storedFavs === 'favorites',
      `favourites only: ${JSON.stringify({ favs, button, storedFavs })}`);
    // A tick in the list chooses "Countries I choose" by itself.
    const pick = before.filter((g) => g !== 'All')[0];
    await open();
    await evaluate(page, `document.querySelector('#countries-list .choice-row[data-name=${JSON.stringify(pick)}] input').click()`);
    const switched = await evaluate(page, `document.querySelector('input[name="countries-mode"]:checked').value`);
    await save();
    const chosen = await side();
    assert(switched === 'chosen' && JSON.stringify(chosen.filter((g) => g !== 'All')) === JSON.stringify([pick]), `chosen by a tick: ${JSON.stringify({ switched, chosen })}`);
    // All again, the list kept for the next time.
    await open();
    await evaluate(page, `document.querySelector('input[name="countries-mode"][value="all"]').click()`);
    await save();
    const all = await side();
    const kept = await evaluate(page, `(async () => { const { state } = ${app}; return [state.channelPrefs.countriesMode, state.channelPrefs.countries]; })()`);
    assert(all.length === before.length && kept[0] === 'all' && JSON.stringify(kept[1]) === JSON.stringify([pick]), `all again: ${JSON.stringify({ all: all.length, before: before.length, kept })}`);
    return { ok: true, detail: `favourites ${JSON.stringify(starred)} ("${button}"), ${pick} chosen by its tick, all again with the choice kept; no box in the sidebar` };
  } finally {
    await evaluate(page, `(async () => { const { state } = ${app}; const config = await import('./js/config.js');
      for (const key of [...state.favorites.keys()]) if (key.startsWith('c:live:g:')) state.favorites.delete(key);
      await config.saveChannelPreferences({ ...state.channelPrefs, countries: [], countriesMode: null }); })()`);
  }
}

/**
 * A film's page and card, from the details the player already has: the
 * audio and the subtitles in sight and the rest under "Technical details"
 * (the picture's size, the file's size from the header read, how it plays),
 * the fold kept over a reload; TMDb in the ☰ menu where the panel names
 * the id; titles alike under the film; a film marked watched and unwatched
 * from its card's menu, the mark kept in storage; and a film the header
 * read found unplayable says so on its card before it is clicked again.
 */
export async function filmfacts(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const app = `(await import('./js/state.js'))`;
  const openFilms = async () => {
    await waitFor(page, `(() => { const tab = document.querySelector('#tabs [data-tab="movie"]');
      if (tab.getAttribute('aria-selected') !== 'true') tab.click();
      return tab.getAttribute('aria-selected') === 'true' && [...document.querySelectorAll('#groups .group')].some((g) => g.textContent.includes('Action')); })()`, 'the film groups', 30000);
    await click(page, '#groups', 'Action', { timeout: 30000 });
    await waitFor(page, `document.querySelectorAll('#list .card').length > 4`, 'the Action covers', 30000);
  };
  const cardOf = (id) => `(async () => { const { state, vlist } = ${app}; const { rowDomId } = await import('./js/listnavigation.js');
    const i = state.rowIndex.get('1:' + ${JSON.stringify(id)}); if (i == null) return null;
    vlist.scrollToIndex(i); vlist.refresh(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return document.getElementById(rowDomId(i)); })()`;
  await openFilms();
  // An MKV: its header is read before it plays, which gives the file's size.
  const mkv = await evaluate(page, `(async () => { const { state } = ${app}; return String(state.rows.find((x) => x.ext === 'mkv')?.id || ''); })()`);
  const avi = await evaluate(page, `(async () => { const { state } = ${app}; return String(state.rows.find((x) => x.ext === 'avi')?.id || ''); })()`);
  assert(mkv && avi, `an MKV and an AVI in Action: ${JSON.stringify({ mkv, avi })}`);
  await evaluate(page, `(async () => (await ${cardOf(mkv)}).click())()`, { gesture: true });
  await waitFor(page, PLAYING, 'the MKV film', 30000);
  // The technical details are a choice in Settings, off at first: only the
  // subtitles are said of the file then.
  const TECH = (on) => `(async () => { const { state } = await import('./js/state.js'); const config = await import('./js/config.js'); state.settings = await config.saveSettings({ techDetails: ${on} });
    (await import('./js/infostrip.js')).renderInfoStrip(); return true; })()`;
  await waitFor(page, `document.querySelector('#infostrip .playback-fact-subtitles')`, 'the facts', 20000);
  await sleep(800);
  const quiet = await evaluate(page, `({ tech: ['playback', 'format', 'video', 'audio', 'size'].filter((key) => document.querySelector('#infostrip .playback-fact-' + key)), fold: Boolean(document.querySelector('#infostrip details')) })`);
  assert(!quiet.tech.length && !quiet.fold, `technical details in a film's details unasked: ${JSON.stringify(quiet)}`);
  await evaluate(page, TECH(true));
  await waitFor(page, `document.querySelector('#infostrip .playback-fact-audio')`, 'the technical details once asked for', 20000);
  const strip = () => evaluate(page, `(() => { const credits = document.querySelector('#infostrip .title-credits');
    const fact = (key) => document.querySelector('#infostrip .playback-fact-' + key + ' dd')?.textContent || null;
    const lines = [...credits.children].map((line) => line.className);
    const first = credits.querySelector('.tech-first');
    return { lines, gap: first ? parseFloat(getComputedStyle(first.querySelector('dt')).marginTop) : 0, audio: fact('audio'), subtitlesInSight: Boolean(document.querySelector('#infostrip .playback-fact-subtitles')),
      video: fact('video'), size: fact('size'), playback: fact('playback'), format: fact('format'),
      similar: [...document.querySelectorAll('#infostrip .related h4')].map((h) => h.textContent),
      after: credits.nextElementSibling?.className,
      tmdb: document.getElementById('more-tmdb').hidden ? null : document.getElementById('more-tmdb').href }; })()`);
  // The cover's bar follows the film as it plays: it came only when the
  // list was drawn again for something else. The bar arrives with the
  // first place kept and then moves on the cover that is there, which is
  // not drawn again (a new picture blinks).
  const BAR = `(() => { const card = document.querySelector('#list .row.card.playing'), fill = card?.querySelector('.row-progress.resume > i');
    return fill ? { width: parseFloat(fill.style.width), same: !window.__cover || card.querySelector('img') === window.__cover } : null; })()`;
  const RESUME = (on) => `(async () => { const { state } = await import('./js/state.js'); const config = await import('./js/config.js'); state.settings = await config.saveSettings({ resumeEnabled: ${on} }); return true; })()`;
  await evaluate(page, RESUME(true));
  assert(await evaluate(page, BAR) === null, 'a film just started has a bar on its cover already');
  await evaluate(page, `(() => { const v = document.getElementById('video'); v.currentTime = Math.min(30, v.duration * 0.3); return true; })()`);
  await waitFor(page, `${BAR} !== null`, 'the bar on the playing film\'s cover', 12000);
  const early = await evaluate(page, `(() => { window.__cover = document.querySelector('#list .row.card.playing img'); return ${BAR}; })()`);
  await evaluate(page, `(() => { const v = document.getElementById('video'); v.currentTime = v.duration * 0.7; return true; })()`);
  await waitFor(page, `${BAR}?.width > ${early.width} + 20`, 'the bar moved with the film', 12000);
  const later = await evaluate(page, BAR);
  assert(later.same && Math.abs(later.width - 70) < 12, `the bar on the playing film's cover: ${JSON.stringify({ early, later })}`);
  await evaluate(page, RESUME(false));
  const first = await strip();
  // They are the credits' own last lines, a little apart from them.
  const firstTech = first.lines.findIndex((name) => /tech-first/.test(name));
  assert(first.subtitlesInSight && firstTech > 0 && first.lines.slice(0, firstTech).every((name) => !/tech-first/.test(name) && /title-credit-|playback-fact-subtitles/.test(name))
    && first.lines.slice(firstTech).every((name) => /playback-fact-/.test(name)) && first.gap >= 8, `the technical details after the credits, apart: ${JSON.stringify(first)}`);
  assert(/\d+×\d+, (4K|1080p|720p)/.test(first.video || '') && /(GB|MB|kB)$/.test(first.size || '') && first.playback && /^[25]\.[01]|^[0-9]\.[0-9]/.test((first.audio || '').replace(/^[A-Z0-9-]+ \(/, '')),
    `the technical details: ${JSON.stringify(first)}`);
  assert(new RegExp(`^https://www\\.themoviedb\\.org/movie/${900000 + Number(mkv)}$`).test(first.tmdb || ''), `TMDb in the menu: ${first.tmdb}`);
  assert(first.similar.includes('Similar'), `titles alike under the film: ${JSON.stringify(first.similar)}`);
  assert(first.after === 'title-links', `after the credits and their technical lines comes ${first.after}`);
  const elsewhere = await evaluate(page, `[...document.querySelectorAll('#infostrip .title-links a')].map((a) => new URL(a.href).host)`);
  assert(elsewhere.some((host) => /imdb\.com$/.test(host)) && elsewhere.some((host) => /themoviedb\.org$/.test(host)), `the film's links under its credits: ${JSON.stringify(elsewhere)}`);
  // The choice is kept over a reload, and off again takes the lines away.
  await page.call('Page.reload');
  await waitFor(page, CONNECTED, 'the connection');
  await openFilms();
  await evaluate(page, `(async () => (await ${cardOf(mkv)}).click())()`, { gesture: true });
  await waitFor(page, `document.querySelector('#infostrip .playback-fact-format')`, 'the technical details after the reload', 30000);
  await evaluate(page, TECH(false));
  await waitFor(page, `!document.querySelector('#infostrip .playback-fact-format')`, 'the technical details gone once not asked for', 8000);
  // Watched by hand, from the card's menu, and unwatched again.
  const menu = async (id) => {
    await evaluate(page, `(async () => { const card = await ${cardOf(id)}; const r = card.getBoundingClientRect();
      card.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 20 })); return true; })()`);
    await waitFor(page, `document.querySelector('.row-menu:popover-open')`, 'the card\'s menu');
    return evaluate(page, `[...document.querySelectorAll('.row-menu .popitem')].map((b) => b.textContent)`);
  };
  const pick = async (label) => {
    await evaluate(page, `[...document.querySelectorAll('.row-menu .popitem')].find((b) => b.textContent === ${JSON.stringify(label)}).click()`);
    await sleep(400);
  };
  const other = await evaluate(page, `(async () => { const { state } = ${app}; return String(state.rows.find((x) => x.ext === 'mp4' && String(x.id) !== ${JSON.stringify(mkv)})?.id); })()`);
  const before = await menu(other);
  assert(before.includes('Mark as watched'), `the card's menu: ${JSON.stringify(before)}`);
  await pick('Mark as watched');
  const marked = await evaluate(page, `(async () => { const { state } = ${app}; const card = await ${cardOf(other)};
    const stored = Object.entries(await chrome.storage.local.get(null)).find(([k]) => k.startsWith('seen:'))?.[1] || {};
    return { flag: card.querySelector('.card-flag.watched')?.textContent || null, stored: stored['1:' + ${JSON.stringify(other)}]?.on }; })()`);
  assert(marked.flag === '✓' && marked.stored === true, `marked watched: ${JSON.stringify(marked)}`);
  const after = await menu(other);
  assert(after.includes('Mark as unwatched'), `the menu of a film seen: ${JSON.stringify(after)}`);
  await pick('Mark as unwatched');
  const unmarked = await evaluate(page, `(async () => (await ${cardOf(other)}).querySelector('.card-flag.watched') === null)()`);
  assert(unmarked, 'the ✓ stayed after Mark as unwatched');
  // A film whose header read found a video codec the browser does not
  // play (an MPEG-2 Matroska, as read and kept): its card says so before
  // it is clicked again. Written into the cache as probe() writes it.
  await evaluate(page, `(async () => { const { state, vlist } = ${app}; const { streamUrl } = await import('./js/xtream.js');
    const { cachePut } = await import('./js/db.js'); const { warmCache } = await import('./js/probe.js');
    const item = state.rows.find((x) => String(x.id) === ${JSON.stringify(avi)}); const u = new URL(streamUrl(state.config, item, 'ts'));
    const parts = u.pathname.split('/').filter(Boolean);
    await cachePut('probe:' + u.host + ':' + (parts.length >= 4 ? parts[0] : '') + ':' + parts[parts.length - 1],
      { container: 'matroska', video: { codec: 'mpeg2', codecId: 'V_MPEG2', mime: null, supported: false, width: 720, height: 576 }, audio: [], subtitles: [], at: Date.now() });
    await warmCache(); vlist.refresh(); return true; })()`);
  await sleep(300);
  const warned = await evaluate(page, `(async () => (await ${cardOf(avi)})?.querySelector('.card-flag.warn')?.textContent || null)()`);
  assert(warned, 'the card of a film that does not play here says nothing of it');
  // A provider's passing failure: the film's first three requests, a
  // whole start's worth, are refused as a connection over the limit is,
  // and the next ones answered. The player tries once more by itself, and
  // the film plays without "Playback failed" ever showing; it was shown,
  // with Try again, which then played.
  const WATCH = `(() => { window.__failed = 0; clearInterval(window.__watch);
    window.__watch = setInterval(() => { const o = document.getElementById('overlay');
      if (!o.hidden && !o.classList.contains('loading') && document.getElementById('overlay-title').textContent === 'Playback failed') window.__failed += 1; }, 50); return true; })()`;
  // A film each, never played before: one that has played comes from the browser's cache and asks the server nothing.
  const third = await evaluate(page, `(async () => { const { state } = ${app}; return String(state.rows.find((x) => x.ext === 'mp4' && ![${JSON.stringify(mkv)}, ${JSON.stringify(other)}].includes(String(x.id)))?.id); })()`);
  const startOther = async (fails, film = other) => {
    await evaluate(page, `Promise.all([import('./js/tracksui.js')]).then(([u]) => u.leavePlayback())`);
    await sleep(500);
    await evaluate(page, WATCH);
    process.env.KEPULI_MOCK_FILM_FAILS = String(fails);
    await evaluate(page, `(async () => (await ${cardOf(film)}).click())()`, { gesture: true });
  };
  try {
    await startOther(3);
    await waitFor(page, PLAYING, 'the film after its first start was refused', 40000);
    const passed = { shown: await evaluate(page, `window.__failed`), left: process.env.KEPULI_MOCK_FILM_FAILS };
    assert(passed.shown === 0 && passed.left === '0', `a film refused at its first start: the failure shown for ${passed.shown} looks, ${passed.left} refusals left`);
    // One that goes on failing is said to have failed once the second try
    // has failed too, and is not tried for ever.
    await startOther(50, third);
    await waitFor(page, `window.__failed > 0`, 'the failure of a film that keeps failing', 60000);
    const asked = 50 - Number(process.env.KEPULI_MOCK_FILM_FAILS);
    await sleep(4000);
    const later = 50 - Number(process.env.KEPULI_MOCK_FILM_FAILS);
    assert(asked >= 5 && later === asked, `a film that keeps failing was asked for ${asked} times before the failure was shown, and ${later - asked} times after it`);
  } finally {
    delete process.env.KEPULI_MOCK_FILM_FAILS;
    await evaluate(page, `clearInterval(window.__watch)`).catch(() => {});
  }
  return { ok: true, detail: `audio "${first.audio}", video "${first.video}", ${first.size}, "${first.playback}", only once asked for in Settings, after the credits and kept over a reload; TMDb ${first.tmdb}; ${first.similar.join(', ')}; watched and unwatched from the menu; a film that does not play "${warned}"` };
}
