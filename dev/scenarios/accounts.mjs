// Scenarios of dev/playcheck.mjs: Settings and the sources: accounts, playlists, portals, sync.
// Run by name, `node dev/playcheck.mjs <name>`; what each one is for is said
// over it, and in the list at the top of dev/playcheck.mjs.

import { createServer, startMockServer, MOCK_PORT, STALKER_MAC, stalkerSeen, session, sleep, evaluate, waitFor, DEVTOOLS_PORT, CONNECTED, FRAME_BOUND, HEAP_MB, LIST_COUNT, M3U_ACCOUNT, OVERLAY, PLAYING, XTREAM_ACCOUNT, axHeadings, bare, checkModal, click, openLiveList, playEpisode, pressKey, scrollFrames, starRow } from './shared.mjs';

/** A whole address pasted into the Server field lands in the right fields. */
export async function paste(page) {
  await evaluate(page, `document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'the settings dialog', 5000);
  await checkModal(page, '#setup', 'settings');
  // The fields live in their own section now, and that is where a viewer
  // pasting an address would be.
  await evaluate(page, `document.querySelector('#setup-tabs [data-panel="connection"]').click()`);
  await sleep(200);
  const address = `http://127.0.0.1:${MOCK_PORT}/player_api.php?username=demo&password=demo`;
  await evaluate(page, `(() => { const h = document.getElementById('f-host'); h.value = ${JSON.stringify(address)};
    h.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await sleep(300);
  const fields = await evaluate(page, `['scheme', 'host', 'port', 'username', 'password'].map((f) => document.getElementById('f-' + f).value)`);
  // Normalised fields still describe the saved account; closing is clean.
  await evaluate(page, `document.getElementById('f-close').click()`);
  const expected = ['http', '127.0.0.1', String(MOCK_PORT), 'demo', 'demo'];
  return { ok: JSON.stringify(fields) === JSON.stringify(expected), detail: `fields ${JSON.stringify(fields)}` };
}

/* A real mouse click and a real key, through DevTools' input domain: a
   click from the mouse leaves the focus on the button, which is the point. */

/**
 * The favourites belong to the account. The same mock on two ports is two
 * accounts to the player: a favourite made under one is not shown under
 * the other, and is back on the way back. The account is switched through
 * storage and a reload, the way the driver connects in the first place —
 * the Connect button would ask for the host permission, and headless
 * Chrome has no prompt to answer it with.
 */
export async function accounts(page, { target }) {
  const OTHER_PORT = MOCK_PORT + 1;
  const other = await startMockServer(OTHER_PORT);
  try {
    const favCount = async () => {
      await evaluate(page, `document.querySelector('#tabs [data-tab="fav"]').click()`);
      await sleep(500);
      return evaluate(page, `document.querySelectorAll('#list .row').length`);
    };
    const reconnectOn = async (port) => {
      await evaluate(page, `chrome.storage.local.get('config').then((got) => chrome.storage.local.set({ config: { ...got.config, port: ${JSON.stringify(String(port))} }, ui: { tab: 'live' } }))`);
      // Without the place in it: two addresses that differ only in their
      // fragment are one document to the browser, and the player would go
      // on running with the previous account's lists in memory.
      await page.call('Page.navigate', { url: bare(target.url) });
      await sleep(1000);
      try {
        await waitFor(page, CONNECTED, `the connection on port ${port}`);
      } catch (err) {
        const st = await evaluate(page, `(async () => ({ overlay: ${OVERLAY}, progress: !document.getElementById('list-progress').hidden, groups: document.querySelectorAll('#groups .group').length, keys: Object.keys(await chrome.storage.local.get(null)) }))()`);
        throw new Error(`${err.message}: ${JSON.stringify(st)}`);
      }
    };
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the channel rows');
    await evaluate(page, `document.querySelector('#list .row button').click()`);   // the star
    const first = await favCount();
    await reconnectOn(OTHER_PORT);
    const elsewhere = await favCount();
    await reconnectOn(MOCK_PORT);
    const back = await favCount();
    return { ok: first === 1 && elsewhere === 0 && back === 1, detail: `favourites: ${first} on port ${MOCK_PORT}, ${elsewhere} on port ${OTHER_PORT}, ${back} back on ${MOCK_PORT}` };
  } finally {
    other.closeAllConnections();
    await new Promise((resolve) => other.close(resolve));
  }
}

/**
 * The account in use removed from Settings. With another in the list, that
 * one is taken into use and the removed one's favourites and catalogue go;
 * the last one leaves the player at the welcome, its settings kept.
 */
export async function removeaccount(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const OTHER_PORT = MOCK_PORT + 1;
  const other = await startMockServer(OTHER_PORT);
  const removeInUse = async () => {
    await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
    await waitFor(page, `document.querySelector('#account-list .account-row.current .danger')`, 'Remove beside the account in use');
    // Twice: the first press only asks.
    await evaluate(page, `document.querySelector('#account-list .account-row.current .danger').click()`, { gesture: true });
    const asked = await evaluate(page, `document.querySelector('#account-list .account-row.current .danger').textContent`);
    assert(asked === 'Remove for good?', `the first press: "${asked}"`);
    await evaluate(page, `document.querySelector('#account-list .account-row.current .danger').click()`, { gesture: true });
  };
  const stored = () => evaluate(page, `chrome.storage.local.get(null).then((all) => ({ keys: Object.keys(all), config: all.config || null, accounts: (all.accounts || []).map((a) => a.name || a.port), theme: all.settings?.theme }))`);
  const cached = (port) => evaluate(page, `import('./js/db.js').then((db) => db.cacheGetAll('http://127.0.0.1:${port}/demo|')).then((rows) => rows.length)`);
  try {
    await openLiveList(page, 1);
    await evaluate(page, `document.querySelector('#list .row button').click()`);   // a favourite
    // A second account on the other port, and a theme of the browser's.
    await evaluate(page, `chrome.storage.local.get(['config', 'settings']).then(({ config, settings }) => chrome.storage.local.set({
      accounts: [{ ...config, id: 'first', name: 'First' }, { ...config, id: 'second', name: 'Second', port: '${OTHER_PORT}' }],
      config: { ...config, id: 'first', name: 'First' }, settings: { ...settings, theme: 'light' } }))`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the first account');
    const before = { cache: await cached(MOCK_PORT), keys: (await stored()).keys.filter((k) => k.includes(`:${MOCK_PORT}/`)) };
    assert(before.cache > 0 && before.keys.length > 0, `the first account's lists and cache before: ${JSON.stringify(before)}`);
    await removeInUse();
    await waitFor(page, `chrome.storage.local.get('accounts').then(({ accounts }) => accounts.length === 1)`, 'the account off the list');
    await waitFor(page, `!document.getElementById('setup').open && ${CONNECTED}`, 'the other account in use');
    const switched = await stored();
    const left = { cache: await cached(MOCK_PORT), keys: switched.keys.filter((k) => k.includes(`:${MOCK_PORT}/`)) };
    assert(switched.config?.port === String(OTHER_PORT) && switched.accounts.join() === 'Second', `after removing the one in use: ${JSON.stringify(switched)}`);
    assert(left.cache === 0 && !left.keys.length, `the removed account's lists and cache: ${JSON.stringify(left)}`);
    const toastText = await evaluate(page, `document.getElementById('toast').textContent`);
    assert(/First removed/.test(toastText), `the toast: "${toastText}"`);
    // The last one: the welcome again, the settings kept.
    await removeInUse();
    await sleep(1500);
    await waitFor(page, `document.getElementById('setup').open && !document.getElementById('account-list').children.length`, 'the welcome', 15000);
    const last = await stored();
    assert(!last.config && !last.accounts.length && last.theme === 'light', `after removing the last: ${JSON.stringify(last)}`);
    assert(!last.keys.some((k) => k.includes(`:${OTHER_PORT}/`)) && await cached(OTHER_PORT) === 0, `the last account's lists or cache stayed: ${JSON.stringify(last.keys)}`);
    return { ok: true, detail: 'the one in use removed: the other in use, its favourites and catalogue gone; the last removed: the welcome, the theme kept' };
  } finally {
    other.closeAllConnections();
    await new Promise((resolve) => other.close(resolve));
  }
}

/**
 * A subscription that has run out: the panel still answers the account's
 * question and refuses the lists and the playlist with a bare 451. The
 * connection error is the account's own explanation, for the server and
 * for the playlist of its get.php alike; it used to be "error 451, try
 * again in a few minutes".
 */
export async function expired(page, { target }) {
  const playlist = { ...M3U_ACCOUNT, url: `http://127.0.0.1:${MOCK_PORT}/get.php?username=demo&password=demo&type=m3u_plus`, name: 'Panel playlist', id: 'pget' };
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const said = [];
  const origin = target.url.match(/^(?:chrome|moz)-extension:\/\/[^/]+/)[0];
  process.env.KEPULI_MOCK_EXPIRED = '1';
  try {
    for (const account of [XTREAM_ACCOUNT, playlist]) {
      // Without the catalogue kept from before: with it the server's
      // account connects from the cache and says the same in a toast.
      await page.call('Page.navigate', { url: `${origin}/css/player.css` });
      await sleep(500);
      await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(account)}, accounts: ${JSON.stringify([account])}, ui: { tab: 'live' } })`);
      await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
        const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
      await page.call('Page.navigate', { url: bare(target.url) });
      await sleep(1000);
      await waitFor(page, `!document.getElementById('overlay').hidden && document.getElementById('overlay-title').textContent === 'Connection failed'`, `the connection error of the ${account.type} account`, 20000);
      const text = await evaluate(page, `document.getElementById('overlay-text').textContent`);
      assert(/^The subscription ran out on \S.*\d{4}/.test(text) && !/451/.test(text), `the expired ${account.type} account said "${text}"`);
      said.push(text);
    }
  } finally {
    process.env.KEPULI_MOCK_EXPIRED = '';
  }
  // The same playlist address with the subscription running: it connects.
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the playlist of get.php', 30000);
  return { ok: true, detail: `server: "${said[0]}"; playlist: "${said[1]}"; the same playlist connects when the subscription runs` };
}

/**
 * A provider with a playlist at get.php and no Xtream interface: such an
 * address was always read as an Xtream subscription and could not be
 * connected at all. The new account becomes the playlist, by the address as
 * it was pasted, and is not then offered as an Xtream server. An account
 * that has connected before stays what it is while its server fails, and
 * the error offers the site's page and a letter.
 */
export async function playlistonly(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const address = `http://127.0.0.1:${MOCK_PORT}/get.php?username=demo&password=demo&type=m3u_plus&output=hls`;
  const origin = target.url.match(/^(?:chrome|moz)-extension:\/\/[^/]+/)[0];
  const fresh = async (stored) => {
    await page.call('Page.navigate', { url: `${origin}/css/player.css` });
    await sleep(500);
    await evaluate(page, `chrome.storage.local.clear().then(() => chrome.storage.local.set(${JSON.stringify(stored)}))`);
    await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
  };
  process.env.KEPULI_MOCK_NO_XTREAM = '1';
  try {
    await fresh({ settings: { lang: 'en' } });
    await waitFor(page, `document.getElementById('setup').open`, 'the first-run dialog', 10000);
    await sleep(700);
    await evaluate(page, `chrome.permissions.request = async () => true;
      (() => { const f = document.getElementById('f-paste'); f.value = ${JSON.stringify(address)}; f.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' })); })()`);
    await evaluate(page, `document.getElementById('f-save').click()`, { gesture: true });
    await waitFor(page, CONNECTED, 'the playlist in place of the Xtream server', 30000);
    const kept = await evaluate(page, `chrome.storage.local.get(['config', 'accounts', 'ui']).then(({ config, accounts, ui }) => ({ type: config.type, url: config.url, password: config.password, accounts: accounts.length, same: accounts[0].id === config.id && accounts[0].type, offered: ui.xtreamOffered }))`);
    assert(kept.type === 'm3u' && kept.url === address && !kept.password && kept.accounts === 1 && kept.same === 'm3u', `the account kept: ${JSON.stringify(kept)}`);
    assert(kept.offered?.length === 1, `the playlist would be offered as an Xtream server: ${JSON.stringify(kept)}`);
    const said = await evaluate(page, `document.getElementById('toast-text').textContent`);
    assert(/playlist \(M3U\) was connected instead/.test(said), `the toast said "${said}"`);
    // Its form is the playlist's, untouched, and saving a setting leaves it so.
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings', 10000);
    const form = await evaluate(page, `({ mode: document.querySelector('input[name="source"]:checked').value, save: !document.getElementById('f-save').disabled, guide: !document.getElementById('src-epg').hidden })`);
    assert(form.mode === 'm3u' && !form.save && form.guide, `the account's form: ${JSON.stringify(form)}`);
    await evaluate(page, `(() => { const f = document.getElementById('f-resume'); f.checked = !f.checked; f.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('f-save').click(); })()`, { gesture: true });
    await waitFor(page, `!document.getElementById('setup').open`, 'the setting saved', 10000);
    await sleep(800);
    const after = await evaluate(page, `chrome.storage.local.get('config').then(({ config }) => ({ type: config.type, url: config.url }))`);
    assert(after.type === 'm3u' && after.url === address, `after a setting was saved: ${JSON.stringify(after)}`);
    // An account from before, its server failing now.
    await fresh({ settings: { lang: 'en' }, config: XTREAM_ACCOUNT, accounts: [XTREAM_ACCOUNT] });
    await waitFor(page, `!document.getElementById('overlay').hidden && document.getElementById('overlay-title').textContent === 'Connection failed'`, 'the connection error', 20000);
    const failed = await evaluate(page, `chrome.storage.local.get('config').then(({ config }) => ({ type: config.type, text: document.getElementById('overlay-text').textContent, buttons: [...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent) }))`);
    assert(/does not answer as an Xtream Codes server/.test(failed.text), `a server without the sign-in page: "${failed.text}"`);
    assert(failed.type === 'xtream' && failed.buttons.slice(-2).join() === 'Troubleshooting,Email us', `an account from before: ${JSON.stringify(failed)}`);
    return { ok: true, detail: `"${said}"; an account from before stays an Xtream one, with ${failed.buttons.join(', ')}` };
  } finally {
    process.env.KEPULI_MOCK_NO_XTREAM = '';
  }
}

/**
 * A domain that turns the http address given into an https nothing answers
 * at (js/permissions.js, forcedToHttps): the player says that the fault is
 * in the provider's settings and leads to the site's answer. A server that
 * is down is still said to be down.
 */
export async function forcedhttps(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const origin = target.url.match(/^(?:chrome|moz)-extension:\/\/[^/]+/)[0];
  const failing = async (account) => {
    await page.call('Page.navigate', { url: `${origin}/css/player.css` });
    await sleep(500);
    await evaluate(page, `chrome.storage.local.clear().then(() => chrome.storage.local.set(${JSON.stringify({ settings: { lang: 'en' }, config: account, accounts: [account] })}))`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await waitFor(page, `!document.getElementById('overlay').hidden && document.querySelectorAll('#overlay-actions button').length > 2`, 'the connection error', 20000);
    // The test browser has not been allowed to reach the server, which is said before anything else: allowed here, and tried again.
    await evaluate(page, `(() => { for (const api of [globalThis.browser, globalThis.chrome]) if (api?.permissions) api.permissions.contains = async () => true;
      [...document.querySelectorAll('#overlay-actions button')].find((b) => b.textContent === 'Try again').click(); })()`, { gesture: true });
    await sleep(500);
    await waitFor(page, `!document.getElementById('overlay').hidden && document.querySelectorAll('#overlay-actions button').length > 2`, 'the connection error again', 20000);
    await sleep(1500);
    return evaluate(page, `({ title: document.getElementById('overlay-title').textContent, text: document.getElementById('overlay-text').textContent, buttons: [...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent) })`);
  };
  process.env.KEPULI_MOCK_HTTPS = '1';
  try {
    const said = await failing(XTREAM_ACCOUNT);
    assert(said.title === 'The provider’s server is set up incorrectly' && /127\.0\.0\.1 switched the connection to HTTPS/.test(said.text), `the message: ${JSON.stringify(said)}`);
    assert(said.buttons.join() === 'Try again,Settings,What does this mean?,Email us', `the buttons: ${said.buttons}`);
    const link = await evaluate(page, `(() => { let opened = ''; const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { opened = this.href; };
      try { [...document.querySelectorAll('#overlay-actions button')].find((b) => b.textContent === 'What does this mean?').click(); } finally { HTMLAnchorElement.prototype.click = click; } return opened; })()`, { gesture: true });
    assert(/^https:\/\/kepuli\.tv\/faq\/\?.*#https$/.test(link), `the link: "${link}"`);
    process.env.KEPULI_MOCK_HTTPS = '';
    // Port 9 answers nobody.
    const down = await failing({ ...XTREAM_ACCOUNT, port: '9' });
    assert(down.title === 'Connection failed' && down.buttons.includes('Troubleshooting'), `a server that is down: ${JSON.stringify(down)}`);
    return { ok: true, detail: `"${said.title}", leading to ${link}; a server that is down is "${down.title}"` };
  } finally {
    process.env.KEPULI_MOCK_HTTPS = '';
  }
}

/**
 * A playlist account's films from an address of their own (moviesUrl): added
 * in the form, they are in Movies under their genres, found by the search,
 * described on their page and played. The same films as a playlist do as
 * well. A wrong password and a server that is down lose the films alone: the
 * channels are there, the player says what is missing, and the films come
 * back by themselves at the next start.
 */
export async function filmlist(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const base = `http://127.0.0.1:${MOCK_PORT}`;
  const list = (name, password = 'demo') => `${base}/${name}?login=demo&password=${password}`;
  const account = { ...M3U_ACCOUNT, moviesUrl: list('films.json') };
  const origin = target.url.match(/^(?:chrome|moz)-extension:\/\/[^/]+/)[0];
  const open = async () => { await page.call('Page.navigate', { url: bare(target.url) }); await sleep(1000); };
  const fresh = async (stored) => {
    await page.call('Page.navigate', { url: `${origin}/css/player.css` });
    await sleep(500);
    await evaluate(page, `chrome.storage.local.clear().then(() => chrome.storage.local.set(${JSON.stringify(stored)}))`);
    await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
    await open();
  };
  const movies = async () => {
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await sleep(1200);
    return evaluate(page, `[...document.querySelectorAll('#groups .group')].map((g) => g.textContent.trim())`);
  };
  const toast = () => evaluate(page, `document.getElementById('toast-text').textContent`);
  process.env.KEPULI_MOCK_FILMS_APART = '1';
  try {
    await fresh({ settings: { lang: 'en' } });
    await waitFor(page, `document.getElementById('setup').open`, 'the first-run dialog', 10000);
    await sleep(700);
    const type = (id, value) => evaluate(page, `(() => { const f = document.getElementById('${id}'); f.value = ${JSON.stringify(value)}; f.dispatchEvent(new InputEvent('input', { bubbles: true })); })()`);
    await evaluate(page, `window.asked = []; chrome.permissions.request = async (what) => { window.asked.push(...what.origins); return true; }`);
    await type('f-paste', account.url);
    assert(await evaluate(page, `!document.getElementById('src-movies').hidden`), 'no field for the film list beside a playlist');
    await type('f-moviesurl', 'films');
    await evaluate(page, `document.getElementById('f-save').click()`, { gesture: true });
    await sleep(300);
    assert(await evaluate(page, `document.getElementById('setup').open && /movie list address/i.test(document.getElementById('setup-error').textContent)`), 'an address that is none was accepted');
    await type('f-moviesurl', account.moviesUrl);
    await evaluate(page, `document.getElementById('f-save').click()`, { gesture: true });
    await waitFor(page, CONNECTED, 'the account', 30000);
    const genres = await movies();
    assert(genres.some((g) => g.includes('Drama')) && genres.some((g) => g.includes('Award winners')), `the genres: ${genres.join(' | ')}`);
    // Found by its name, described on its page, and played.
    await type('search', 'silent fjord');
    await waitFor(page, `[...document.querySelectorAll('#list [data-key], #list .card, #list .row')].some((e) => /Silent Fjord/.test(e.textContent))`, 'the film found', 10000);
    await evaluate(page, `[...document.querySelectorAll('#list .card, #list .row')].find((e) => /Silent Fjord/.test(e.textContent)).click()`, { gesture: true });
    await waitFor(page, `/Hiljainen vuono/.test(document.body.innerText)`, 'the original title on its page', 10000);
    const text = await evaluate(page, `document.body.innerText`);
    assert(/Director/i.test(text) && /Country/i.test(text), 'the film’s page lacks its director or country');
    await waitFor(page, `(() => { const v = document.getElementById('video'); return v.readyState >= 2 && v.currentTime > 0.3; })()`, 'the film playing', 20000);
    // The address taken away in the form's place, as from another computer,
    // and given back: the lists follow it.
    await evaluate(page, `chrome.storage.local.get('config').then(({ config }) => chrome.storage.local.set({ config: { ...config, moviesUrl: '' } }))`);
    await open();
    await waitFor(page, `document.querySelectorAll('#groups .group').length && document.getElementById('list-progress').hidden`, 'the account without its films', 30000);
    const without = await movies();
    assert(!without.some((g) => g.includes('Drama')), `the films stayed without their address: ${without.join(' | ')}`);
    await evaluate(page, `chrome.storage.local.get('config').then(({ config }) => chrome.storage.local.set({ config: { ...config, moviesUrl: ${JSON.stringify(account.moviesUrl)} } }))`);
    await open();
    await waitFor(page, CONNECTED, 'the account with its films again', 30000);
    assert((await movies()).some((g) => g.includes('Drama')), 'the films did not come with their address');
    // The same films as a playlist whose addresses do not say what they are.
    const stored = (more) => { const config = { ...account, ...more }; return { settings: { lang: 'en' }, config, accounts: [config] }; };
    await fresh(stored({ moviesUrl: list('films.m3u') }));
    await waitFor(page, CONNECTED, 'the account with a playlist of films', 30000);
    const asPlaylist = await movies();
    assert(asPlaylist.some((g) => g.includes('Drama')), `the films of a playlist: ${asPlaylist.join(' | ')}`);
    // The films refused, then their server down: the channels stay.
    await fresh(stored({ moviesUrl: list('films.json', 'wrong') }));
    await waitFor(page, CONNECTED, 'the channels without the films', 30000);
    await waitFor(page, `/movie list could not be loaded/.test(document.getElementById('toast-text').textContent)`, 'what is missing said', 5000);
    process.env.KEPULI_MOCK_FILMS_APART = 'down';
    await fresh(stored({}));
    await waitFor(page, CONNECTED, 'the channels with the films’ server down', 30000);
    await waitFor(page, `/movie list could not be loaded/.test(document.getElementById('toast-text').textContent)`, 'what is missing said', 5000);
    const said = await toast();
    process.env.KEPULI_MOCK_FILMS_APART = '1';
    await open();
    await waitFor(page, CONNECTED, 'the account again', 30000);
    const back = await movies();
    assert(back.some((g) => g.includes('Drama')), `the films did not come back at the next start: ${back.join(' | ')}`);
    return { ok: true, detail: `${genres.length} rows from the JSON list, ${asPlaylist.length} from a playlist, a film found, described and played; "${said}", and back at the next start` };
  } finally {
    process.env.KEPULI_MOCK_FILMS_APART = '';
  }
}

/**
 * Settings' account box says the simultaneous connections as the server
 * counts them now. It said what the server had answered at the connection,
 * before anything played: "0 / 1" under a channel playing on a
 * one-connection account. With a channel playing over MPEG-TS, counted by
 * the mock as a provider counts it, the box says 1 / 1.
 */
export async function accountnow(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  process.env.KEPULI_MOCK_LIMIT = '1';
  try {
    await openLiveList(page, 3);
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'the channel', 40000);
    await sleep(1500);
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await evaluate(page, `document.getElementById('tab-account').click()`);
    await waitFor(page, `document.getElementById('account-box').textContent.includes('1 / 1')`, 'the box to say 1 / 1', 15000)
      .catch(async () => { throw new Error(`the box says: ${await evaluate(page, `document.getElementById('account-box').textContent`)}`); });
    await evaluate(page, `document.getElementById('f-done').click()`);
    return { ok: true, detail: 'a channel playing on a one-connection account: Simultaneous connections 1 / 1' };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_LIMIT = '';
    await evaluate(page, `document.getElementById('setup').open && document.getElementById('f-done').click()`).catch(() => {});
  }
}

/** Drafts across tabs, cancellation, explicit save and the live Aa control. */
export async function settings(page, { requests, target }) {
  const buttons = `[...document.querySelectorAll('#setup > form > .setup-actions button')].filter((b) => !b.hidden).map((b) => b.textContent.trim())`;
  const change = (id, value, checkbox = false) => evaluate(page, `(() => { const c = document.getElementById('${id}'); c.${checkbox ? 'checked' : 'value'} = ${JSON.stringify(value)}; c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  const open = () => evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
  const tab = (name) => evaluate(page, `document.querySelector('#setup-tabs [data-panel="${name}"]').click()`);
  const press = (id) => evaluate(page, `document.getElementById('${id}').click()`, { gesture: true });
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const saved = () => evaluate(page, `chrome.storage.local.get(['settings', 'config'])`);
  const initial = await saved();
  const from = requests.length;
  await open();
  await waitFor(page, `document.getElementById('setup').open`, 'the settings dialog', 5000);
  const opened = await evaluate(page, `({ focus: document.activeElement.id, buttons: ${buttons}, disabled: document.getElementById('f-save').disabled,
    section: document.querySelector('#setup-tabs .active').dataset.panel })`);
  assert(opened.section === 'connection' && opened.focus === 'f-host' && opened.buttons.join() === 'Cancel,Save' && opened.disabled, `opened as ${JSON.stringify(opened)}`);
  await tab('general');
  await change('f-epg', false, true);
  await change('f-lang', 'fi');
  await tab('subs');
  await change('f-subsize', '150');
  await change('f-substyle', 'yellow');
  assert(JSON.stringify(await saved()) === JSON.stringify(initial), 'draft wrote to storage');
  assert(await evaluate(page, `document.documentElement.lang === 'en' && document.body.dataset.substyle === 'shadow' && document.querySelector('#panel-subs .sublook').dataset.substyle === 'yellow'`), 'draft changed runtime or failed to preview');
  // The cross is Cancel: it closes at once and the changes go with it.
  await press('f-close');
  assert(await evaluate(page, `!document.getElementById('setup').open`), 'the cross asked before closing with unsaved changes');
  assert(JSON.stringify(await saved()) === JSON.stringify(initial), 'the cross saved a draft');
  await open();
  assert(await evaluate(page, `document.getElementById('f-epg').checked && document.getElementById('f-lang').value === 'en' && document.getElementById('f-subsize').value === '100'`), 'Cancel retained a draft');
  await tab('general');
  await change('f-epg', false, true);
  await tab('subs');
  await change('f-subsize', '150');
  // A failed write must keep the dialog and draft without persisting either key.
  await evaluate(page, `window.originalSettingsSet = chrome.storage.local.set; chrome.storage.local.set = async () => { throw new Error('simulated write failure'); };`);
  await press('f-save');
  await waitFor(page, `!document.getElementById('setup-error').hidden && !document.getElementById('f-save').disabled`, 'save failure');
  assert(JSON.stringify(await saved()) === JSON.stringify(initial), 'failed save changed storage');
  await evaluate(page, `chrome.storage.local.set = window.originalSettingsSet; delete window.originalSettingsSet;`);
  await press('f-save');
  await waitFor(page, `!document.getElementById('setup').open`, 'saved settings');
  const committed = await saved();
  assert(committed.settings.epgEnabled === false && committed.settings.subtitleScale === 150, 'Save did not commit all tabs');
  const calls = requests.slice(from).filter((u) => u.includes('player_api.php')).length;
  assert(calls === 0, `preference save made ${calls} API calls`);
  await open();
  await tab('general');
  await change('f-lang', 'fi');
  await press('f-save');
  await waitFor(page, `document.documentElement.lang === 'fi'`, 'saved Finnish language');
  await open();
  await tab('general');
  await change('f-lang', 'en');
  await press('f-save');
  await waitFor(page, `document.documentElement.lang === 'en'`, 'restored English language');
  await open();
  await tab('general');
  await change('f-resume', true, true);

  // The size slider is dragged; letting go outside the dialog must not be
  // read as a click on the backdrop.
  await evaluate(page, `document.querySelector('#setup-tabs [data-panel="subs"]').click()`);
  await sleep(300);
  const at = await evaluate(page, `(() => { const r = document.getElementById('f-subsize').getBoundingClientRect(), d = document.querySelector('.setup').getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), outX: Math.round(Math.min(d.right + 60, innerWidth - 4)), outY: Math.round(Math.min(d.bottom + 40, innerHeight - 4)) }; })()`);
  const mouse = (type, x, y) => page.call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await mouse('mousePressed', at.x, at.y);
  await mouse('mouseMoved', at.outX, at.outY);
  await mouse('mouseReleased', at.outX, at.outY);
  await sleep(300);
  if (!(await evaluate(page, `document.getElementById('setup').open`))) return { ok: false, detail: 'a slider drag released outside closed the dialog' };

  // A backdrop click asks before discarding changes; keep editing retains them.
  await mouse('mousePressed', at.outX, at.outY);
  await mouse('mouseReleased', at.outX, at.outY);
  await sleep(300);
  assert(await evaluate(page, `document.getElementById('setup').open && !document.getElementById('setup-discard').hidden`), 'dirty backdrop did not ask before discarding');
  await press('f-keep');
  assert(await evaluate(page, `document.getElementById('f-resume').checked`), 'keep editing lost the draft');
  await pressKey(page, 'Escape', 'Escape', 27);
  await waitFor(page, `!document.getElementById('setup-discard').hidden`, 'Escape draft guard', 3000);
  await press('f-discard');
  assert(!(await saved()).settings.resumeEnabled, 'discard saved a change');
  await open();
  await press('f-close');
  assert(await evaluate(page, `!document.getElementById('setup').open`), 'clean close stayed open');

  // Existing M3U credentials do not require pasting the URL to save preferences.
  await evaluate(page, `chrome.storage.local.get('config').then(({ config }) => chrome.storage.local.set({ config: { ...config, sourceMode: 'm3u' } }))`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await waitFor(page, CONNECTED, 'M3U connection');
  await open();
  // An Xtream account made from a playlist address opens on its own form,
  // the server's, with its details in it: it opened on the playlist's,
  // which is empty for it.
  const ownForm = await evaluate(page, `({ kind: document.querySelector('input[name="source"]:checked').value, host: document.getElementById('f-host').value, focusSeen: document.activeElement.getClientRects().length > 0, focus: document.activeElement.id })`);
  assert(ownForm.kind === 'xtream' && ownForm.host && ownForm.focusSeen, `an Xtream account made from a playlist address opened on ${JSON.stringify(ownForm)}`);
  const playlistForm = () => evaluate(page, `(() => { const m3u = document.querySelector('input[name="source"][value="m3u"]'); m3u.click(); return m3u.checked; })()`);
  await tab('general');
  await change('f-resume', true, true);
  await press('f-save');
  await waitFor(page, `!document.getElementById('setup').open`, 'M3U preferences saved without URL');
  await open();
  await playlistForm();
  await change('f-paste', 'invalid');
  await tab('subs');
  await press('f-save');
  assert(await evaluate(page, `!document.getElementById('setup-error').hidden && document.activeElement.id === 'f-paste'`), 'invalid M3U did not focus its error');
  await press('f-done');

  // Saving from another tab commits credentials too; denied permission
  // must commit neither credentials nor preferences.
  await open();
  const beforeConnection = await saved();
  await playlistForm();
  await change('f-paste', `http://127.0.0.1:${MOCK_PORT}/get.php?username=demo&password=changed`);
  await tab('general');
  await change('f-epg', true, true);
  await evaluate(page, `window.originalSettingsPermission = chrome.permissions.request; chrome.permissions.request = async () => false;`);
  await press('f-save');
  await waitFor(page, `!document.getElementById('setup-error').hidden && !document.getElementById('f-save').disabled`, 'permission denial');
  assert(JSON.stringify(await saved()) === JSON.stringify(beforeConnection), 'denied permission committed settings');
  // The refusal names the button as it reads for a changed account.
  const refusal = await evaluate(page, `document.getElementById('setup-error').textContent`);
  assert(/Press Save again and choose Allow/.test(refusal), `the refusal said "${refusal}"`);
  // The isolated headless profile cannot answer Chrome's permission prompt.
  await evaluate(page, `chrome.permissions.request = async () => true;`);
  const reconnectFrom = requests.length;
  await press('f-save');
  await waitFor(page, `!document.getElementById('setup').open`, 'saved connection');
  await waitFor(page, `!document.querySelector('#setup form').inert`, 'connection attempt completed');
  const afterConnection = await saved();
  assert(afterConnection.config.password === 'changed' && afterConnection.settings.epgEnabled, 'Save did not commit connection and preferences together');
  assert(requests.slice(reconnectFrom).some((url) => url.includes('password=changed')), 'changed connection did not reconnect');
  await open();
  await change('f-paste', `http://127.0.0.1:${MOCK_PORT}/get.php?username=demo&password=demo`);
  await press('f-save');
  await waitFor(page, CONNECTED, 'reconnected with corrected credentials');
  await evaluate(page, `chrome.permissions.request = window.originalSettingsPermission; delete window.originalSettingsPermission;`);

  // The look over the picture: the same setting, judged against the real
  // subtitles, which the popover must not cover.
  await playEpisode(page);
  await waitFor(page, `!document.getElementById('btn-sublook').hidden`, 'the Aa button', 10000);
  await evaluate(page, `document.getElementById('btn-sublook').click()`, { gesture: true });
  await evaluate(page, `(() => { const r = document.getElementById('p-subsize'); r.value = '140'; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); })()`);
  await waitFor(page, `document.querySelectorAll('#subdisplay .cue').length > 0`, 'a cue on screen');
  await sleep(400);
  const look = await evaluate(page, `(() => { const pop = document.getElementById('sublook-pop').getBoundingClientRect();
    const cues = [...document.querySelectorAll('#subdisplay .cue')].map((c) => c.getBoundingClientRect());
    return { size: getComputedStyle(document.body).getPropertyValue('--sub-scale').trim(),
      mirror: document.getElementById('f-subsize').value,
      covered: cues.filter((c) => c.bottom > pop.top && c.right > pop.left && c.left < pop.right).length, cues: cues.length }; })()`);
  const savedSize = await evaluate(page, `chrome.storage.local.get('settings').then((d) => d.settings.subtitleScale)`);
  if (look.size !== '1.4' || savedSize !== 140 || look.mirror !== '140') return { ok: false, detail: `the popover left ${JSON.stringify(look)}, stored ${savedSize}` };
  if (!look.cues || look.covered) return { ok: false, detail: `the popover covers ${look.covered} of ${look.cues} cue(s)` };

  // A setting's explanation waits behind its ?: opened under it, closed again.
  await open();
  await waitFor(page, `document.getElementById('setup').open`, 'the settings for the ?', 5000);
  await tab('general');
  await evaluate(page, `document.querySelector('[aria-controls="international-hint"]').click()`);
  const hint = await evaluate(page, `({ shown: !document.getElementById('international-hint').hidden, pressed: document.querySelector('[aria-controls="international-hint"]').getAttribute('aria-expanded') })`);
  await evaluate(page, `document.querySelector('[aria-controls="international-hint"]').click()`);
  assert(hint.shown && hint.pressed === 'true' && await evaluate(page, `document.getElementById('international-hint').hidden`), `the ? hint: ${JSON.stringify(hint)}`);
  await press('f-done');
  await waitFor(page, `!document.getElementById('setup').open`, 'the settings closed after the ?');

  // Without credentials the dialog is not settings at all: there is nothing
  // to set until there is something to connect to.
  // The open player answers the removal by loading itself again
  // (storageCleared); a navigation sent at the same moment collided with
  // that reload and got no answer (CI, three times: "Page.navigate: no
  // answer in 45 s"). The player's own reload is waited for, and the
  // navigation is only the fallback should it not come.
  const before = await evaluate(page, `performance.timeOrigin`);
  await evaluate(page, `chrome.storage.local.remove('config')`);
  const reloaded = await waitFor(page, `performance.timeOrigin !== ${before}`, 'the player reloading itself', 8000).then(() => true, () => false);
  if (!reloaded) await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1200);
  await waitFor(page, `document.getElementById('setup').open`, 'the first-run dialog', 10000);
  const first = await evaluate(page, `({ rail: getComputedStyle(document.getElementById('setup-tabs')).display,
    title: document.getElementById('setup-title').textContent.trim(), buttons: ${buttons} })`);
  if (first.rail !== 'none' || first.buttons.join() !== 'Cancel,Connect') return { ok: false, detail: `the first run showed ${JSON.stringify(first)}` };
  return { ok: true, detail: `Connection first; drafts and cancel across tabs; failed write and retry; explicit save with ${calls} preference API calls; saved language; guarded backdrop/Escape; M3U preference save and validation; live Aa control and first run` };
}

export async function setupClarity(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const press = (id) => evaluate(page, `document.getElementById('${id}').click()`, { gesture: true });
  const change = (id, value) => evaluate(page, `(() => {const input=document.getElementById('${id}');input.value=${JSON.stringify(value)};input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  // What Chrome sends on Ctrl+V: the inputType is what tells a whole
  // address from one still being typed.
  const paste = (id, value) => evaluate(page, `(() => {const input=document.getElementById('${id}');input.focus();input.value=${JSON.stringify(value)};input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste'}));})()`);
  const capture = async (name) => {
    if (!process.env.KEPULI_SETUP_CAPTURE_DIR) return;
    const fs = await import('node:fs');
    fs.mkdirSync(process.env.KEPULI_SETUP_CAPTURE_DIR, {recursive:true});
    const {data} = await page.call('Page.captureScreenshot', {format:'png'});
    fs.writeFileSync(`${process.env.KEPULI_SETUP_CAPTURE_DIR}/${name}.png`, Buffer.from(data,'base64'));
  };
  const before = await evaluate(page, `chrome.storage.local.get(['config','settings'])`);
  await press('btn-settings');
  await evaluate(page, `document.querySelector('input[name="source"][value="m3u"]').click()`);
  // Text that is no address says so; an address without credentials is a
  // playlist of its own, kept as it is, with the guide's field beside it.
  await change('f-paste', 'example test');
  assert(await evaluate(page, `!document.getElementById('playlist-status').hidden && !document.getElementById('src-m3u').hidden`), 'text that is no address was accepted');
  await change('f-paste', 'http://example.test:8080/get.php?username=%3Cusername%3E');
  assert(await evaluate(page, `document.getElementById('playlist-status').hidden && !document.getElementById('src-m3u').hidden && !document.getElementById('src-epg').hidden`), 'an address without credentials was not taken as a playlist');
  await paste('f-paste', 'http://example.test:8080/get.php?username=%3Cusername%3E&password=%3Cpassword%3E&type=m3u_plus&output=ts');
  const fields = await evaluate(page, `['scheme','host','port','username','password'].map(f=>document.getElementById('f-'+f).value)`);
  assert(JSON.stringify(fields) === JSON.stringify(['http','example.test','8080','<username>','<password>']), 'pasted URL was not decoded into visible fields');
  assert(await evaluate(page, `!document.getElementById('src-xtream').hidden && document.getElementById('src-m3u').hidden && document.getElementById('playlist-status').hidden && document.activeElement.id==='f-name'`), 'a pasted address did not open the fields it filled and go on to the name');
  await capture('subscription-url');
  assert(JSON.stringify(await evaluate(page, `chrome.storage.local.get(['config','settings'])`)) === JSON.stringify(before), 'pasting committed credentials before Save');
  await press('f-done');
  await press('btn-settings');
  await evaluate(page, `document.querySelector('#setup-tabs [data-panel="subs"]').click()`);
  // Nothing moves or changes size when the hint opens or a slider moves:
  // the hint took its line from the preview, which was drawn again
  // narrower. And the size is the viewer's share below 100 % too: a floor
  // of 14 px held 50 % at the size of 100 % in a preview this small.
  const STILL = `(() => { const box = (n) => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(' '); };
    return [document.querySelector('.sublook-preview'), document.getElementById('f-subsize'), document.getElementById('f-subsize-value')].map(box).join(' | '); })()`;
  await sleep(300);
  const rest = await evaluate(page, STILL);
  await evaluate(page, `document.querySelector('#panel-subs .hint-btn').click()`);
  await sleep(300);
  const hinted = { at: await evaluate(page, STILL), shown: await evaluate(page, `!document.getElementById('subs-hint').hidden`) };
  await change('f-subsize', '250');
  await sleep(300);
  const moved = { at: await evaluate(page, STILL) };
  const CUE = `parseFloat(getComputedStyle(document.querySelector('.sublook-preview .cue')).fontSize)`;
  await change('f-subsize', '100');
  const whole = await evaluate(page, CUE);
  await change('f-subsize', '50');
  const half = await evaluate(page, CUE);
  assert(Math.abs(half - whole / 2) < 0.6, `subtitles at 50 % are ${half} px where 100 % is ${whole} px`);
  await change('f-subsize', '250');
  await evaluate(page, `document.querySelector('#panel-subs .hint-btn').click()`);
  assert(hinted.shown && hinted.at === rest && moved.at === rest, `the subtitles' controls moved: at rest ${rest}, with the hint ${hinted.at}, with the slider moved ${moved.at}`);
  for (const [width,height] of [[1280,800],[390,844],[320,568],[640,420]]) {
    await page.call('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:false});
    for (const style of ['shadow','box','contrast']) {
      await change('f-substyle', style);
      // The layer is sized again after the window's new size is laid out
      // (a ResizeObserver): 120 ms was not always enough on CI or on a busy
      // machine, so the sample is given up to two seconds to come inside.
      await waitFor(page, `(() => { const f = document.querySelector('.sublook-preview').getBoundingClientRect(), s = document.querySelector('.sublook-preview .subdisplay').getBoundingClientRect();
        return s.left >= f.left && s.right <= f.right && s.top >= f.top && s.bottom <= f.bottom; })()`, 'the sample inside its frame', 2000).catch(() => {});
      const fit = await evaluate(page, `(() => {
        const frame=document.querySelector('.sublook-preview').getBoundingClientRect(),
          sample=document.querySelector('.sublook-preview .subdisplay').getBoundingClientRect(),
          controls=document.querySelector('.sublook-fields').getBoundingClientRect(),
          panel=document.getElementById('panel-subs').getBoundingClientRect(),
          save=document.getElementById('f-save').getBoundingClientRect();
        return {inside:sample.left>=frame.left && sample.right<=frame.right && sample.top>=frame.top && sample.bottom<=frame.bottom,
          controlsAbove:controls.bottom<=frame.top,visible:controls.top>=panel.top && frame.bottom<=panel.bottom+1,
          footer:save.bottom<=innerHeight, size:document.getElementById('f-subsize').value,
          runtime:document.body.style.getPropertyValue('--sub-scale')};})()`);
      assert(fit.inside && fit.controlsAbove && fit.visible && fit.footer && fit.size==='250' && fit.runtime==='1', `${width}x${height} ${style}: ${JSON.stringify(fit)}`);
      if(style==='box') await capture(`subtitles-250-${width}`);
    }
  }
  await page.call('Emulation.setDeviceMetricsOverride', {width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await press('f-save');
  await waitFor(page, `!document.getElementById('setup').open`, 'saved 250 % subtitles');
  assert(await evaluate(page, `chrome.storage.local.get('settings').then(d=>d.settings.subtitleScale===250 && document.body.style.getPropertyValue('--sub-scale')==='2.5')`), 'preview scaling changed saved or playback size');
  return {ok:true, detail:'a pasted subscription URL opens the fields it decoded into, without saving; text that is no address says so, an address without credentials is a playlist with a guide field; controls above an unclipped 250 % preview at 320–1280px; playback saves 250 %'};
}

/**
 * The first run, before anything is connected: the address field comes
 * first and sends what is pasted to its form, the permission prompt is
 * announced, a refusal says what to do, the closed dialog leaves a way back
 * on the welcome and in the list, the guide's button waits for a
 * connection, and a server that does not answer while the browser has not
 * allowed it says both.
 */
export async function welcome(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const press = (expr) => evaluate(page, expr, { gesture: true });
  // Into the playlist's field, the one a new account opens on, which
  // sends an Xtream subscription's or a portal's address to its own form.
  const paste = (value) => evaluate(page, `(() => { document.querySelector('input[name="source"][value="m3u"]').click();
    const f = document.getElementById('f-paste'); f.focus(); f.value = ${JSON.stringify(value)};
    f.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' })); })()`);
  const mode = () => evaluate(page, `document.querySelector('input[name="source"]:checked').value`);
  // The player open answers the account's removal by loading itself again,
  // and on CI that came before the call returned: "Inspected target
  // navigated or closed" from this very step (1.11.0, 1.11.1). The removal
  // goes last, and the page going away under it is what was asked for.
  await evaluate(page, `chrome.storage.local.set({ ui: { tab: 'live' } }).then(() => chrome.storage.local.remove('config'))`)
    .catch((err) => { if (!/navigated or closed/.test(err.message)) throw err; });
  // Given its moment first, the player's own reload no longer comes under
  // the next step.
  await sleep(800);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, `document.getElementById('setup').open`, 'the first-run dialog', 10000);
  // The same page a moment later, not one loaded again after it.
  const loaded = await evaluate(page, `performance.timeOrigin`);
  await sleep(700);
  await waitFor(page, `document.getElementById('setup').open && performance.timeOrigin === ${loaded}`, 'the first-run dialog to stay', 10000)
    .catch(async () => { await waitFor(page, `document.getElementById('setup').open`, 'the first-run dialog after a reload', 10000); await sleep(700); });
  // Nothing is saved yet, so nothing is "unsaved", and no line speaks of saving over a button named Connect.
  const note = await evaluate(page, `(() => { const name = document.getElementById('f-name'), type = (value) => { name.value = value; name.dispatchEvent(new Event('input', { bubbles: true })); };
    type('x'); const n = document.getElementById('setup-note'), seen = { text: n.textContent.trim(), pending: n.classList.contains('pending') }; type(''); return seen; })()`);
  assert(note.text === '' && !note.pending, `the first run's line over Connect, a field filled in: ${JSON.stringify(note)}`);
  const first = await evaluate(page, `(() => { const shown = (id) => document.getElementById(id).getClientRects().length > 0;
    const panel = document.getElementById('panel-connection');
    // (What a closed fold holds has a box all the same, so the fold is asked too.)
    const fields = [...panel.querySelectorAll('label.field, div.field')].filter((n) => n.getClientRects().length && !n.closest('details:not([open])')).map((n) => n.id || n.querySelector('input,select')?.id || n.querySelector('input')?.name);
    return { mode: document.querySelector('input[name="source"]:checked').value, note: shown('setup-grant-note'), focus: document.activeElement.id, fields,
      radios: [...document.querySelectorAll('input[name="source"]')].map((r) => r.parentElement.textContent.trim()),
      noteText: document.getElementById('setup-grant-note').textContent }; })()`);
  assert(first.mode === 'm3u' && first.note && first.focus === 'f-paste', `the first run: ${JSON.stringify(first)}`);
  assert(first.fields.join() === 'source,f-name,src-m3u', `the order of the fields: ${JSON.stringify(first.fields)}`);
  assert(first.radios.join(' | ') === 'Server and credentials (Xtream Codes) | Playlist address (M3U) | Stalker portal (MAC address)', `the radios: ${first.radios}`);
  assert(/choose allow/i.test(first.noteText), `the note: ${first.noteText}`);
  // Each kind of address to its own form.
  await paste(`http://127.0.0.1:${MOCK_PORT}/get.php?username=demo&password=demo&type=m3u_plus`);
  const xtream = await evaluate(page, `({ fields: ['scheme','host','port','username','password'].map((f) => document.getElementById('f-' + f).value), focus: document.activeElement.id })`);
  assert(await mode() === 'xtream' && xtream.fields.join() === `http,127.0.0.1,${MOCK_PORT},demo,demo` && xtream.focus === 'f-name', `an Xtream address: ${await mode()} ${JSON.stringify(xtream)}`);
  // The note on the prompt follows the address: none for a server the
  // browser allows already (stood in for here, as the suite's profile has
  // not allowed the mock server).
  await evaluate(page, `window.realContains = chrome.permissions.contains; chrome.permissions.contains = async () => true;
    document.getElementById('f-username').dispatchEvent(new Event('input', { bubbles: true }))`);
  await sleep(200);
  const allowedNote = await evaluate(page, `document.getElementById('setup-grant-note').hidden`);
  await evaluate(page, `chrome.permissions.contains = window.realContains`);
  assert(allowedNote, 'the note on the prompt stays for a server the browser allows already');
  await paste('http://example.test/list.m3u');
  assert(await mode() === 'm3u' && await evaluate(page, `document.getElementById('f-paste').value === 'http://example.test/list.m3u' && !document.getElementById('src-m3u').hidden`), `a playlist: ${await mode()}`);
  await sleep(200);
  // A server not allowed yet has the note.
  assert(await evaluate(page, `!document.getElementById('setup-grant-note').hidden`), 'a playlist on another server has no note on the prompt');
  await paste('http://example.test:8080/c/');
  assert(await mode() === 'stalker' && await evaluate(page, `document.getElementById('f-portal').value === 'http://example.test:8080/c/' && document.activeElement.id === 'f-mac'`), `a portal: ${await mode()}`);
  await paste('example test');
  assert(await evaluate(page, `!document.getElementById('playlist-status').hidden`), 'text that is no address was taken');
  // A portal's address typed rather than pasted goes to its form when the
  // field is left; it was saved as a playlist before.
  await evaluate(page, `(() => { document.querySelector('input[name="source"][value="m3u"]').click(); const f = document.getElementById('f-paste'); f.value = 'http://example.test:8080/c/';
    f.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' })); f.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  assert(await mode() === 'stalker' && await evaluate(page, `document.getElementById('f-portal').value === 'http://example.test:8080/c/'`), `a typed portal: ${await mode()}`);
  // A refusal of the permission says what to do about it.
  await paste(`http://127.0.0.1:${MOCK_PORT}/get.php?username=demo&password=demo`);
  await evaluate(page, `window.realRequest = chrome.permissions.request; chrome.permissions.request = async () => false;`);
  await press(`document.getElementById('f-save').click()`);
  await waitFor(page, `!document.getElementById('setup-error').hidden && !document.getElementById('f-save').disabled`, 'the refusal');
  const refused = await evaluate(page, `document.getElementById('setup-error').textContent`);
  assert(/Press Connect again and choose Allow/.test(refused), `the refusal said "${refused}"`);
  await evaluate(page, `chrome.permissions.request = window.realRequest`);
  // Closed, the dialog leaves the welcome with a way back, and the list too.
  await press(`document.getElementById('f-done').click()`);
  await waitFor(page, `!document.getElementById('setup').open`, 'the dialog closed');
  const idle = await evaluate(page, `(() => { const b = document.getElementById('welcome-connect'), empty = document.querySelector('#list .empty');
    return { title: document.getElementById('overlay-title').textContent, text: document.getElementById('overlay-text').textContent,
      button: b && b.getClientRects().length ? b.className + ':' + b.textContent : null,
      empty: empty ? [empty.querySelector('strong').textContent, empty.querySelector('button')?.textContent].join(':') : null,
      guide: document.getElementById('btn-guide').getClientRects().length > 0 }; })()`);
  assert(idle.title === 'Welcome' && /already have\. Connect it/.test(idle.text) && idle.button === 'primary:Connect to your provider', `the welcome: ${JSON.stringify(idle)}`);
  assert(idle.empty === 'Not connected yet:Connect to your provider' && !idle.guide, `the list before a connection: ${JSON.stringify(idle)}`);
  // Before a connection the player and the list have their headings too,
  // and neither is empty.
  const heard = await axHeadings(page);
  assert(!heard || (heard.some((h) => h.level === 2 && h.name === 'Player') && heard.some((h) => h.level === 2 && h.name === 'Channels') && heard.every((h) => h.name)), `the headings on the welcome: ${JSON.stringify(heard)}`);
  await press(`document.getElementById('welcome-connect').click()`);
  await waitFor(page, `document.getElementById('setup').open && document.activeElement.id === 'f-paste'`, 'the dialog again from the welcome');
  // A server that does not answer, on a host the browser has not allowed:
  // the text says both, over the button that asks for it.
  // A port nothing listens on, found by asking the system for a free one
  // and letting it go: a fixed one (the mock's plus 7) was another
  // session's mock on this machine, which answered, and the error never came.
  const dead = await new Promise((found) => { const probe = createServer(); probe.listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => found(port)); }); });
  await paste(`http://127.0.0.1:${dead}/get.php?username=demo&password=demo`);
  await evaluate(page, `window.realContains = chrome.permissions.contains; chrome.permissions.request = async () => true; chrome.permissions.contains = async () => false;`);
  try {
    await press(`document.getElementById('f-save').click()`);
    await waitFor(page, `!document.getElementById('overlay').hidden && document.getElementById('overlay-title').textContent === 'Connection failed' && document.getElementById('overlay-actions').firstElementChild?.textContent.startsWith('Allow access')`, 'the connection error', 30000);
    const failed = await evaluate(page, `document.getElementById('overlay-text').textContent`);
    assert(/^The server did not answer\. .*The browser has not yet allowed Kepuli-TV to reach 127\.0\.0\.1:\d+\.$/.test(failed), `the connection error said "${failed}"`);
    // Connected at last, the welcome's button is gone.
    await evaluate(page, `chrome.permissions.contains = window.realContains; chrome.permissions.request = window.realRequest`);
    await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(XTREAM_ACCOUNT)} })`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection');
    assert(await evaluate(page, `!document.getElementById('welcome-connect') && !document.getElementById('btn-guide').closest('[hidden]')`), 'the welcome stayed after connecting');
    // An Xtream account that came without its password (from sync) opens
    // on its own form, waiting for the password, not on a new playlist.
    // Made from a get.php address in the playlist's field: sourceMode m3u.
    await evaluate(page, `chrome.storage.local.set({ config: { ...${JSON.stringify(XTREAM_ACCOUNT)}, password: '', sourceMode: 'm3u' } })`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, `document.getElementById('setup').open`, 'the form waiting for the password', 10000);
    const waiting = await evaluate(page, `({ mode: document.querySelector('input[name="source"]:checked').value, host: document.getElementById('f-host').value })`);
    assert(waiting.mode === 'xtream' && waiting.host === XTREAM_ACCOUNT.host, `an account without its password: ${JSON.stringify(waiting)}`);
    return { ok: true, detail: `the playlist's address first, an address pasted there sent to its form (Xtream, playlist, portal), the prompt announced, "${refused}"; the welcome and the list offer Connect, no guide button; "${failed}"` };
  } finally {
    await evaluate(page, `if (window.realContains) chrome.permissions.contains = window.realContains; if (window.realRequest) chrome.permissions.request = window.realRequest;`);
  }
}

export async function update(page) {
  await evaluate(page, `chrome.storage.local.set({ updateReady: '99.0.0' })`);
  await waitFor(page, `!document.getElementById('toast').hidden && document.getElementById('toast-text').textContent.includes('99.0.0')`, 'the update message');
  const said = await evaluate(page, `document.getElementById('toast-text').textContent`);
  // The version and the update's button at the foot of the help.
  await evaluate(page, `document.getElementById('btn-help').click()`);
  await waitFor(page, `document.getElementById('help').open`, 'the help');
  const line = await evaluate(page, `document.getElementById('app-version').textContent`);
  const running = await evaluate(page, `chrome.runtime.getManifest().version`);
  await evaluate(page, `chrome.storage.local.remove('updateReady'); document.getElementById('help').close()`);
  return { ok: line === `Kepuli-TV ${running} Update to 99.0.0`, detail: `"${said}"; "${line}"` };
}

/* ------------------------------------------- seeking, full buffers, freezes */

/**
 * Reset everything with another player tab open, connected and holding the
 * cache: both start again empty, and the one reset connects again once
 * given an account, its cache opening rather than waiting on the other tab.
 * A real second tab: a frame would be reloaded with the page. Chrome only —
 * the Firefox driver holds one tab.
 */
export async function resettabs(page, { target }) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs a second browser tab, which the Marionette driver does not open' };
  const opened = await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/new?${bare(target.url)}`, { method: 'PUT' }).then((r) => r.json());
  const second = session(opened.webSocketDebuggerUrl);
  try {
    await waitFor(second, CONNECTED, 'the second tab');
    // Something the second tab would write back if it went on running.
    await starRow(second, 0);
    await sleep(500);
    await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('setup').open`, 'the settings dialog', 5000);
    await evaluate(page, `document.querySelector('#setup-tabs [data-panel="account"]').click()`);
    await evaluate(page, `document.getElementById('f-reset').click()`, { gesture: true });
    await evaluate(page, `document.getElementById('f-reset').click()`, { gesture: true });
    await sleep(1500);
    await waitFor(page, `document.getElementById('setup').open && document.readyState === 'complete'`, 'the first-run dialog after the reset', 15000);
    await waitFor(second, `document.getElementById('setup').open && document.readyState === 'complete'`, 'the second tab starting again', 15000);
    await sleep(1000);
    const left = await evaluate(page, `chrome.storage.local.get(null).then((all) => Object.keys(all).filter((k) => /^(config|favorites|recents|resume|channels|reminders)/.test(k)))`);
    await evaluate(page, `chrome.storage.local.set({
      config: { scheme: 'http', host: '127.0.0.1', port: '${MOCK_PORT}', username: 'demo', password: 'demo', sourceMode: 'xtream', streamMode: 'auto' },
      settings: { lang: 'en', epgEnabled: true, resumeEnabled: false, subtitleLang: 'eng' } })`);
    const t0 = Date.now();
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(500);
    await waitFor(page, CONNECTED, 'the connection after the reset');
    const took = Date.now() - t0;
    const cached = await evaluate(page, `new Promise((resolve) => { const req = indexedDB.open('kepuli-tv'); req.onsuccess = () => { const db = req.result;
      const keys = db.objectStoreNames.contains('cache') ? db.transaction('cache').objectStore('cache').getAllKeys() : null;
      if (!keys) { db.close(); resolve({ version: db.version, rows: 0 }); return; }
      keys.onsuccess = () => { db.close(); resolve({ version: db.version, rows: keys.result.length }); }; }; req.onerror = () => resolve(null); })`);
    const ok = !left.length && cached && cached.rows > 0;
    return { ok, detail: `both tabs started again; left behind ${JSON.stringify(left)}; connected again in ${(took / 1000).toFixed(1)} s with the cache at version ${cached?.version}, ${cached?.rows} rows` };
  } finally {
    second.close();
    await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/close/${opened.id}`).catch(() => {});
  }
}


/* --------------------------------------------- M3U accounts and sync */

/**
 * An Xtream panel's plain list (type=m3u) as a playlist account: no
 * attributes, a heading row before each category. The headings are the
 * channels' groups, and the player offers, once, the server the list comes
 * from: taken up, it is an account of its own in use, with the server's
 * categories for the films too.
 */
export async function xtreamoffer(page, { target, requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const PLAIN = { ...M3U_ACCOUNT, url: `http://127.0.0.1:${MOCK_PORT}/playlist-plain.m3u`, name: 'Plain list', id: 'plain' };
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(PLAIN)}, accounts: ${JSON.stringify([PLAIN])}, ui: { tab: 'live' } })`);
  requests.length = 0;
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the plain list');
  const groups = await evaluate(page, `[...document.querySelectorAll('#groups .group')].map((g) => g.dataset.id ?? g.textContent.trim())`);
  assert(groups.some((g) => /Finland/.test(g)) && !groups.some((g) => /^Other/.test(g) || /=====/.test(g)), `the channels' groups from the headings: ${JSON.stringify(groups)}`);
  // The sign-in alone, which tells whether there is a server to offer.
  assert(!requests.some((r) => /^\/player_api\.php.*action=/.test(r)), 'the playlist asked the Xtream API for lists before the offer was taken');
  await waitFor(page, `!document.getElementById('toast').hidden && document.querySelector('#toast .toast-action')?.textContent === 'Connect as Xtream Codes'`, 'the offer of the Xtream server');
  const said = await evaluate(page, `document.getElementById('toast-text')?.textContent || document.getElementById('toast').textContent`);
  assert(said.includes('Xtream Codes server 127.0.0.1'), `the offer: "${said}"`);
  // The browser's own prompt would wait for a person: the server is the
  // mock's, to which the profile has access already.
  await evaluate(page, `chrome.permissions.request = async () => true; document.querySelector('#toast .toast-action').click()`, { gesture: true });
  await waitFor(page, `chrome.storage.local.get(['config', 'accounts']).then(({ config, accounts }) => config.type === 'xtream' && accounts.length === 2)`, 'the server as an account in use')
    .catch(async (err) => { throw new Error(`${err.message}: ${JSON.stringify(await evaluate(page, `chrome.storage.local.get(['config', 'accounts']).then(({ config, accounts }) => ({ type: config.type, n: accounts.length, toast: document.getElementById('toast-text').textContent }))`))}`); });
  await waitFor(page, CONNECTED, 'the server connected');
  const stored = await evaluate(page, `chrome.storage.local.get(['config', 'accounts', 'ui']).then(({ config, accounts, ui }) => ({ config: [config.type, config.host, config.port, config.username, config.password], kinds: accounts.map((a) => a.type), offered: ui.xtreamOffered }))`);
  assert(stored.config.join() === `xtream,127.0.0.1,${MOCK_PORT},demo,demo` && stored.kinds.join() === 'm3u,xtream' && stored.offered.length === 1, `the accounts after the offer: ${JSON.stringify(stored)}`);
  assert(requests.some((r) => r.startsWith('/player_api.php')), 'the server\'s API was not asked');
  // Once: the playlist again says nothing more.
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(PLAIN)} })`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the plain list again');
  await sleep(1500);
  const again = await evaluate(page, `document.querySelector('#toast .toast-action')?.textContent || ''`);
  assert(again !== 'Connect as Xtream Codes', 'the offer came again');
  // The same addresses, and no such server behind them: nothing to offer.
  process.env.KEPULI_MOCK_NO_XTREAM = '1';
  try {
    await evaluate(page, `chrome.storage.local.set({ ui: { tab: 'live' } })`);
    requests.length = 0;
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the plain list of a provider without the server');
    await waitFor(page, `chrome.storage.local.get('ui').then(({ ui }) => ui.xtreamOffered?.length === 1)`, 'the answer noted', 8000);
    assert(requests.some((r) => r.startsWith('/player_api.php')) && !(await evaluate(page, `document.querySelector('#toast .toast-action')?.textContent === 'Connect as Xtream Codes'`)), 'a server that is not there was offered');
  } finally { process.env.KEPULI_MOCK_NO_XTREAM = ''; }
  return { ok: true, detail: `${groups.length} groups from the headings; offered once, taken up: the server an account of its own in use; not offered where nothing answers` };
}

/**
 * A panel's playlist address that asks for the plain list (type=m3u): a
 * viewer with one saw films without covers and channels without their
 * groups, as that list has neither. The player asks the same address for
 * the fuller list (type=m3u_plus); a panel that has none gives the plain
 * one, as before.
 */
export async function plainpanel(page, { target, requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const origin = target.url.match(/^(?:chrome|moz)-extension:\/\/[^/]+/)[0];
  const PANEL = { ...M3U_ACCOUNT, url: `http://127.0.0.1:${MOCK_PORT}/get.php?username=demo&password=demo&type=m3u`, name: 'Panel list', id: 'ppanel' };
  const open = async (what) => {
    await page.call('Page.navigate', { url: `${origin}/css/player.css` });
    await sleep(500);
    await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(PANEL)}, accounts: ${JSON.stringify([PANEL])}, ui: { tab: 'movie', xtreamOffered: ['${'m3u:' + PANEL.url}'] } })`);
    await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
    requests.length = 0;
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, what, 30000);
    return evaluate(page, `({ groups: [...document.querySelectorAll('#groups .group')].map((g) => g.textContent.trim()) })`);
  };
  const full = await open('the panel\'s list');
  const lists = requests.filter((r) => r.startsWith('/get.php'));
  assert(lists.length === 1 && /type=m3u_plus/.test(lists[0]), `the list asked for: ${JSON.stringify(lists.map((r) => r.replace(/.*type=/, 'type=')))}`);
  process.env.KEPULI_MOCK_NO_PLUS = '1';
  let plain;
  try {
    plain = await open('the list of a panel without a fuller one');
  } finally {
    process.env.KEPULI_MOCK_NO_PLUS = '';
  }
  const again = requests.filter((r) => r.startsWith('/get.php')).map((r) => r.replace(/.*type=/, 'type='));
  assert(again.join() === 'type=m3u_plus,type=m3u', `a panel without the fuller list was asked: ${JSON.stringify(again)}`);
  assert(full.groups.join() !== plain.groups.join(), `the films' groups are the same from both lists: ${JSON.stringify(full.groups.slice(0, 6))}`);
  return { ok: true, detail: `the fuller list asked for once (${full.groups.length} film groups, the plain list's ${plain.groups.length}); a panel without it gives the plain list` };
}

/**
 * The mock's catalogue as an M3U playlist with its gzipped XMLTV guide: the
 * channels with their programmes from the guide, a channel playing from its
 * own address, start-over through the playlist's catch-up (catchup="xc"),
 * a series of its episodes, and the switch to the Xtream account from the
 * account menu and back.
 */
export async function m3u(page, { target, requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(M3U_ACCOUNT)}, accounts: ${JSON.stringify([M3U_ACCOUNT, XTREAM_ACCOUNT])}, ui: { tab: 'live' } })`);
  // Only what the playlist account asks counts: the fresh player before it
  // connected to the Xtream account.
  requests.length = 0;
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the playlist');
  assert(requests.includes('/playlist.m3u'), 'the playlist was not fetched');
  // Whether there is a server to offer is asked by a sign-in (offerXtream);
  // the lists are the playlist's own.
  assert(!requests.some((r) => /^\/player_api\.php.*action=/.test(r)), 'a playlist account asked the Xtream API for its lists');
  await openLiveList(page, 2);
  // A programme line under a row: the guide was read and matched.
  await waitFor(page, `[...document.querySelectorAll('#list .row')].some((r) => /\\d{1,2}[.:]\\d{2}/.test(r.textContent))`, 'a programme from the guide', 20000);
  assert(requests.includes('/guide.xml.gz'), 'the guide the playlist names was not fetched');
  await evaluate(page, `(async () => {
    const names = [...document.querySelectorAll('#list .row-name')];
    const text = await (await fetch('${M3U_ACCOUNT.url}')).text();
    const archived = new Set([...text.matchAll(/catchup-days="\\d+",(.+)/g)].map((m) => m[1].trim()));
    const row = names.find((n) => archived.has(n.title));
    if (!row) throw new Error('no archived channel in view');
    row.closest('.row').click();
  })()`, { gesture: true });
  await waitFor(page, PLAYING, 'a playlist channel');
  assert(requests.some((r) => /^\/live\/demo\/demo\/\d+\.m3u8/.test(r)), 'the channel did not play from its playlist address');
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `[...document.querySelectorAll('#epgv-actions button')].some(b=>b.textContent==='Start from the beginning')`, 'start-over action');
  await click(page, '#epgv-actions', 'Start from the beginning', { gesture: true });
  await waitFor(page, PLAYING, 'start-over playback');
  assert(requests.some((r) => /^\/timeshift\/demo\/demo\/\d+\/\d{4}-\d\d-\d\d:\d\d-\d\d\/\d+\.ts$/.test(r)), 'start over did not build the xc archive address');
  await evaluate(page, `document.querySelector('#epg-back, [data-guide-back], #guide-back')?.click()`);
  await evaluate(page, `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  await sleep(500);
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await click(page, '#groups', 'Nordic Noir');
  await click(page, '#list', 'Silent Fjord');
  await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 5`, 'the episodes');
  const episodes = await evaluate(page, `document.querySelectorAll('#list .row').length`);
  // Another account is chosen in Settings (the top bar has no switch: it
  // is done seldom): its row's Use. The switch is done when the stored
  // account is the other one and its server has been asked.
  await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('setup').open && document.querySelectorAll('#account-list .account-row').length === 2`, 'the accounts in Settings');
  await evaluate(page, `[...document.querySelectorAll('#account-list .account-row')].find((r) => r.textContent.includes('Demo server')).querySelector('button.ghost').click()`, { gesture: true });
  await waitFor(page, `!document.getElementById('setup').open && chrome.storage.local.get('config').then((d) => d.config.id === 'pxt')`, 'the Xtream account');
  for (let i = 0; i < 40 && !requests.some((r) => r.startsWith('/player_api.php')); i++) await sleep(250);
  await waitFor(page, CONNECTED, 'the Xtream account connected');
  assert(requests.some((r) => r.startsWith('/player_api.php')), 'the switch did not reach the Xtream account');
  const config = await evaluate(page, `chrome.storage.local.get('config').then((d) => d.config.id)`);
  assert(config === 'pxt', `the stored account in use is ${config}`);
  // An address that answers with a web page — a provider's login page, a
  // captive portal — is said not to be a playlist, rather than read as one:
  // the mock box's page once became a channel called "title>".
  const notPlaylist = { ...M3U_ACCOUNT, url: `http://127.0.0.1:${MOCK_PORT}/c/`, name: 'Not a playlist', id: 'pnot' };
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(notPlaylist)}, accounts: ${JSON.stringify([notPlaylist, M3U_ACCOUNT, XTREAM_ACCOUNT])}, ui: { tab: 'live' } })`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, `!document.getElementById('overlay').hidden && document.getElementById('overlay-text').textContent.length > 0`, 'the connection error of a web page', 20000);
  const said = await evaluate(page, `document.getElementById('overlay-text').textContent`);
  const rows = await evaluate(page, `document.querySelectorAll('#list .row').length`);
  // The message opens with what happened; what to do next follows it.
  assert(said.startsWith('The address did not return an M3U playlist.') && rows === 0, `a web page as the playlist: "${said}", ${rows} rows`);
  return { ok: true, detail: `playlist and gzipped guide read, programmes in the list, a channel played from its address, start over through catchup="xc", ${episodes} episodes, switched to the Xtream account; a web page: "${said}"` };
}

/**
 * Sync: turned on in Settings, it writes the accounts, settings and
 * favourites to storage.sync without the password; a "new computer" — the
 * local storage emptied, the sync kept — gets them back, takes the account
 * that can connect, and keeps the password it is told nothing about.
 */
export async function sync(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  if (!(await evaluate(page, `Boolean(chrome.storage.sync)`))) return { ok: true, detail: 'no storage.sync in this browser' };
  const favKey = `favorites:m3u:${M3U_ACCOUNT.url}`;
  // A playlist whose address carries credentials stays home without
  // "Include passwords", and its lists with it.
  const secret = { type: 'm3u', url: `http://127.0.0.1:${MOCK_PORT}/get.m3u?username=demo&password=secret`, id: 'psecret', sourceMode: 'm3u' };
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(XTREAM_ACCOUNT)}, accounts: ${JSON.stringify([XTREAM_ACCOUNT, M3U_ACCOUNT, secret])}, ${JSON.stringify(favKey)}: [{ k: 0, id: 'x1', n: 'Synced favourite', direct: 'http://127.0.0.1/live/demo/demo/1.m3u8' }], ${JSON.stringify('favorites:m3u:' + secret.url)}: [{ k: 0, id: 's1', n: 'Kept home' }] })`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection');
  await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
  await evaluate(page, `document.querySelector('.setup-tabs [data-panel=account]').click()`, { gesture: true });
  await evaluate(page, `document.getElementById('f-sync').click()`, { gesture: true });
  await waitFor(page, `chrome.storage.sync.get(null).then((d) => Object.values(d).filter((v) => v && v.n).length >= 3)`, 'the records in storage.sync', 20000);
  const names = await evaluate(page, `chrome.storage.sync.get(null).then((d) => Object.values(d).filter((v) => v && v.n).map((v) => v.n).sort())`);
  // A list goes up under a hash of its account's key, never the address.
  assert(names.includes('accounts') && names.includes('settings') && names.some((n) => /^favorites:[0-9a-z]+$/.test(n)) && !names.some((n) => n.includes('http')), `the records synced: ${names.join(', ')}`);
  await waitFor(page, `/\\d/.test(document.getElementById('sync-status').textContent)`, 'the sync status line');
  // What 1.5.0 left: a list named by the account's address. The next full
  // sync takes it away.
  await evaluate(page, `chrome.storage.sync.set({ rold1: { n: 'favorites:m3u:http://x/get.php?password=leftover', at: 1, h: 'x', c: 1 }, rold1_0: 'x' })`);
  await evaluate(page, `chrome.storage.local.get('sync').then((d) => chrome.storage.local.set({ sync: { ...d.sync, passwords: true } })).then(() => new Promise((r) => setTimeout(r, 1500))).then(() => chrome.storage.local.get('sync')).then((d) => chrome.storage.local.set({ sync: { ...d.sync, passwords: false } }))`);
  await waitFor(page, `chrome.storage.sync.get(null).then((d) => !JSON.stringify(d).includes('leftover'))`, 'the 1.5.0 leftover removed', 20000);
  const raw = await evaluate(page, `chrome.storage.sync.get(null).then((d) => JSON.stringify(d))`);
  assert(!raw.includes('secret') && !raw.includes('get.m3u'), 'the playlist with credentials in its address went to sync');
  assert(names.filter((n) => n.startsWith('favorites:')).length === 1, `favourites of an account kept home went: ${names.join(', ')}`);
  // A new computer. Emptied from a page that is not the player, which
  // would take the emptying for a reset in another tab and reload.
  const origin = target.url.match(/^(?:chrome|moz)-extension:\/\/[^/]+/)[0];
  await page.call('Page.navigate', { url: `${origin}/css/player.css` });
  await sleep(500);
  await evaluate(page, `chrome.storage.local.clear().then(() => chrome.storage.local.set({ sync: { enabled: true, passwords: false } }))`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, `chrome.storage.local.get('accounts').then((d) => (d.accounts || []).length === 2)`, 'the accounts from sync', 20000);
  await waitFor(page, CONNECTED, 'the account that can connect', 30000);
  const after = await evaluate(page, `chrome.storage.local.get(null).then((d) => ({ inUse: d.config && d.config.id, passwords: d.accounts.map((a) => a.password || ''), fav: (d[${JSON.stringify(favKey)}] || []).map((f) => f.n), direct: (d[${JSON.stringify(favKey)}] || []).some((f) => f.direct) }))`);
  assert(after.inUse === 'pm3u', `the new computer uses ${after.inUse}, not the playlist that needs no password`);
  assert(after.passwords.every((p) => !p), 'a password came through sync');
  assert(after.fav.includes('Synced favourite'), 'the favourite did not come through');
  assert(!after.direct, 'a stream address came through sync without "Include passwords"');
  return { ok: true, detail: `synced ${names.length} records without passwords, stream addresses or the playlist with credentials in its address; the new computer took the playlist account and the favourite` };
}

/**
 * Accounts in Settings → Connection: the list above the form is the way
 * between them. "Add account" puts a new row in the list and Cancel takes
 * it out; picking another account shows its details, and saving it keeps
 * the account in use as it is; an incomplete Xtream server says what a
 * playlist without sign-in is entered as.
 */
export async function accountform(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const press = (expr) => evaluate(page, expr, { gesture: true });
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(XTREAM_ACCOUNT)}, accounts: ${JSON.stringify([XTREAM_ACCOUNT, M3U_ACCOUNT])} })`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection');
  await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
  const rows = () => evaluate(page, `[...document.querySelectorAll('#account-list .account-row')].map((r) => (r.classList.contains('selected') ? '>' : '') + r.querySelector('.account-main b').textContent)`);
  await press(`document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'the settings');
  assert(JSON.stringify(await rows()) === JSON.stringify(['>Demo server', 'Demo playlist']), `opened: ${JSON.stringify(await rows())}`);
  await press(`document.getElementById('f-add-account').click()`);
  assert((await rows()).join() === 'Demo server,Demo playlist,>New account' && await evaluate(page, `document.getElementById('f-host').value === '' && document.getElementById('f-save').textContent === 'Connect'`), `adding: ${JSON.stringify(await rows())}`);
  await press(`[...document.querySelectorAll('#account-list .account-row')].pop().querySelector('button.ghost').click()`);
  assert((await rows()).join() === '>Demo server,Demo playlist', `cancelled: ${JSON.stringify(await rows())}`);
  await press(`[...document.querySelectorAll('#account-list .account-main')][1].click()`);
  assert(await evaluate(page, `document.getElementById('f-paste').value === ${JSON.stringify(M3U_ACCOUNT.url)}`), 'the other account\'s details are not in the form');
  await evaluate(page, `(() => { const f = document.getElementById('f-name'); f.value = 'Renamed playlist'; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await press(`document.getElementById('f-save').click()`);
  await waitFor(page, `chrome.storage.local.get('accounts').then((d) => d.accounts.some((a) => a.name === 'Renamed playlist'))`, 'the other account saved');
  const inUse = await evaluate(page, `chrome.storage.local.get('config').then((d) => d.config.id)`);
  assert(inUse === XTREAM_ACCOUNT.id, `saving another account switched to it: ${inUse}`);
  await press(`document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'the settings again');
  await press(`document.getElementById('f-add-account').click()`);
  // A new account opens on the playlist; the server's form is chosen.
  await evaluate(page, `document.querySelector('input[name="source"][value="xtream"]').click()`);
  await evaluate(page, `(() => { const f = document.getElementById('f-host'); f.value = 'example.tv'; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await press(`document.getElementById('f-save').click()`);
  const error = await evaluate(page, `document.getElementById('setup-error').textContent`);
  assert(/Playlist address \(M3U\)/.test(error), `the incomplete server: "${error}"`);
  return { ok: true, detail: `added and cancelled in the list, the other account edited and saved without a switch; "${error}"` };
}

/**
 * A playlist chosen as a file (importPlaylistFile in js/m3usource.js): the
 * account is added from it, named after it, and connects without asking
 * any address for the list; a reload reads it from the cache; a browser
 * that does not have it (another computer, the cache cleared) says to
 * choose it again; chosen again in Settings it is the same account.
 */
export async function playlistfile(page, { target, requests }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const press = (expr) => evaluate(page, expr, { gesture: true });
  await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(XTREAM_ACCOUNT)}, accounts: ${JSON.stringify([XTREAM_ACCOUNT])} })`);
  await page.call('Page.navigate', { url: bare(target.url) });
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the connection');
  await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
  // The file as a viewer's: the mock's playlist, handed to the file field
  // the way a choice in the browser's dialog arrives.
  const choose = (name) => evaluate(page, `(async () => {
    const text = await (await fetch(${JSON.stringify(M3U_ACCOUNT.url)})).text();
    const input = document.getElementById('f-file');
    const files = new DataTransfer();
    files.items.add(new File([text], ${JSON.stringify(name)}, { type: 'audio/x-mpegurl' }));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true; })()`);
  await press(`document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'the settings');
  await press(`document.getElementById('f-add-account').click()`);
  await choose('Living room.m3u');
  const form = await evaluate(page, `({ name: document.getElementById('f-name').value, shown: document.getElementById('f-file-name').textContent, guide: !document.getElementById('src-epg').hidden, save: document.getElementById('f-save').disabled })`);
  assert(form.name === 'Living room' && form.shown === 'Playlist file: Living room.m3u' && form.guide && !form.save, `the form after the choice: ${JSON.stringify(form)}`);
  requests.length = 0;
  await press(`document.getElementById('f-save').click()`);
  await waitFor(page, `!document.getElementById('setup').open && chrome.storage.local.get('config').then((d) => Boolean(d.config.fileId))`, 'the file\'s account in use', 30000);
  await waitFor(page, CONNECTED, 'the playlist from the file', 30000);
  const config = await evaluate(page, `chrome.storage.local.get('config').then((d) => d.config)`);
  assert(config.type === 'm3u' && !config.url && config.file === 'Living room.m3u' && config.name === 'Living room', `the account: ${JSON.stringify(config)}`);
  assert(!requests.includes('/playlist.m3u'), 'the playlist was downloaded although it came as a file');
  await openLiveList(page, 2);
  const rows = await evaluate(page, `document.querySelectorAll('#list .row').length`);
  assert(rows > 1, `the channels of the file: ${rows}`);
  // Read again from the cache, not asked for again.
  await page.call('Page.reload');
  await waitFor(page, CONNECTED, 'the playlist after a reload', 30000);
  // Another computer's browser: the account came, the file did not.
  await evaluate(page, `(async () => { const { cacheClear } = await import('./js/db.js'); await cacheClear(); return true; })()`);
  await page.call('Page.reload');
  await waitFor(page, `document.body.innerText.includes('Choose it again in Settings')`, 'the note to choose the file again', 30000);
  // Chosen again: the same account, its id kept.
  await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
  await press(`document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'the settings again');
  const before = await evaluate(page, `document.getElementById('f-file-name').textContent`);
  await choose('Living room.m3u');
  await press(`document.getElementById('f-save').click()`);
  await waitFor(page, `!document.getElementById('setup').open`, 'the settings saved', 30000);
  await waitFor(page, CONNECTED, 'the playlist chosen again', 30000);
  const again = await evaluate(page, `chrome.storage.local.get(['config', 'accounts']).then((d) => ({ id: d.config.fileId, accounts: d.accounts.length }))`);
  assert(again.id === config.fileId && again.accounts === 2, `chosen again: ${JSON.stringify(again)} (was ${config.fileId})`);
  return { ok: true, detail: `"${form.shown}" named the account "${config.name}", ${rows} rows with no download; kept over a reload; without the file "${before}" and the note to choose it; chosen again, the same account` };
}

const STALKER_ACCOUNT = { type: 'stalker', url: `http://127.0.0.1:${MOCK_PORT}/c/`, mac: STALKER_MAC, name: 'Demo portal', id: 'pst', sourceMode: 'stalker', streamMode: 'auto' };

/**
 * A Stalker portal: the MAC address in the cookie and a MAG's User-Agent
 * on every request (the session rule of js/stalker.js — the mock turns
 * away a request without them), the channels and their programmes from
 * the portal, a channel played from the one-time address create_link
 * gives, a film the same way; and the form's check of a MAC address.
 */
export async function stalker(page, { target }) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  process.env.KEPULI_MOCK_LIVE_TS = '1';
  // The rule acts only on a host the extension has access to; a copied
  // profile loses what was granted in the original (Chrome ties the grant
  // to the profile's place), and headless Chrome cannot answer the prompt.
  const access = await evaluate(page, `chrome.permissions.contains({ origins: ['http://127.0.0.1/*'] })`);
  process.env.KEPULI_MOCK_STALKER_LOOSE = access ? '' : '1';
  try {
    stalkerSeen.api = 0; stalkerSeen.refused = 0; stalkerSeen.streams = 0; stalkerSeen.loose = 0;
    await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(STALKER_ACCOUNT)}, accounts: ${JSON.stringify([STALKER_ACCOUNT, XTREAM_ACCOUNT])}, ui: { tab: 'live' } })`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the portal', 30000);
    assert(stalkerSeen.api > 3 && stalkerSeen.refused === 0, `the portal was asked ${stalkerSeen.api} times, ${stalkerSeen.refused} turned away for want of the cookie or the User-Agent`);
    await openLiveList(page, 2);
    await waitFor(page, `[...document.querySelectorAll('#list .row')].some((r) => /\\d{1,2}[.:]\\d{2}/.test(r.textContent))`, 'a programme from the portal', 20000);
    await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
    await waitFor(page, PLAYING, 'a portal channel', 40000);
    assert(stalkerSeen.streams >= 1, 'no stream came through create_link');
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await click(page, '#groups', 'Nordic');
    await click(page, '#list', 'Northern Lights', { gesture: true });
    await waitFor(page, PLAYING, 'a portal film', 40000);
    // The form: a MAC address that is not one is said so.
    await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('setup').open`, 'the settings');
    assert(await evaluate(page, `!document.getElementById('src-stalker').hidden && document.getElementById('f-mac').value === ${JSON.stringify(STALKER_MAC)}`), 'the portal account\'s form is not shown');
    await evaluate(page, `(() => { const f = document.getElementById('f-mac'); f.value = '00:1A:79'; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await evaluate(page, `document.getElementById('f-save').click()`, { gesture: true });
    const error = await evaluate(page, `document.getElementById('setup-error').textContent`);
    assert(/MAC address/.test(error), `a short MAC address: "${error}"`);
    await evaluate(page, `document.getElementById('setup').close()`);
    // Nothing left playing: the film's id is an Xtream film's too in the
    // mock, and a reload brings back what was playing.
    await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
    await sleep(500);
    const headers = access ? 'with the cookie and User-Agent' : `(no host access in this profile: the header rule unchecked, ${stalkerSeen.loose} let in without)`;
    return { ok: true, detail: `${stalkerSeen.api} portal requests ${headers}, programmes in the list, a channel through a one-time link, a film; "${error}"` };
  } finally {
    process.env.KEPULI_MOCK_LIVE_TS = '';
    process.env.KEPULI_MOCK_STALKER_LOOSE = '';
  }
}

/**
 * Every text field with words in it has a cross at its right end that
 * empties it, as the top bar's search has: the sidebar's filter here, a
 * drop-down's filter, and a field of Settings, which the app fills itself.
 */
export async function clearfields(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const crossOf = (field) => `(() => { const f = ${field}; const c = f?.nextElementSibling; if (!f || !c?.classList.contains('field-clear')) return null; const a = f.getBoundingClientRect(), b = c.getBoundingClientRect();
    return { shown: !c.hidden && b.width > 0, inside: b.left >= a.left && b.right <= a.right + 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1, atEnd: a.right - b.right < 8, room: parseFloat(getComputedStyle(f).paddingRight), name: c.getAttribute('aria-label') }; })()`;
  await openLiveList(page, 3);
  const side = `document.getElementById('category-filter')`;
  const all = await evaluate(page, `document.querySelectorAll('#groups .group').length`);
  assert((await evaluate(page, crossOf(side)))?.shown !== true, 'an empty field shows a cross');
  await evaluate(page, `(() => { const f = ${side}; f.focus(); f.value = 'can'; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor(page, `${crossOf(side)}?.shown && document.querySelectorAll('#groups .group').length < ${all}`, 'the cross of the sidebar\'s filter');
  const there = await evaluate(page, crossOf(side));
  assert(there.inside && there.atEnd && there.room >= 30 && there.name === 'Clear', `the sidebar filter's cross: ${JSON.stringify(there)}`);
  await evaluate(page, `${side}.nextElementSibling.click()`, { gesture: true });
  await waitFor(page, `${side}.value === '' && document.querySelectorAll('#groups .group').length === ${all} && document.activeElement === ${side}`, 'the filter emptied by its cross, the focus back in it');
  assert((await evaluate(page, crossOf(side)))?.shown === false, 'the cross stayed on an emptied field');
  // A field the app fills, in a dialog: no letter was typed there.
  await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('setup').open`, 'Settings');
  const filled = await evaluate(page, `(() => { const f = [...document.querySelectorAll('#setup input[type="text"], #setup input[type="password"]')].find((x) => x.value && x.getClientRects().length); if (!f) return null; f.focus(); return f.id; })()`);
  assert(filled, 'no filled field in Settings to look at');
  await waitFor(page, `${crossOf(`document.getElementById('${filled}')`)}?.shown`, `the cross of #${filled} in Settings`);
  const inForm = await evaluate(page, crossOf(`document.getElementById('${filled}')`));
  assert(inForm.inside && inForm.atEnd, `the cross of #${filled}: ${JSON.stringify(inForm)}`);
  // The panel scrolled, the cross goes with its field: it stood still, and
  // was drawn where the field had been.
  const scrolled = await evaluate(page, `(() => { let pane = document.getElementById('${filled}').parentElement; while (pane && !(pane.scrollHeight > pane.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(pane).overflowY))) pane = pane.parentElement;
    if (!pane) { const panel = document.getElementById('${filled}').closest('.setup-panel, form, dialog'); panel.style.maxHeight = '160px'; panel.style.overflowY = 'auto'; pane = panel; }
    pane.scrollTop = 40; return Math.round(pane.scrollTop); })()`);
  await sleep(300);
  const afterScroll = await evaluate(page, crossOf(`document.getElementById('${filled}')`));
  assert(scrolled > 0 && afterScroll.inside, `the cross of #${filled} with its panel scrolled ${scrolled} px: ${JSON.stringify(afterScroll)}`);
  // The password's field has both: its cross to the left of its "show"
  // button, neither over the other, and the words clear of both.
  const both = await evaluate(page, `(async () => { const f = document.getElementById('f-password'); if (!f.getClientRects().length) return null; if (!f.value) { f.value = 'demo'; f.dispatchEvent(new Event('input', { bubbles: true })); }
    f.focus(); await new Promise((r) => setTimeout(r, 300)); const box = (n) => n.getBoundingClientRect(); const a = box(f), c = box(f.parentElement.querySelector('.field-clear')), e = box(document.getElementById('f-password-show'));
    return { cross: c.width > 0, apart: c.right <= e.left + 1, inside: c.left >= a.left && e.right <= a.right + 1 && c.top >= a.top - 1 && c.bottom <= a.bottom + 1, level: Math.abs((c.top + c.bottom) - (e.top + e.bottom)) <= 2, room: parseFloat(getComputedStyle(f).paddingRight) >= a.right - c.left }; })()`);
  assert(both === null || (both.cross && both.apart && both.inside && both.level && both.room), `the password's cross and its "show" button: ${JSON.stringify(both)}`);
  // A field too short for its words and a cross has none: a phone's port
  // field read "87…".
  const short = await evaluate(page, `(async () => { const f = document.getElementById('f-port'); if (!f.getClientRects().length || !f.value) return null; f.style.width = '80px'; f.style.flex = 'none'; f.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 300)); const c = f.nextElementSibling; const said = { cross: c?.classList.contains('field-clear') && !c.hidden, room: parseFloat(getComputedStyle(f).paddingRight) }; f.style.width = ''; f.style.flex = ''; return said; })()`);
  assert(short === null || (!short.cross && short.room < 20), `a short field's cross: ${JSON.stringify(short)}`);
  await evaluate(page, `document.getElementById('setup').close()`);
  return { ok: true, detail: `the sidebar's filter with "can": a cross inside its right end, named "${there.name}", the words ${there.room} px clear of it; pressed, the field was empty with the focus in it and the cross gone; #${filled} in Settings, filled by the app, has one too` };
}

/**
 * The same 100,000 channels as a playlist file of some 200,000 lines,
 * added as an account (importPlaylistFile): how long from Connect to the
 * lists, the channels under All, and the heap after it.
 */
export async function perfplaylist(page, { target }) {
  const N = 100000;
  const BOUNDS = { importMs: 60000, allMs: 20000, heapMb: 900 };
  process.env.KEPULI_MOCK_BULK_LIVE = String(N);
  try {
    await evaluate(page, `chrome.storage.local.set({ config: ${JSON.stringify(XTREAM_ACCOUNT)}, accounts: ${JSON.stringify([XTREAM_ACCOUNT])} })`);
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the connection');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
    await waitFor(page, `document.getElementById('setup').open`, 'the settings');
    await evaluate(page, `document.getElementById('f-add-account').click()`, { gesture: true });
    const size = await evaluate(page, `(async () => {
      const text = await (await fetch(${JSON.stringify(M3U_ACCOUNT.url)})).text();
      const input = document.getElementById('f-file');
      const files = new DataTransfer();
      files.items.add(new File([text], 'Big playlist.m3u', { type: 'audio/x-mpegurl' }));
      input.files = files.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return { mb: Math.round(text.length / 1048576), lines: text.split('\\n').length };
    })()`);
    const t0 = Date.now();
    await evaluate(page, `document.getElementById('f-save').click()`, { gesture: true });
    await waitFor(page, `!document.getElementById('setup').open`, 'the file read in', 120000);
    await waitFor(page, CONNECTED, 'the playlist', 120000);
    const importMs = Date.now() - t0;
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
    const a0 = Date.now();
    await click(page, '#groups', 'All', { timeout: 30000 });
    await waitFor(page, `${LIST_COUNT} >= ${N}`, `the ${N} channels under All`, 60000);
    const allMs = Date.now() - a0;
    const scroll = await scrollFrames(page);
    const heapMb = await evaluate(page, HEAP_MB);
    const got = { importMs, allMs, heapMb };
    const over = Object.entries(BOUNDS).filter(([k, bound]) => got[k] > bound).map(([k, bound]) => `${k} ${got[k]} > ${bound}`);
    if (scroll.p95 > FRAME_BOUND) over.push(`scroll p95 frame ${scroll.p95} ms`);
    if (over.length) throw new Error(`over the bounds: ${over.join('; ')}`);
    return { ok: true, detail: `a ${size.mb} MB file of ${size.lines} lines: read in and connected ${importMs} ms, All ${allMs} ms, scroll p95 frame ${scroll.p95} ms, heap ${heapMb} MB` };
  } finally {
    process.env.KEPULI_MOCK_BULK_LIVE = '';
  }
}
