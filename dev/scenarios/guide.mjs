// Scenarios of dev/playcheck.mjs: the programme guide, its search and the reminders.
// Run by name, `node dev/playcheck.mjs <name>`; what each one is for is said
// over it, and in the list at the top of dev/playcheck.mjs.

import { startMockServer, MOCK_PORT, sleep, evaluate, waitFor, runner, ACTIVE_GROUP, CONNECTED, NOW_TITLE, PLAYING, click, openLiveList, playFirstChannel, pressKey } from './shared.mjs';

/**
 * The reminders set are listed at the head of History under "Upcoming",
 * the soonest first, and are a kind of their own in its sidebar. A
 * reminder used to be a bell in the guide and nowhere else. The row's
 * menu takes one back, a press goes to its channel, and the last one gone
 * takes the kind with it.
 */
export async function upcoming(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  await openLiveList(page, 5);
  // Something watched, so that the history has rows of its own below.
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await waitFor(page, PLAYING, 'a channel for the history', 40000);
  const key = await evaluate(page, `import('./js/config.js').then((c) => c.remindersStorageKey())`);
  try {
    const set = await evaluate(page, `Promise.all([import('./js/state.js'), import('./js/coversui.js')]).then(async ([s, u]) => { const now = Date.now(), H = 3600e3; const ch = (i) => u.stripItem(s.state.rows[i]);
      const list = [{ channel: ch(1), title: 'Later Tonight', start: now + 2 * H, stop: now + 3 * H }, { channel: ch(4), title: 'Tomorrow Morning', start: now + 26 * H, stop: now + 27 * H }, { channel: ch(3), title: 'In A Moment', start: now + 0.4 * H, stop: now + H }];
      await chrome.storage.local.set({ ${JSON.stringify(key)}: list });
      return { channels: [ch(3).n, ch(1).n, ch(4).n], watched: s.state.recents.length }; })`);
    await evaluate(page, `document.querySelector('#tabs [data-tab="recent"]').click()`);
    await waitFor(page, `document.querySelectorAll('#list .row-remind').length === 3`, 'the three reminders in the history');
    const sidebar = () => evaluate(page, `[...document.querySelectorAll('#groups .group')].map((g) => g.textContent.split(/\\s+/).join(''))`);
    const view = () => evaluate(page, `({ headings: [...document.querySelectorAll('#list .daysep-label')].map((n) => n.textContent), rows: [...document.querySelectorAll('#list .row')].map((r) => (r.classList.contains('row-remind') ? 'R ' : '') + r.querySelector('.row-name').textContent), first: document.querySelector('#list .row-remind .row-sub')?.textContent, hash: location.hash })`);
    const all = await view();
    assert(all.headings[0] === 'Upcoming' && JSON.stringify(all.rows.slice(0, 3)) === JSON.stringify(['R In A Moment', 'R Later Tonight', 'R Tomorrow Morning']) && all.rows.length > 3 && !all.rows[3].startsWith('R '),
      `the head of the history: ${JSON.stringify(all)}`);
    assert(all.first.endsWith(`, ${set.channels[0]}`) && /\d[.:]\d\d–\d/.test(all.first), `a reminder's line: "${all.first}"`);
    const kinds = await sidebar();
    assert(kinds[0] === `All${set.watched}` && kinds[1] === 'Upcoming3', `the sidebar: ${JSON.stringify(kinds)}`);
    // The kind alone, and in the address.
    await evaluate(page, `[...document.querySelectorAll('#groups .group')].find((g) => g.textContent.includes('Upcoming')).click()`);
    await waitFor(page, `location.hash.includes('kind=upcoming')`, 'Upcoming in the address');
    const alone = await view();
    assert(alone.rows.length === 3 && alone.rows.every((r) => r.startsWith('R ')), `Upcoming alone: ${JSON.stringify(alone)}`);
    // The row's menu takes a reminder back, from the list and the store.
    await evaluate(page, `document.querySelector('#list .row-remind .row-more').click()`);
    await waitFor(page, `document.querySelector('.row-menu button')`, 'the reminder\'s menu');
    const menu = await evaluate(page, `[...document.querySelectorAll('.row-menu button')].map((b) => b.textContent)`);
    assert(JSON.stringify(menu) === JSON.stringify(['Go to channel', 'Cancel reminder']), `the reminder's menu: ${JSON.stringify(menu)}`);
    await evaluate(page, `document.querySelectorAll('.row-menu button')[1].click()`);
    await waitFor(page, `document.querySelectorAll('#list .row-remind').length === 2`, 'the reminder off the list');
    const stored = await evaluate(page, `chrome.storage.local.get(${JSON.stringify(key)}).then((d) => (d[${JSON.stringify(key)}] || []).map((r) => r.title))`);
    assert(JSON.stringify(stored.sort()) === JSON.stringify(['Later Tonight', 'Tomorrow Morning']) && (await sidebar())[1] === 'Upcoming2', `after Cancel reminder: stored ${JSON.stringify(stored)}, sidebar ${JSON.stringify(await sidebar())}`);
    // A press goes to the channel.
    await evaluate(page, `document.querySelector('#list .row-remind').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('now-title').textContent === ${JSON.stringify(set.channels[1])}`, `the channel of the reminder pressed (${set.channels[1]})`, 20000);
    // The last ones gone, as when they are said: the kind goes, and All is chosen.
    await evaluate(page, `chrome.storage.local.set({ ${JSON.stringify(key)}: [] })`);
    await waitFor(page, `!document.querySelector('#list .row-remind') && !location.hash.includes('kind=')`, 'back to All without reminders');
    const after = await sidebar();
    assert(!after.some((k) => k.startsWith('Upcoming')) && after[0].startsWith('All'), `the sidebar without reminders: ${JSON.stringify(after)}`);
    return { ok: true, detail: `three reminders at the head of the history, the soonest first ("${all.first}"); Upcoming 3 in the sidebar beside All ${set.watched}, alone under ${alone.hash}; the row's menu cancelled one; a press played ${set.channels[1]}; none left took the kind away` };
  } finally {
    await evaluate(page, `chrome.storage.local.remove(${JSON.stringify(key)})`).catch(() => {});
  }
}

/**
 * The programme guide's strip over the list and the header over the
 * picture beside it end on one line, at any text size: the button's height
 * made the one 0.4 px taller at 16 px and 8 px shorter at 20.
 */
export async function headline(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await openLiveList(page, 3);
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await waitFor(page, PLAYING, 'the channel', 40000);
  const seen = [];
  try {
    for (const size of [16, 17.6, 20]) {
      await evaluate(page, `document.documentElement.style.fontSize = '${size}px'`);
      await sleep(400);
      // The fold's heading and the line under it (its box's, 1 px) against the header with its own line.
      const [fold, head] = await evaluate(page, `['#channel-filters > summary', '.stagehead'].map((s) => +document.querySelector(s).getBoundingClientRect().bottom.toFixed(2))`);
      const tools = +(fold + 1).toFixed(2);
      assert(Math.abs(tools - head) < 0.05, `at ${size} px the list's fold ends at ${tools} and the header at ${head}`);
      seen.push(`${size} px: ${tools}`);
    }
  } finally {
    await evaluate(page, `document.documentElement.style.fontSize = ''`);
  }
  return { ok: true, detail: `both end on one line (${seen.join(', ')})` };
}

/**
 * The channel's logo before its name above the picture, the same image its
 * row shows; a film has none there.
 */
export async function nowlogo(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const read = () => evaluate(page, `(() => { const n = document.getElementById('now-logo'); const img = n.querySelector('img');
    return { shown: !n.hidden && n.getClientRects().length > 0, src: img ? img.src : '', title: document.getElementById('now-title').textContent }; })()`);
  await playFirstChannel(page);
  const channel = await read();
  const row = await evaluate(page, `(() => { const r = document.querySelector('#list .row.playing, #list .row[aria-current]') || document.querySelectorAll('#list .row')[0]; const img = r.querySelector('img'); return img ? img.src : ''; })()`);
  assert(channel.shown && channel.src && channel.src === row, `the channel: ${JSON.stringify(channel)}, its row's logo ${row}`);
  await evaluate(page, `document.querySelector('[data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1 && document.getElementById('list-progress').hidden`, 'movie rows');
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await waitFor(page, PLAYING, 'the film');
  const film = await read();
  assert(!film.shown, `a film shows a logo: ${JSON.stringify(film)}`);
  return { ok: true, detail: `"${channel.title}" with its row's logo; "${film.title}" without one` };
}

export async function programmes(page, { requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  await openLiveList(page, 3);
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'guide');
  // Yesterday on are buttons; the archive's older days are in the Earlier menu.
  assert(await evaluate(page, `document.querySelectorAll('#epg-days button').length + Math.max(0, (document.querySelector('.epg-earlier')?.options.length || 1) - 1) >= 8
    && document.querySelector('#epg-days button')?.textContent === 'yesterday'`), 'archive duration did not extend guide history');
  const search = async (query, period = 'upcoming') => {
    await evaluate(page, `document.getElementById('programme-panel').dataset.state = ''`);
    await evaluate(page, `document.getElementById('programme-query').value=${JSON.stringify(query)}; document.getElementById('programme-period').value=${JSON.stringify(period)}; document.getElementById('programme-form').requestSubmit()`);
    await waitFor(page, `document.getElementById('programme-panel').dataset.state === 'done'`, 'programme search');
  };
  await search('Ice hockey');
  // Grouped by channel: a heading with the logo and the name, then its programmes.
  const grouped = await evaluate(page, `(() => {
    const heads = [...document.querySelectorAll('.psr-head')];
    return { heads: heads.length, rows: document.querySelectorAll('.psr-row').length, logo: !!heads[0]?.querySelector('.psr-logo'),
      firstIsHead: document.querySelector('.psr-head, .psr-row')?.classList.contains('psr-head'), count: document.getElementById('programme-status').textContent.split(', ')[0].replace(/[^0-9]/g, '') }; })()`);
  assert(grouped.heads > 0 && grouped.rows > 0 && grouped.logo && grouped.firstIsHead && Number(grouped.count) > 0, `programme title search, by channel: ${JSON.stringify(grouped)}`);
  assert(await evaluate(page, `getComputedStyle(document.getElementById('epg-body')).display === 'none'`), 'grid not replaced by programme results');
  const before = requests.filter((r) => r.includes('get_simple_data_table')).length;
  await search('behind the scenes');
  assert(await evaluate(page, `document.querySelectorAll('.psr-row').length > 0`), 'description search found no results');
  assert(requests.filter((r) => r.includes('get_simple_data_table')).length === before, 'repeated search refetched cached full tables');
  await search('No-such-programme-38472');
  const empty = await evaluate(page, `({ status: document.getElementById('programme-status').textContent, notice: document.getElementById('programme-empty').hidden ? null : document.getElementById('programme-empty').textContent, list: document.getElementById('programme-results').hidden })`);
  assert(empty.status.startsWith('Results: 0,') && !/finished/i.test(empty.status) && empty.notice?.includes('No-such-programme-38472') && empty.list, `an empty search: ${JSON.stringify(empty)}`);
  // A channel's own name finds it, though no programme on it is called so.
  const channelName = await evaluate(page, `document.querySelector('#epg-chans-inner .epg-chan-name')?.textContent || ''`);
  await search(channelName);
  const byName = await evaluate(page, `[...document.querySelectorAll('.psr-head strong')].map((h) => h.textContent)`);
  assert(channelName && byName.includes(channelName), `a search for the channel "${channelName}": ${JSON.stringify(byName)}`);
  // One letter finds nearly everything: every channel keeps to its first
  // three programmes and offers the rest, so the next channel is in reach.
  const t0 = Date.now();
  await evaluate(page, `document.getElementById('programme-scope').value = 'all'`);
  await search('a', 'all');
  const took = Date.now() - t0;
  const wide = await evaluate(page, `(() => {
    const shown = [...document.querySelectorAll('#programme-results [data-index]')].sort((x, y) => x.dataset.index - y.dataset.index);
    const head = shown.find((n) => n.matches('button.psr-head'));
    const after = shown.slice(shown.indexOf(head) + 1);
    const firstRows = after.findIndex((n) => !n.matches('.psr-row'));
    return { count: Number(document.getElementById('programme-status').textContent.split(', ')[0].replace(/[^0-9]/g, '')), dom: shown.length, expanded: head?.getAttribute('aria-expanded'),
      n: head?.querySelector('.psr-n').textContent, rows: firstRows, more: after[firstRows]?.textContent, heads: document.querySelectorAll('.psr-head').length };
  })()`);
  assert(wide.count > 200 && wide.expanded === 'false' && wide.rows === 3 && wide.more === `Show all ${wide.n}` && wide.dom < 60,
    `a search for "a": ${JSON.stringify(wide)}`);
  await evaluate(page, `[...document.querySelectorAll('.psr-more')].sort((x, y) => x.dataset.index - y.dataset.index)[0].click()`);
  await sleep(200);
  const opened = await evaluate(page, `(() => { const head = [...document.querySelectorAll('button.psr-head')].sort((x, y) => x.dataset.index - y.dataset.index)[0];
    return { expanded: head.getAttribute('aria-expanded'), focus: document.activeElement?.className }; })()`);
  assert(opened.expanded === 'true' && opened.focus === 'psr-row', `Show all: ${JSON.stringify(opened)}`);
  await evaluate(page, `[...document.querySelectorAll('button.psr-head')].sort((x, y) => x.dataset.index - y.dataset.index)[0].click()`);
  await sleep(200);
  assert(await evaluate(page, `[...document.querySelectorAll('button.psr-head')].sort((x, y) => x.dataset.index - y.dataset.index)[0].getAttribute('aria-expanded') === 'false'
    && document.activeElement?.matches('button.psr-head')`), 'the heading did not fold its channel back');
  await evaluate(page, `document.getElementById('programme-scope').value = 'group'`);
  await search('News', 'past');
  await evaluate(page, `document.querySelector('.psr-row').click()`);
  await waitFor(page, `document.querySelector('#epgv-slot b')`, 'search result detail');
  await evaluate(page, `document.getElementById('programme-clear').click()`);
  assert(await evaluate(page, `!document.getElementById('epg-body').hidden && document.getElementById('programme-panel').hidden`), 'return to guide failed');
  // The field has the row to itself and searches as it is typed into: no
  // button, and the two choices are at the results' foot, where a change
  // is asked at once. One letter asks nothing, an emptied field puts the
  // guide back.
  const type = (text) => evaluate(page, `(() => { const f = document.getElementById('programme-query'); f.value = ${JSON.stringify(text)}; f.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  // (the field's own cross, js/clearfield.js, is the field's, not a control of the search)
  const form = await evaluate(page, `({ controls: [...document.querySelectorAll('#programme-form select, #programme-form button:not(.field-clear)')].map((n) => n.id).join(),
    foot: [...document.querySelectorAll('#programme-panel .programme-foot select')].map((n) => n.id), period: document.getElementById('programme-period').options[0].value })`);
  await evaluate(page, `(document.getElementById('programme-period').value = 'upcoming', true)`);
  // (beside the field only the guide's favourites switch, which is not the search's)
  assert(form.controls === 'epg-favs' && form.foot.join() === 'programme-scope,programme-period' && form.period === 'upcoming', `the search's row and foot: ${JSON.stringify(form)}`);
  await type('N');
  await sleep(700);
  assert(await evaluate(page, `document.getElementById('programme-panel').hidden`), 'one letter searched');
  await evaluate(page, `document.getElementById('programme-panel').dataset.state = ''`);
  await type('News');
  await waitFor(page, `!document.getElementById('programme-panel').hidden && document.getElementById('programme-panel').dataset.state === 'done' && document.querySelectorAll('.psr-row').length > 0`, 'a search as it is typed');
  const upcoming = await evaluate(page, `document.getElementById('programme-status').textContent`);
  await evaluate(page, `(() => { const panel = document.getElementById('programme-panel'), s = document.getElementById('programme-period'); panel.dataset.state = ''; s.value = 'past'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await waitFor(page, `document.getElementById('programme-panel').dataset.state === 'done'`, 'the search again for the past');
  const past = await evaluate(page, `document.getElementById('programme-status').textContent`);
  assert(past !== upcoming, `a change of period at the foot searched nothing anew: "${upcoming}" and "${past}"`);
  await type('');
  await sleep(300);
  assert(await evaluate(page, `!document.getElementById('epg-body').hidden && document.getElementById('programme-panel').hidden`), 'an emptied field left the results up');
  await evaluate(page, `(document.getElementById('programme-period').value = 'upcoming', true)`);
  return { ok: true, detail: `archive-length guide; title/description search by channel (${grouped.heads} channels, ${grouped.rows} programmes), cached repeat, empty results with the notice, the channel "${channelName}" by its name, a search for "a" (${wide.count} results in ${took} ms, ${wide.heads} channels painted, ${wide.dom} rows in the DOM) with Show all and the fold, past results and return to grid` };
}

/**
 * The guide keeps its place when the list repaints with the same channels
 * — a change of language here — and says its days and the programme
 * search's line in the new language.
 */
export async function guidekeep(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const language = async (lang) => {
    await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('setup').open`, 'the settings dialog', 5000);
    await evaluate(page, `document.querySelector('#setup-tabs [data-panel="general"]').click()`);
    await evaluate(page, `(() => { const c = document.getElementById('f-lang'); c.value = '${lang}'; c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await evaluate(page, `document.getElementById('f-save').click()`, { gesture: true });
    await waitFor(page, `document.documentElement.lang === '${lang}' && !document.getElementById('setup').open`, `the language ${lang}`);
    await sleep(800);
  };
  await openLiveList(page, 3);
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'guide');
  await evaluate(page, `(() => { const s = document.getElementById('epg-group'); s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor(page, `document.querySelectorAll('#epg-chans-inner .epg-chan').length > 8 && document.getElementById('list-progress').hidden`, 'all channels in the guide');
  await sleep(500);
  await evaluate(page, `document.getElementById('epg-scroll').scrollTop = 300`);
  await sleep(400);
  await evaluate(page, `document.querySelector('#epg-chans-inner [data-row="9"]').click()`);
  await sleep(300);
  const place = () => evaluate(page, `({ top: document.getElementById('epg-scroll').scrollTop,
    cursor: document.querySelector('#epg-chans-inner .epg-chan.cursor .epg-chan-name')?.title || null,
    day: document.querySelector('#epg-days button')?.textContent })`);
  const before = await place();
  assert(before.top > 100 && before.cursor && before.day === 'yesterday', `the guide before: ${JSON.stringify(before)}`);
  await language('fi');
  const after = await place();
  assert(Math.abs(after.top - before.top) < 2 && after.cursor === before.cursor, `the repaint moved the guide: ${JSON.stringify({ before, after })}`);
  assert(after.day === 'eilen', `the day buttons kept the old language: ${JSON.stringify(after)}`);
  await evaluate(page, `document.getElementById('programme-query').value = 'News'; document.getElementById('programme-scope').value = 'group'; document.getElementById('programme-form').requestSubmit()`);
  await waitFor(page, `document.getElementById('programme-panel').dataset.state === 'done' && document.getElementById('programme-status').textContent.includes('ohjelmatiedot tarjoavalta')`, 'the Finnish programme search', 60000);
  await language('en');
  const status = await evaluate(page, `({ text: document.getElementById('programme-status').textContent, shown: !document.getElementById('programme-panel').hidden })`);
  assert(status.shown && status.text.includes('channels with programme data searched'), `the programme search after the switch: ${JSON.stringify(status)}`);
  await evaluate(page, `document.getElementById('programme-clear').click()`);
  return { ok: true, detail: `scroll ${before.top} px and ${before.cursor} kept over a language switch; days said "${after.day}"; the search line followed back to English` };
}

export async function reminders(page) {
  await openLiveList(page, 2);
  await evaluate(page, `document.getElementById('list').focus()`);
  await pressKey(page, 'g', 'KeyG', 71);
  await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelectorAll('.epg-prog').length > 0`, 'the guide');
  await pressKey(page, 'ArrowRight', 'ArrowRight', 39);
  await waitFor(page, `[...document.querySelectorAll('#epgv-actions button')].some((b) => b.textContent === 'Remind me')`, 'Remind me on an upcoming programme');
  await evaluate(page, `[...document.querySelectorAll('#epgv-actions button')].find((b) => b.textContent === 'Remind me').click()`);
  await waitFor(page, `document.querySelectorAll('.epg-prog.remind').length === 1`, 'the bell in the grid');
  const findStored = `chrome.storage.local.get(null).then((all) => Object.entries(all).find(([key]) => key.startsWith('reminders')))`;
  await waitFor(page, findStored, 'the reminder in storage', 5000).catch(() => {});
  const stored = await evaluate(page, findStored);
  if (!stored || stored[1].length !== 1) return { ok: false, detail: `stored: ${JSON.stringify(stored)}` };
  // Due in half a minute: the reload finds it inside its minute and says it.
  // The open player sees the stored list change and may say it first — the
  // change is another tab's to it — and then the reload finds it said.
  const [key, list] = stored;
  list[0].start = Date.now() + 30000;
  list[0].stop = Date.now() + 600000;
  await evaluate(page, `chrome.storage.local.set({ ${JSON.stringify(key)}: ${JSON.stringify(list)} })`);
  // Notifications allowed, where the test browser grants them to a script:
  // the reminder is then said as one of the system's as well, with the
  // player in sight, which background.js records under the notice's id.
  const notices = () => evaluate(page, `chrome.storage.local.get('reminderNotices').then((d) => Object.keys(d.reminderNotices || {}))`);
  await evaluate(page, `chrome.storage.local.remove('reminderNotices')`);
  const allowed = await Promise.race([
    evaluate(page, `chrome.permissions.request({ permissions: ['notifications'] }).then((on) => import('./js/remindersui.js').then((m) => m.loadNotifying()).then(() => on))`, { gesture: true }).catch(() => false),
    sleep(4000).then(() => false),
  ]);
  runner.newWindowAfter = true;   // see the runner: no full screen in the CI's Chrome after this scenario
  const sayingIt = `!document.getElementById('toast').hidden && document.getElementById('toast-text').textContent.includes(${JSON.stringify(list[0].title)})`;
  await sleep(1000);
  if (!await evaluate(page, sayingIt)) {
    await page.call('Page.reload');
    await waitFor(page, CONNECTED, 'the connection after the reload');
  }
  await waitFor(page, `!document.getElementById('toast').hidden && document.getElementById('toast-text').textContent.includes(${JSON.stringify(list[0].title)})`, 'the reminder');
  const said = await evaluate(page, `document.getElementById('toast-text').textContent`);
  let noticed = 'notifications not allowed to a script here: the system\'s notice unchecked';
  if (allowed) {
    await waitFor(page, `chrome.storage.local.get('reminderNotices').then((d) => Object.keys(d.reminderNotices || {}).some((id) => id.startsWith('reminder:${list[0].channel.id}:')))`, 'the system\'s notification of the reminder said in the player', 8000);
    noticed = `also as the system's notification (${(await notices()).length})`;
    await evaluate(page, `chrome.permissions.remove({ permissions: ['notifications'] })`).catch(() => {});
  }
  await evaluate(page, `document.querySelector('#toast .toast-action').click()`, { gesture: true });
  await waitFor(page, PLAYING, 'the channel from Watch');
  const left = await evaluate(page, `chrome.storage.local.get(${JSON.stringify(key)}).then((got) => got[${JSON.stringify(key)}].length)`);
  const playing = await evaluate(page, NOW_TITLE);
  // A reminder's notification clicked: background.js leaves the channel
  // under "watchAsked", and the player of that account plays it.
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await waitFor(page, `!(${PLAYING})`, 'the player stopped', 5000);
  await evaluate(page, `chrome.storage.local.set({ watchAsked: { channel: ${JSON.stringify(list[0].channel)}, account: ${JSON.stringify(key.slice('reminders:'.length))}, at: Date.now() } })`);
  await waitFor(page, PLAYING, 'the channel asked for by a notification');
  const asked = await evaluate(page, `chrome.storage.local.get('watchAsked').then((d) => 'watchAsked' in d)`);
  // Clicked while the player connects again (another account chosen, Clear
  // cache, Retry): the lists are not there yet, and the connection ends by
  // looking for the record. It was looked for at the start alone, so the
  // click played nothing and its record stayed in storage. Every request
  // waits here, so that the click falls inside the connection.
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await waitFor(page, `!(${PLAYING})`, 'the player stopped', 5000);
  const during = await evaluate(page, `(async () => { const s = await import('./js/state.js'), real = window.fetch;
    window.fetch = (...args) => new Promise((resolve) => setTimeout(resolve, 700)).then(() => real(...args));
    const connected = s.connect({ silent: true });
    const waiting = !s.state.lib;
    await chrome.storage.local.set({ watchAsked: { channel: ${JSON.stringify(list[0].channel)}, account: ${JSON.stringify(key.slice('reminders:'.length))}, at: Date.now() } });
    await new Promise((resolve) => setTimeout(resolve, 200));
    const still = !s.state.lib, early = Boolean(s.state.playing);
    window.fetch = real;
    return { waiting, still, early, connected: await connected }; })()`, { gesture: true });
  await waitFor(page, PLAYING, 'the channel asked for while the player connected again');
  const again = { title: await evaluate(page, NOW_TITLE), kept: await evaluate(page, `chrome.storage.local.get('watchAsked').then((d) => 'watchAsked' in d)`) };
  // Not before the lists are there: started at once, at a cold start, it has no connection to play by.
  const reconnected = during.waiting && during.still && !during.early && during.connected && again.title === list[0].channel.n && !again.kept;
  // A notification of another account in the list: that account is taken
  // into use and the channel plays there. The click did nothing at all.
  const other = await startMockServer(MOCK_PORT + 1);
  let switched;
  try {
    await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
    await waitFor(page, `!(${PLAYING})`, 'the player stopped', 5000);
    const otherKey = await evaluate(page, `(async () => { const store = await import('./js/config.js'); const { state } = await import('./js/state.js');
      const second = { ...state.config, id: 'second', name: 'Second', port: '${MOCK_PORT + 1}' };
      await store.recordAccount(second);
      state.accounts = await store.loadAccounts();
      const key = store.accountKey(second);
      await chrome.storage.local.set({ watchAsked: { channel: ${JSON.stringify(list[0].channel)}, account: key, at: Date.now() } });
      return key; })()`, { gesture: true });
    await waitFor(page, `import('./js/config.js').then((store) => store.currentAccount() === ${JSON.stringify(otherKey)}) && ${PLAYING}`, 'the other account taken into use and its channel playing', 30000);
    switched = { title: await evaluate(page, NOW_TITLE), kept: await evaluate(page, `chrome.storage.local.get('watchAsked').then((d) => 'watchAsked' in d)`) };
  } finally {
    other.closeAllConnections();
    await new Promise((resolve) => other.close(resolve));
  }
  if (switched.title !== list[0].channel.n || switched.kept) throw new Error(`a notification of another account in the list: ${JSON.stringify(switched)}`);
  return { ok: left === 0 && playing === list[0].channel.n && !asked && reconnected,
    detail: `"${said}"; ${noticed}; Watch played ${playing}; reminders left ${left}; a notification's click played it again, and one made while the player connected again ${reconnected ? 'played it once the lists were there' : `did not: ${JSON.stringify({ during, again })}`}; one of another account in the list took that account into use and played` };
}

/**
 * A click in the guide's grid answers as one in its search results: a
 * programme that has ended or is still to come is only chosen, and the
 * preview offers its catch-up or a reminder; one on now plays the channel
 * at once. The grid used to start the channel live for any programme.
 */
export async function guideclick(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const guide = `(await import('./js/guideui.js'))`;
  const app = `(await import('./js/state.js'))`;
  const playing = () => evaluate(page, `(async () => { const { state } = ${app}; return { live: state.playing && !state.catchup ? String(state.playing.id) : null, catchup: Boolean(state.catchup) }; })()`);
  const actions = () => evaluate(page, `[...document.querySelectorAll('#epgv-actions button')].map((b) => b.textContent)`);
  // Marks the first drawn programme of a kind and answers its channel's id.
  const mark = (kind) => evaluate(page, `(async () => { const { grid } = ${guide}; const now = Date.now();
    for (const node of document.querySelectorAll('#epg-canvas .epg-prog:not(.vacant)')) {
      const ch = grid.channels[Number(node.dataset.row)]; if (!ch) continue;
      const p = ((grid.epg && grid.epg.listings(ch.id)) || []).find((x) => x.start === Number(node.dataset.start)); if (!p) continue;
      const ok = ${JSON.stringify(kind)} === 'past' ? p.stop <= now && ch.archive > 0 && p.start >= now - ch.archive * 86400e3
        : ${JSON.stringify(kind)} === 'now' ? p.start <= now && now < p.stop : p.start > now;
      if (ok) { window.__guideclick = { row: node.dataset.row, start: node.dataset.start }; return String(ch.id); }
    }
    return null; })()`);
  // Looked up again at the click: the grid redraws its nodes as it scrolls.
  const clickMarked = () => evaluate(page, `(() => { const { row, start } = window.__guideclick;
    document.querySelector('#epg-canvas .epg-prog[data-row="' + row + '"][data-start="' + start + '"]').click(); })()`, { gesture: true });

  await openLiveList(page, 3);
  await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide');
  await waitFor(page, `document.querySelectorAll('#epg-canvas .epg-prog:not(.vacant)').length > 3`, 'the grid drawn', 10000);
  // A row without programmes: its words in the middle of the row, its box
  // over the whole gap (the empty lists' padding and width got at both).
  const vacant = await evaluate(page, `(async () => { const { grid } = ${guide}; const now = Date.now();
    const node = document.getElementById('epg-canvas').appendChild(grid.gap(0, now - 2 * 3600e3, now + 2 * 3600e3, 'No programme data'));
    const box = node.getBoundingClientRect(); const words = node.firstElementChild.getBoundingClientRect(); const wide = parseFloat(node.style.width); node.remove();
    return { off: Math.abs(box.y + box.height / 2 - words.y - words.height / 2), short: wide - box.width }; })()`);
  assert(vacant.off <= 1 && vacant.short <= 1, `a row without programmes: ${JSON.stringify(vacant)}`);
  const before = await playing();

  // The grid opens at the present; earlier programmes are drawn once it scrolls back.
  let pastChannel = await mark('past');
  for (let i = 0; !pastChannel && i < 6; i++) {
    await evaluate(page, `(() => { const s = document.getElementById('epg-scroll'); s.scrollLeft -= s.clientWidth / 2; s.dispatchEvent(new Event('scroll')); })()`);
    await sleep(300);
    pastChannel = await mark('past');
  }
  assert(pastChannel, 'no ended programme of a channel with an archive drawn in the grid');
  const idle = await (async () => { await sleep(800); return playing(); })();
  assert(idle.live === before.live, `a channel started before any click: ${JSON.stringify({ before, idle })}`);
  await clickMarked();
  await sleep(800);
  const afterPast = await playing();
  const pastActions = await actions();
  assert(afterPast.live === before.live && !afterPast.catchup, `a click on an ended programme started the channel: ${JSON.stringify({ before, afterPast })}`);
  assert(pastActions.includes('Watch catch-up'), `the preview of an ended programme: ${JSON.stringify(pastActions)}`);

  assert(await mark('future'), 'no programme to come drawn in the grid');
  await clickMarked();
  await sleep(800);
  const afterFuture = await playing();
  assert(afterFuture.live === before.live && !afterFuture.catchup && (await actions()).includes('Remind me'),
    `a click on a programme to come: ${JSON.stringify({ afterFuture, actions: await actions() })}`);

  const nowChannel = await mark('now');
  assert(nowChannel, 'no programme on now drawn in the grid');
  await clickMarked();
  await waitFor(page, `(async () => { const { state } = ${app}; return String(state.playing?.id) === ${JSON.stringify(nowChannel)} && !state.catchup; })()`, 'the channel on now playing');
  return { ok: true, detail: `an ended programme offered ${JSON.stringify(pastActions)} and played nothing, one to come offered Remind me, one on now played its channel` };
}

/**
 * The guide's search results answer as the grid does. The arrows walk them
 * from the search field down and each one reached is the programme the
 * panel beside describes; a click on a programme that has ended or is
 * still to come only chooses it (Watch catch-up, Remind me) and does
 * not start the channel live; one on now plays at once; Enter on an ended
 * programme of a channel with an archive plays the recording. The first
 * Escape clears the search and leaves the guide open, the second closes it,
 * from the search field as from the results.
 */
export async function programmekeys(page, { requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const guide = `(await import('./js/guideui.js'))`;
  const app = `(await import('./js/state.js'))`;
  const enter = async () => {
    await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
    await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  };
  const playing = () => evaluate(page, `(async () => { const { state } = ${app}; return { live: state.playing && !state.catchup ? String(state.playing.id) : null, catchup: state.catchup ? String(state.catchup.channel?.id) : null }; })()`);
  const actions = () => evaluate(page, `[...document.querySelectorAll('#epgv-actions button')].map((b) => b.textContent)`);
  const search = async (query) => {
    await evaluate(page, `document.getElementById('programme-panel').dataset.state = ''`);
    await evaluate(page, `document.getElementById('programme-query').value=${JSON.stringify(query)}; document.getElementById('programme-period').value='all'; document.getElementById('programme-scope').value='group'; document.getElementById('programme-form').requestSubmit()`);
    await waitFor(page, `document.getElementById('programme-panel').dataset.state === 'done'`, 'the programme search');
  };
  // The first result of a kind: ended on a channel with an archive, on now, still to come.
  const find = (kind) => evaluate(page, `(async () => { const { programmeSearch: ps } = ${guide}; const now = Date.now();
    return ps.items.findIndex((it) => it.programme && (${JSON.stringify(kind)} === 'past' ? it.programme.stop <= now && it.channel.archive > 0 && it.programme.start >= now - it.channel.archive * 86400e3
      : ${JSON.stringify(kind)} === 'now' ? it.programme.start <= now && now < it.programme.stop : it.programme.start > now)); })()`);
  const rowAt = (i) => `(async () => { const { programmeSearch: ps } = ${guide}; ps.list.scrollToIndex(${i}); ps.list.paint({ reuse: true });
    return document.querySelector('#programme-results [data-index="${i}"]'); })()`;
  const titleAt = (i) => evaluate(page, `(async () => (${guide}).programmeSearch.items[${i}].programme.title)()`);

  await openLiveList(page, 3);
  await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide');
  await search('a');
  // Every channel's programmes in full, so that each kind is among the items:
  // folded, a channel shows its first three, which are all in the past.
  await evaluate(page, `(async () => { const { programmeSearch: ps } = ${guide}; for (const r of ps.results) ps.expanded.add(String(r.channel.id)); ps.show(ps.results); })()`);
  const before = await playing();

  // The arrows, from the field into the results and down them.
  await evaluate(page, `document.getElementById('programme-query').focus()`);
  await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
  const first = await evaluate(page, `({ index: document.activeElement?.dataset.index, cls: document.activeElement?.className })`);
  await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
  await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
  const third = await evaluate(page, `({ index: Number(document.activeElement?.dataset.index), cls: document.activeElement?.className, slot: document.querySelector('#epgv-slot b')?.textContent })`);
  assert(first.index != null && third.index > Number(first.index), `the arrows did not walk the results: ${JSON.stringify({ first, third })}`);
  if (third.cls === 'psr-row') {
    const title = await titleAt(third.index);
    assert(third.slot === title, `the panel does not describe the programme reached: "${third.slot}" for "${title}"`);
  }
  await pressKey(page, 'ArrowUp', 'ArrowUp', 38);
  assert(await evaluate(page, `Number(document.activeElement?.dataset.index)`) < third.index, 'ArrowUp did not go back');

  // A click on an ended programme chooses it: the recording on offer, nothing live.
  const past = await find('past');
  assert(past >= 0, 'no ended programme on a channel with an archive among the results');
  await evaluate(page, `${rowAt(past)}.then((row) => row.click())`, { gesture: true });
  await sleep(800);
  const afterPast = await playing();
  const pastActions = await actions();
  assert(afterPast.live === before.live && !afterPast.catchup, `a click on an ended programme started the channel: ${JSON.stringify({ before, afterPast })}`);
  assert(pastActions.includes('Watch catch-up') && await evaluate(page, `document.querySelector('#epgv-slot b')?.textContent`) === await titleAt(past),
    `the preview of an ended programme: ${JSON.stringify(pastActions)}`);

  // A programme still to come: Remind me, nothing live.
  const future = await find('future');
  assert(future >= 0, 'no programme to come among the results');
  await evaluate(page, `${rowAt(future)}.then((row) => row.click())`, { gesture: true });
  await sleep(800);
  const afterFuture = await playing();
  assert(afterFuture.live === before.live && !afterFuture.catchup && (await actions()).includes('Remind me'),
    `a click on a programme to come: ${JSON.stringify({ afterFuture, actions: await actions() })}`);

  // On now: plays at once in the corner.
  const now = await find('now');
  assert(now >= 0, 'no programme on now among the results');
  const nowChannel = await evaluate(page, `(async () => String((${guide}).programmeSearch.items[${now}].channel.id))()`);
  await evaluate(page, `${rowAt(now)}.then((row) => row.click())`, { gesture: true });
  await waitFor(page, `(async () => { const { state } = ${app}; return String(state.playing?.id) === ${JSON.stringify(nowChannel)} && !state.catchup; })()`, 'the channel on now playing');

  // Enter on the ended programme: its recording.
  const archived = requests.filter((r) => r.startsWith('/timeshift/')).length;
  await evaluate(page, `${rowAt(past)}.then((row) => row.focus())`);
  await enter();
  await waitFor(page, `(async () => Boolean(${app}.state.catchup))()`, 'the recording after Enter', 10000);
  // The request reaches the server a moment after the state says catch-up:
  // asked at once, a slower machine (CI) had not sent it yet.
  for (let i = 0; i < 50 && requests.filter((r) => r.startsWith('/timeshift/')).length <= archived; i++) await sleep(100);
  assert(requests.filter((r) => r.startsWith('/timeshift/')).length > archived, 'Enter did not ask for the archive');

  // Escape: the search first, then the guide.
  await evaluate(page, `${rowAt(past)}.then((row) => row.focus())`);
  await pressKey(page, 'Escape', 'Escape', 27);
  await sleep(200);
  const once = await evaluate(page, `({ guide: document.getElementById('main').classList.contains('guide'), panel: document.getElementById('programme-panel').hidden, query: document.getElementById('programme-query').value, grid: !document.getElementById('epg-body').hidden })`);
  assert(once.guide && once.panel && !once.query && once.grid, `the first Escape from the results: ${JSON.stringify(once)}`);
  await pressKey(page, 'Escape', 'Escape', 27);
  await sleep(200);
  assert(!(await evaluate(page, `document.getElementById('main').classList.contains('guide')`)), 'the second Escape did not close the guide');

  // The same from the search field, with words typed and not yet searched.
  await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide again');
  await evaluate(page, `(() => { const q = document.getElementById('programme-query'); q.focus(); q.value = 'News'; })()`);
  await pressKey(page, 'Escape', 'Escape', 27);
  await sleep(200);
  const field = await evaluate(page, `({ guide: document.getElementById('main').classList.contains('guide'), query: document.getElementById('programme-query').value })`);
  assert(field.guide && !field.query, `Escape in the search field: ${JSON.stringify(field)}`);
  await pressKey(page, 'Escape', 'Escape', 27);
  await sleep(200);
  assert(!(await evaluate(page, `document.getElementById('main').classList.contains('guide')`)), 'the second Escape after the field did not close the guide');
  return { ok: true, detail: `arrows from the field through the results (to ${third.index}) with the panel following; a click on an ended programme offered ${JSON.stringify(pastActions)} and played nothing, one to come offered Remind me, one on now played; Enter on the ended one played its recording; Escape cleared the search, then closed the guide, from the results and from the field` };
}

/**
 * A search that finds nothing says what it did not read: with "Filter
 * countries" keeping one country, the notice counts the countries searched
 * and offers Search all, which finds the channel of a country left out,
 * and Clear search, which goes back to the list. The sidebar's filter and
 * the countries dialog's filter say so when they leave nothing, rather
 * than an empty column.
 */
export async function searchlimit(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const app = `(await import('./js/state.js'))`;
  const names = () => evaluate(page, `[...document.querySelectorAll('#list .row-name')].map((n) => n.title || n.textContent)`);
  const type = (id, value) => evaluate(page, `(() => { const f = document.getElementById(${JSON.stringify(id)}); f.value = ${JSON.stringify(value)}; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await openLiveList(page, 3);
  await click(page, '#groups', 'Finland');
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'Finland');
  const finland = await names();
  await click(page, '#groups', 'Sweden');
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1 && !${JSON.stringify(finland)}.includes(document.querySelector('#list .row-name').title || document.querySelector('#list .row-name').textContent)`, 'Sweden');
  const lower = (s) => s.toLowerCase();
  // A search finds every word anywhere in a name: none of Finland's may hold them all.
  const swedish = (await names()).find((n) => !finland.some((f) => lower(n).split(/\s+/).every((w) => lower(f).includes(w))));
  assert(swedish, 'no Swedish channel to look for');
  try {
    // Finland alone, chosen in the dialog; a filter there that leaves nothing says so.
    await evaluate(page, `document.getElementById('btn-countries').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('countries').open`, 'Filter countries');
    // Choosing a mode leaves the dialog where it is: the status under the
    // list took one line in one mode and two in another, and the centred
    // dialog jumped at each choice (or, at its full height, the list did).
    const heights = await evaluate(page, `(() => { const d = document.getElementById('countries'); const first = d.querySelector('input[name="countries-mode"]:checked');
      const seen = ['favorites', 'chosen', 'all'].map((m) => { d.querySelector('input[value="' + m + '"]').click(); const r = d.getBoundingClientRect(); return [m, Math.round(r.top), Math.round(r.height), Math.round(d.querySelector('.choice-actions').getBoundingClientRect().height)].join(' '); });
      first.click(); return seen; })()`);
    assert(new Set(heights.map((h) => h.replace(/^\S+ /, ''))).size === 1, `the dialog moved between the modes: ${JSON.stringify(heights)}`);
    await type('countries-filter', 'zzqqxx');
    const dialog = await evaluate(page, `({ empty: document.getElementById('countries-empty').hidden ? null : [...document.querySelectorAll('#countries-empty .empty > strong, #countries-empty .empty > div')].map((n) => n.textContent).join(' | '), list: getComputedStyle(document.getElementById('countries-list')).display,
      selectAll: getComputedStyle(document.getElementById('countries-all-row')).display })`);
    assert(dialog.empty === 'No matches | The search “zzqqxx” returned nothing.' && dialog.list === 'none' && dialog.selectAll === 'none', `the dialog's filter with no match: ${JSON.stringify(dialog)}`);
    await type('countries-filter', '');
    assert(await evaluate(page, `getComputedStyle(document.getElementById('countries-all-row')).display !== 'none'`), '"Select all" stayed away after the filter was cleared');
    // "Select all" ticks at the first click, from "All countries" too:
    // choosing the mode set the box back from the rows before it was read.
    const selectAll = await evaluate(page, `(() => { document.querySelector('#countries input[value="all"]').click(); const box = document.getElementById('countries-toggle'); box.click();
      const rows = [...document.querySelectorAll('#countries-list input')]; const seen = { box: box.checked, mode: document.querySelector('#countries input[name="countries-mode"]:checked').value, ticked: rows.filter((r) => r.checked).length, rows: rows.length };
      box.click(); return seen; })()`);
    assert(selectAll.box && selectAll.mode === 'chosen' && selectAll.ticked === selectAll.rows, `"Select all" at the first click: ${JSON.stringify(selectAll)}`);
    await evaluate(page, `document.querySelector('#countries-list .choice-row[data-name="Finland"] input').click(); document.getElementById('countries-save').click()`);
    await waitFor(page, `!document.getElementById('countries').open`, 'the countries saved');
    await sleep(400);
    const total = await evaluate(page, `(async () => ${app}.state.lib.groups.live.length)()`);

    // The sidebar's filter with no match.
    await type('category-filter', 'zzqqxx');
    await sleep(300);
    const side = await evaluate(page, `({ empty: document.getElementById('groups-empty').hidden ? null : [...document.querySelectorAll('#groups-empty .empty > strong, #groups-empty .empty > div')].map((n) => n.textContent).join(' | '), rows: document.querySelectorAll('#groups .group').length })`);
    assert(side.empty === 'No matches | The search “zzqqxx” returned nothing.' && side.rows === 0, `the sidebar's filter with no match: ${JSON.stringify(side)}`);
    await type('category-filter', '');
    await sleep(300);
    assert(await evaluate(page, `document.getElementById('groups-empty').hidden`), 'the sidebar line stayed after the filter was cleared');

    // The Swedish channel searched for: nothing in Finland, and the notice says why.
    await type('search', swedish);
    await waitFor(page, `document.querySelector('#list .empty')`, 'the empty search').catch(async (err) => { throw new Error(`${err.message}: ${swedish} → ${JSON.stringify(await names())}`); });
    const empty = await evaluate(page, `({ text: document.querySelector('#list .empty').textContent, buttons: [...document.querySelectorAll('#list .empty button')].map((b) => b.textContent) })`);
    assert(empty.text.includes(`Categories searched: 1/${total}`) && JSON.stringify(empty.buttons) === '["Search all","Clear search"]', `the empty search: ${JSON.stringify(empty)}`);
    await evaluate(page, `[...document.querySelectorAll('#list .empty button')].find((b) => b.textContent === 'Search all').click()`);
    await waitFor(page, `[...document.querySelectorAll('#list .row-name')].some((n) => (n.title || n.textContent) === ${JSON.stringify(swedish)})`, 'the Swedish channel after Search all');
    // Another search keeps to the filter again, and Clear search ends it.
    await type('search', 'zzqqxx');
    await waitFor(page, `document.querySelector('#list .empty')?.textContent.includes('zzqqxx')`, 'another empty search');
    assert(await evaluate(page, `document.querySelector('#list .empty').textContent.includes('Categories searched')`), 'a new search ran past the filter');
    await evaluate(page, `[...document.querySelectorAll('#list .empty button')].find((b) => b.textContent === 'Clear search').click()`);
    await waitFor(page, `!document.getElementById('search').value && document.querySelectorAll('#list .row').length > 0`, 'the list after Clear search');

    // The guide's search the same way, with the way back to the grid.
    await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide');
    await evaluate(page, `document.getElementById('programme-query').value = 'zzqqxx'; document.getElementById('programme-scope').value = 'all'; document.getElementById('programme-form').requestSubmit()`);
    await waitFor(page, `document.getElementById('programme-panel').dataset.state === 'done'`, 'the guide search');
    const guide = await evaluate(page, `({ text: document.getElementById('programme-empty').textContent, buttons: [...document.querySelectorAll('#programme-empty button')].map((b) => b.textContent) })`);
    assert(guide.text.includes(`Categories searched: 1/${total}`) && JSON.stringify(guide.buttons) === '["Search all","Clear search"]', `the guide's empty search: ${JSON.stringify(guide)}`);
    await evaluate(page, `[...document.querySelectorAll('#programme-empty button')].find((b) => b.textContent === 'Clear search').click()`);
    assert(await evaluate(page, `document.getElementById('programme-panel').hidden && !document.getElementById('epg-body').hidden && document.getElementById('main').classList.contains('guide')`), 'Clear search did not go back to the grid');
    return { ok: true, detail: `the guide's search the same; the dialog's and the sidebar's filters said "no match"; "${swedish}" not found in Finland with "Categories searched: 1/${total}", found after Search all; Clear search went back to the list` };
  } finally {
    await evaluate(page, `(async () => { const { state } = ${app}; const config = await import('./js/config.js');
      await config.saveChannelPreferences({ ...state.channelPrefs, countries: [], countriesMode: null }); })()`).catch(() => {});
  }
}

/**
 * The guide's favourites: two channels starred in the list, the switch in
 * the guide shows those two and nothing else, a third star joins at once,
 * and the choice stays for the next opening; off, the group's channels
 * come back.
 */
export async function guidefavs(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const names = `[...document.querySelectorAll('.epg-chan-name')].map((n) => n.textContent)`;
  await openLiveList(page, 4);
  await click(page, '#groups', 'Finland');
  await waitFor(page, `document.querySelectorAll('#list .row').length > 3`, 'the channels');
  const starred = await evaluate(page, `[0, 2].map((i) => { const row = document.querySelectorAll('#list .row')[i]; row.querySelector('.row-star').click(); return row.querySelector('.row-name').textContent; })`, { gesture: true });
  await click(page, '#groups', 'Sweden');
  await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'another country');
  await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelectorAll('.epg-chan-name').length > 0`, 'the guide');
  const group = await evaluate(page, names);
  await evaluate(page, `document.getElementById('epg-favs').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('epg-favs').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('.epg-chan-name').length === 2`, 'the favourites alone');
  const favs = await evaluate(page, names);
  assert(JSON.stringify(favs) === JSON.stringify(starred) && await evaluate(page, `document.getElementById('epg-group').disabled`), `favourites in the guide: ${JSON.stringify(favs)}, starred ${JSON.stringify(starred)}`);
  // A star given in the list beside the guide joins at once.
  const third = await evaluate(page, `(() => { const row = document.querySelectorAll('#list .row')[0]; row.querySelector('.row-star').click(); return row.querySelector('.row-name').textContent; })()`, { gesture: true });
  await waitFor(page, `document.querySelectorAll('.epg-chan-name').length === 3`, 'the third favourite');
  // The next opening keeps the choice.
  await evaluate(page, `document.getElementById('epg-close').click()`);
  await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('epg-favs').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('.epg-chan-name').length === 3`, 'the favourites again');
  await evaluate(page, `document.getElementById('epg-favs').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('epg-favs').getAttribute('aria-pressed') === 'false' && !document.getElementById('epg-group').disabled`, 'the switch off');
  const back = await evaluate(page, names);
  assert(back.length === group.length, `off: ${back.length} channels, the group had ${group.length}`);

  // Every star taken away while the favourites are shown: the switch stays
  // on, remembered, and the guide says why it is empty in the words
  // "Filter countries" uses, in place of the grid; no warning toast.
  await evaluate(page, `document.getElementById('epg-favs').click()`, { gesture: true });
  await waitFor(page, `document.querySelectorAll('.epg-chan-name').length === 3`, 'the favourites on once more');
  await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { toggleFavorite } = await import('./js/coversui.js');
    for (const f of [...state.favorites.values()].filter((f) => f.k === 0)) toggleFavorite(f); })()`);
  const hint = `({ pressed: document.getElementById('epg-favs').getAttribute('aria-pressed'), hint: document.getElementById('epg-hint').hidden ? null : document.getElementById('epg-hint').textContent,
    grid: getComputedStyle(document.getElementById('epg-body')).display, toast: document.getElementById('toast').hidden ? null : document.getElementById('toast').textContent })`;
  await sleep(400);
  const none = await evaluate(page, hint);
  const wording = 'No channel is a favourite yet: star one in the list, and only the starred ones are shown.';
  assert(none.pressed === 'true' && none.hint === wording && none.grid === 'none' && !none.toast, `no favourites left: ${JSON.stringify(none)}`);
  await evaluate(page, `document.getElementById('epg-close').click()`);
  await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide with no favourites');
  await sleep(400);
  const reopened = await evaluate(page, hint);
  const stored = await evaluate(page, `chrome.storage.local.get('ui').then(({ ui }) => ui.guideFavorites)`);
  assert(reopened.pressed === 'true' && reopened.hint === wording && !reopened.toast && stored === true, `reopened with no favourites: ${JSON.stringify({ reopened, stored })}`);
  // A star brings the grid back in place of the line.
  await evaluate(page, `document.querySelectorAll('#list .row')[0].querySelector('.row-star').click()`, { gesture: true });
  await waitFor(page, `document.querySelectorAll('.epg-chan-name').length === 1 && document.getElementById('epg-hint').hidden && getComputedStyle(document.getElementById('epg-body')).display !== 'none'`, 'the grid back with a star');
  return { ok: true, detail: `${group.length} channels of the group, then the favourites ${JSON.stringify(favs)}, ${third} joined at once, kept for the next opening, the group back when off; with every star gone the switch stayed on and stored, the line said "${none.hint}" with no toast, and a star brought the grid back` };
}

/**
 * Names tidied by each channel's own country, wherever they show: with the
 * provider writing "FI: Aurora One" and "SE: Nordic One", a Finnish and a
 * Swedish channel starred and Finland on screen, the guide's favourites
 * read "Aurora One" and "Nordic One". The guide once tidied every channel
 * by the list's rules beside it, so "SE:" stayed while "FI:" went; its
 * column, and a recording planned from it, did the same.
 */
export async function guidenames(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const app = `(await import('./js/state.js'))`;
  const names = `[...document.querySelectorAll('.epg-chan-name')].map((n) => n.textContent)`;
  process.env.KEPULI_MOCK_COUNTRY_PREFIX = '1';
  try {
    // The list from before the switch is in the cache: the channels fresh.
    await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
    await page.call('Page.reload');
    await waitFor(page, CONNECTED, 'the connection');
    // The reload restores the tab it left on, which can come after a click
    // made too early: the channels' tab is asked for until it is the one shown.
    await waitFor(page, `(() => { const tab = document.querySelector('#tabs [data-tab="live"]');
      if (tab.getAttribute('aria-selected') !== 'true') tab.click();
      return tab.getAttribute('aria-selected') === 'true' && [...document.querySelectorAll('#groups .group')].some((g) => g.textContent.includes('Sweden')); })()`, 'the countries', 30000);
    const starred = [];
    for (const country of ['Sweden', 'Finland']) {
      await click(page, '#groups', country);
      await waitFor(page, `(async () => { const { state } = ${app}; return !!document.querySelector('#list .row .row-name') && state.group === ${JSON.stringify(country)}
        && !!state.rows[0]?.n.startsWith(${JSON.stringify(country === 'Sweden' ? 'SE:' : 'FI:')}); })()`, `${country}'s channels`)
        .catch(async (err) => { throw new Error(`${err.message}: ${await evaluate(page, `(async () => { const { state } = ${app}; return JSON.stringify([state.group, state.rows.slice(0, 2).map((r) => r.n)]); })()`)}`); });
      starred.push(await evaluate(page, `(() => { const row = document.querySelectorAll('#list .row')[0]; row.querySelector('.row-star').click(); return row.querySelector('.row-name').textContent; })()`, { gesture: true }));
    }
    assert(starred.every((n) => !/^[A-Z]{2}:/.test(n)), `the list's own rows keep a code: ${JSON.stringify(starred)}`);
    await evaluate(page, `document.getElementById('btn-guide').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelectorAll('.epg-chan-name').length > 0`, 'the guide');
    await evaluate(page, `document.getElementById('epg-favs').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('epg-favs').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('.epg-chan-name').length === 2`, 'the favourites alone');
    const guide = await evaluate(page, names);
    assert(guide.every((n) => !/^[A-Z]{2}:/.test(n)) && [...guide].sort().join() === [...starred].sort().join(),
      `the guide's favourites by their own countries' rules: ${JSON.stringify(guide)}, the list said ${JSON.stringify(starred)}`);
    // The column beside the guide and a recording planned there say the same.
    const column = await evaluate(page, `(async () => { const { state } = ${app}; const { renderGuidePreview } = await import('./js/guideui.js');
      const sweden = state.favorites.get([...state.favorites.keys()].find((k) => state.favorites.get(k).n.startsWith('SE:')));
      const channel = state.lib.full.live?.find((c) => String(c.id) === String(sweden.id)) || sweden;
      renderGuidePreview(channel, null); return document.getElementById('epgv-name').textContent; })()`);
    assert(!/^SE:/.test(column) && starred.includes(column), `the guide's column: ${column}`);
    await evaluate(page, `document.getElementById('epg-favs').click()`, { gesture: true });
    return { ok: true, detail: `starred ${JSON.stringify(starred)} from their own lists; the guide's favourites ${JSON.stringify(guide)} with Finland on screen; its column "${column}"` };
  } finally {
    process.env.KEPULI_MOCK_COUNTRY_PREFIX = '';
    await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`).catch(() => {});
  }
}

/**
 * The guide on a phone (412 x 800): two rows of controls over the grid and
 * some ten channels in it, where four showed; no clock, steps or zoom; a
 * tap on a programme opens its panel as a sheet and plays nothing, Escape
 * closes the sheet and leaves the guide open; the search waits behind its
 * mark; Now floats only once the time is scrolled away from it.
 */
export async function phoneguide(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  await page.call('Emulation.setDeviceMetricsOverride', { width: 412, height: 800, deviceScaleFactor: 1, mobile: true });
  try {
    await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'the channels');
    await evaluate(page, `document.getElementById('btn-guide').click()`);
    await waitFor(page, `document.querySelectorAll('.epg-prog').length > 5`, 'the guide', 30000);
    await sleep(500);
    const look = await evaluate(page, `(() => {
      const shown = (id) => { const n = document.getElementById(id); return Boolean(n && n.offsetParent !== null); };
      const top = document.getElementById('epg-scroll').getBoundingClientRect().top;
      const chans = [...document.querySelectorAll('.epg-chan')].filter((c) => { const r = c.getBoundingClientRect(); return r.top >= top && r.bottom <= innerHeight; }).length;
      return { chans, top: Math.round(top), clock: shown('epg-clock'), prev: shown('epg-prev'), zoom: shown('epg-in'),
        search: shown('epg-search'), form: shown('programme-query'), sheet: getComputedStyle(document.getElementById('epg-preview')).visibility }; })()`);
    assert(look.chans >= 9 && !look.clock && !look.prev && !look.zoom && look.search && !look.form && look.sheet === 'hidden', `the phone's guide: ${JSON.stringify(look)}`);
    await evaluate(page, `document.querySelector('.epg-prog').click()`);
    await sleep(400);
    const sheet = await evaluate(page, `({ open: document.getElementById('main').classList.contains('guide-sheet'), shown: getComputedStyle(document.getElementById('epg-preview')).visibility, played: Boolean(document.getElementById('video').currentSrc), actions: document.querySelectorAll('#epgv-actions button').length })`);
    assert(sheet.open && sheet.shown === 'visible' && !sheet.played && sheet.actions > 0, `a tap on a programme: ${JSON.stringify(sheet)}`);
    // A message raised while the sheet is up, as Remind me's answer is,
    // is in sight over the page: under the sheet, "Notifications are
    // turned off" was never seen, and the sheet said Cancel reminder as if
    // all were well. It stands at the top of the window (css/last.css): at
    // the bottom it lay over the sheet's title and its two buttons.
    const strip = await evaluate(page, `(async () => { const { toast } = await import('./js/toast.js');
      toast('Evening News starts at 20.00 on Maple Business', { kind: 'warn' });
      await new Promise((r) => setTimeout(r, 300));
      const box = document.getElementById('toast').getBoundingClientRect();
      const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      const apart = (node) => { const r = node.getBoundingClientRect(); return r.height === 0 || box.bottom <= r.top || box.top >= r.bottom; };
      const clear = [...document.querySelectorAll('#epgv-actions button, #epg-preview .epgv-head, #epgv-close')].every(apart);
      document.getElementById('toast').hidden = true;
      return { over: Boolean(at && at.closest('#toast')), clear, top: Math.round(box.top), at: at ? at.id || at.className : null }; })()`);
    assert(strip.over && strip.clear, `a message while the programme's sheet is up: ${JSON.stringify(strip)}`);
    await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(300);
    const after = await evaluate(page, `({ sheet: document.getElementById('main').classList.contains('guide-sheet'), guide: !document.getElementById('epg').hidden })`);
    assert(!after.sheet && after.guide, `Escape on the sheet: ${JSON.stringify(after)}`);
    await evaluate(page, `document.getElementById('epg-scroll').scrollLeft += 1500`);
    // Today's button, with its clock, is the one way back to the present,
    // and the hour before is in sight there (a third of the width at most).
    const NOW_AT = `(() => { const scroll = document.getElementById('epg-scroll'), line = document.querySelector('.epg-nowline');
      const at = parseFloat(line.style.left) - scroll.scrollLeft, hour = parseFloat(getComputedStyle(document.getElementById('epg-canvas')).getPropertyValue('--hour'));
      return { at: Math.round(at), view: scroll.clientWidth, hour }; })()`;
    const awayAt = await evaluate(page, NOW_AT);
    await evaluate(page, `document.querySelector('#epg-days .epg-day.today').click()`);
    await sleep(500);
    const backAt = await evaluate(page, NOW_AT);
    const today = await evaluate(page, `(() => { const b = document.querySelector('#epg-days .epg-day.today'); return { mark: Boolean(b.querySelector('svg')), now: Boolean(document.getElementById('epg-now')) }; })()`);
    const lead = Math.min(backAt.view / 3, backAt.hour);
    assert(awayAt.at < 0 && Math.abs(backAt.at - lead) <= 3 && today.mark && !today.now, `today's button from ${JSON.stringify(awayAt)} to ${JSON.stringify(backAt)}, the lead ${Math.round(lead)}: ${JSON.stringify(today)}`);
    await evaluate(page, `document.getElementById('epg-search').click()`);
    const searching = await evaluate(page, `({ form: document.getElementById('programme-query').offsetParent !== null, focus: document.activeElement.id })`);
    assert(searching.form && searching.focus === 'programme-query', `the search behind its mark: ${JSON.stringify(searching)}`);
    // A result that is not on now opens the sheet too: its tap filled the
    // sheet without showing it, and a finger had no other way in.
    await evaluate(page, `document.getElementById('programme-query').value = 'News'; document.getElementById('programme-scope').value = 'all'; document.getElementById('programme-form').requestSubmit()`);
    await waitFor(page, `document.querySelectorAll('#programme-results .psr-when').length > 2`, 'the search results', 20000);
    const later = await evaluate(page, `(async () => { const rows = [...document.querySelectorAll('#programme-results .psr-when')].map((n) => n.parentElement);
      const row = rows.find((r) => !r.querySelector('.psr-now, .live, [class*="now"]')) || rows[rows.length - 1];
      const title = row.querySelector('strong').textContent; row.click(); await new Promise((r) => setTimeout(r, 400));
      return { rows: rows.length, sheet: document.getElementById('main').classList.contains('guide-sheet'), title, shown: document.getElementById('epg-preview').textContent.includes(title) }; })()`);
    assert(later.sheet && later.shown, `a search result that is not on now, tapped on a phone: ${JSON.stringify(later)}`);
    await evaluate(page, `document.getElementById('epgv-close').click()`);
    return { ok: true, detail: `${look.chans} channels under a ${look.top} px top; a tap opened the sheet with ${sheet.actions} actions and played nothing, a message lay over it, Escape closed it; today's button led back to now with the hour before in sight; the search opened focused, and a result of it that is not on now opened the sheet` };
  } finally {
    await evaluate(page, `document.getElementById('epg-close')?.click()`).catch(() => {});
    await page.call('Emulation.clearDeviceMetricsOverride').catch(() => {});
  }
}

/**
 * Text that does not fit, found before a translator does. The player is
 * opened as player.html?pseudo=1 (js/i18n.js), where every string is
 * accented and about 40 % longer, and the main views are walked: the start
 * page, the channel list, the films' covers, a series, the programme guide,
 * every Settings panel, Filter countries and Help. In each, every visible box
 * that holds text of its own (buttons, tabs, chips, list rows, labels, dialog
 * fields) is measured, and one whose text is wider than the box fails the
 * scenario, unless the box is meant to cut its text with an ellipsis or to
 * scroll. A select and a text field are measured by their chosen option and
 * placeholder, which their scrollWidth does not tell.
 *
 * The failure lists every box by view and place, with the width the text
 * needs and the width it has. KEPULI_OVERFLOW_LANG=fi walks the same views
 * in a real language instead, to tell whether an overflow the pseudo text
 * finds happens there too; KEPULI_PSEUDO_SHOTS=<dir> keeps a picture of
 * each view.
 */

/**
 * A channel chosen in the guide's search plays at once in the guide's
 * corner; Go to channel then opens its own country's list standing on it,
 * still playing, with the channel in the address; a reload of that address
 * stands on it again without playing it.
 */
export async function gotochannel(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  await openLiveList(page, 3);
  const app = `(await import('./js/state.js'))`;
  // A channel of another country than the one on screen.
  const pick = await evaluate(page, `(async () => {
    const { state, groupOfType } = ${app};
    const all = await state.lib.ensureFull('live');
    const groupOf = (c) => c.cats.map((cat) => groupOfType('live').get(cat)).find(Boolean);
    const channel = all.find((c) => { const g = groupOf(c); return g && g !== state.group && c.epgId; });
    return channel && { id: String(channel.id), n: channel.n, group: groupOf(channel), from: state.group };
  })()`);
  assert(pick, 'no channel of another country with programme data');
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `document.getElementById('main').classList.contains('guide')`, 'the guide');
  await evaluate(page, `document.getElementById('programme-scope').value = 'all'; document.getElementById('programme-period').value = 'upcoming';
    document.getElementById('programme-query').value = ${JSON.stringify(pick.n)}; document.getElementById('programme-form').requestSubmit()`);
  await waitFor(page, `document.getElementById('programme-panel').dataset.state === 'done'`, 'the search for the channel', 60000);
  await evaluate(page, `(() => { const head = [...document.querySelectorAll('.psr-head')].find((h) => h.querySelector('strong').title === ${JSON.stringify(pick.n)});
    [...document.querySelectorAll('.psr-row')].sort((x, y) => x.dataset.index - y.dataset.index).find((r) => Number(r.dataset.index) > Number(head.dataset.index)).click(); })()`, { gesture: true });
  await waitFor(page, `(async () => { const { state } = ${app}; return state.playing && String(state.playing.id) === ${JSON.stringify(pick.id)}; })()`, 'the chosen channel playing in the corner', 20000);
  await waitFor(page, `(() => { const v = document.getElementById('video'); return v.readyState >= 2 && v.currentTime > 0.3; })()`, 'the picture in the corner', 20000);
  const GO = `[...document.querySelectorAll('#epgv-actions button')].find((b) => b.textContent === 'Go to channel')`;
  const buttons = await evaluate(page, `[...document.querySelectorAll('#epgv-actions button')].map((b) => b.textContent)`);
  assert(buttons.includes('Go to channel') && !buttons.includes('Watch the channel'), `the preview's buttons: ${JSON.stringify(buttons)}`);
  const before = await evaluate(page, `document.getElementById('video').currentTime`);
  await evaluate(page, `${GO}.click()`, { gesture: true });
  await waitFor(page, `!document.getElementById('main').classList.contains('guide')`, 'the guide closed');
  await waitFor(page, `(async () => { const { state } = ${app}; return state.rows[state.cursor] && String(state.rows[state.cursor].id) === ${JSON.stringify(pick.id)}; })()`, 'the list standing on the channel', 20000);
  const there = await evaluate(page, `(async () => { const { state } = ${app}; const v = document.getElementById('video');
    return { group: ${ACTIVE_GROUP}, hash: location.hash, playing: String(state.playing?.id), time: v.currentTime, paused: v.paused,
      selected: document.querySelector('#list .row.selected')?.querySelector('.row-name')?.title || null }; })()`);
  assert(there.group.replace(/^[☆★]/, '') === pick.group && there.playing === pick.id && !there.paused && there.time >= before,
    `after Go to channel: ${JSON.stringify({ pick, there, before })}`);
  assert(there.hash.endsWith(`?channel=${pick.id}`) && there.hash.startsWith(`#/live/${encodeURIComponent(pick.group)}`), `the address: ${there.hash}`);
  // The address alone, in a fresh load: the channel found and stood on, not played.
  await page.call('Page.reload');
  await waitFor(page, CONNECTED, 'the connection after the reload');
  await waitFor(page, `(async () => { const { state } = ${app}; return state.rows[state.cursor] && String(state.rows[state.cursor].id) === ${JSON.stringify(pick.id)}; })()`, 'the channel stood on after the reload', 20000);
  const back = await evaluate(page, `(async () => { const { state } = ${app}; return { group: ${ACTIVE_GROUP}, hash: location.hash, playing: !!state.playing }; })()`);
  assert(back.group.replace(/^[☆★]/, '') === pick.group && back.hash.endsWith(`?channel=${pick.id}`) && !back.playing, `the reload: ${JSON.stringify(back)}`);
  return { ok: true, detail: `${pick.n} of ${pick.group}, chosen in the guide's search from ${pick.from}: played in the corner, Go to channel stood on it in ${pick.group} still playing (${there.hash}); the reload stood on it again, not playing` };
}
