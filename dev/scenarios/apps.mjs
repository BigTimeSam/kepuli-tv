// Scenarios of dev/playcheck.mjs: the page as each app sees it: the iPhone and iPad app, the Android apps, the television.
// Run by name, `node dev/playcheck.mjs <name>`; what each one is for is said
// over it, and in the list at the top of dev/playcheck.mjs.

import { session, sleep, evaluate, waitFor, CONNECTED, NOW_TITLE, OVERLAY, PLAYING, bare, click, openLiveList, playEpisode, playFirstChannel, pressKey } from './shared.mjs';

/**
 * The page in the app for the iPhone and the iPad (js/platform.js), opened in
 * this browser as player.html?ios=1 with the app's side of the port played
 * by the scenario: what a browser offers and the app does not is gone, the
 * words and the help are an app's, the screen is kept on by the app, VLC
 * is handed the address on a device with MediaSource too, reminders go to
 * the app and a tapped one plays, and the whole of a cast session
 * (js/castui.js): the dialog asked for, a film handed over from its
 * position, the two buttons, a session said again changing nothing, a
 * device that fails, what cannot be cast, a channel handed over as HLS,
 * and the end of the session. The parameter is taken
 * off again at the end, as pseudo does.
 */
export async function iosapp(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  try {
    // A scenario before may have asked for notifications already; the
    // first reminder here is to ask the app.
    await evaluate(page, `chrome.storage.local.remove('notifyAsked')`);
    return await iosappCourse(page, plain);
  } finally {
    await evaluate(page, `chrome.storage.local.remove(['notifyAsked', 'watchAsked'])`).catch(() => {});
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

async function iosappCourse(page, plain) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  // The app's side of the port: what the page sent is kept, a request is
  // answered from __answers, and __say speaks as the app does unasked.
  // With `session` the app speaks as it does of a session that is on: at
  // once, while the player still starts.
  const openApp = async (session = false) => {
    // Marked, so that the page before is not taken for the one that loads.
    await evaluate(page, `(document.documentElement.dataset.before = '1', true)`);
    await page.call('Page.navigate', { url: `${plain}?ios=1` });
    if (session) await waitFor(page, `!document.documentElement.dataset.before && document.documentElement.classList.contains('ios') && Boolean(document.getElementById('overlay-title'))`, 'the app\'s page', 15000, 50);
    else {
      await sleep(1000);
      await waitFor(page, CONNECTED, 'the connection in the app\'s page');
    }
    await evaluate(page, `(async () => {
      const listeners = [];
      window.__sent = [];
      window.__answers = { 'notify.get': { on: true, system: 'unasked' }, 'notify.set': { on: true, system: 'granted' }, 'cast.load': {}, 'reminders.clear': {} };
      window.__say = (message) => listeners.forEach((l) => l(message));
      window.__unsafe = { top: 62, right: 0, bottom: 34, left: 0 };
      (await import('./js/host.js')).attach({
        postMessage(m) { window.__sent.push(m); const a = window.__answers[m.type]; if (m.id && a) setTimeout(() => window.__say({ re: m.id, ok: !a.error, ...a }), 20);
          // Kept past a page that loads itself again once it is answered (the last account removed).
          if (m.type === 'reminders.clear') sessionStorage.setItem('kepuli-cleared', JSON.stringify([...JSON.parse(sessionStorage.getItem('kepuli-cleared') || '[]'), m]));
          // Full screen is the app's: it takes the whole screen and says so, with the strips that are not safe (__unsafe).
          if (m.type === 'screen.full') setTimeout(() => window.__say({ type: 'screen', full: m.on, ...(m.on ? window.__unsafe : { top: 0, right: 0, bottom: 0, left: 0 }) }), 20); },
        onMessage: { addListener: (l) => listeners.push(l) }, onDisconnect: { addListener() {} } });
      // Every message the strip shows, in order: a later one replaces an earlier.
      window.__toasts = [];
      new MutationObserver(() => window.__toasts.push(document.getElementById('toast-text').textContent)).observe(document.getElementById('toast-text'), { childList: true });
      window.__say({ type: 'host', v: 1, idiom: 'pad', version: '1.13.0', build: '11300.1', debug: true, simulator: true });
      if (${session}) {
        window.__say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
        window.__say({ type: 'cast.media', state: 'playing', reason: null, position: 90, duration: 120 });
      } else window.__say({ type: 'cast.state', state: 'disconnected', device: null, devices: -1 });
      return true; })()`);
    if (session) await waitFor(page, CONNECTED, 'the connection in the app\'s page');
  };
  const sent = (type) => evaluate(page, `window.__sent.filter((m) => m.type === ${JSON.stringify(type)})`);
  const say = (message) => evaluate(page, `(window.__say(${JSON.stringify(message)}), true)`);
  const words = (...keys) => evaluate(page, `import('./js/i18n.js').then((m) => ${JSON.stringify(keys)}.map((key) => m.t(key)))`);
  // The messages shown since the last look.
  const toasts = () => evaluate(page, `new Promise((r) => setTimeout(() => r(window.__toasts.splice(0)), 50))`);
  const OVERLAY = `(() => { const o = document.getElementById('overlay'); return { shown: !o.hidden, title: document.getElementById('overlay-title').textContent,
    buttons: [...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent) }; })()`;
  const loads = async () => (await sent('cast.load')).length;
  const playFilm = (pick, startAt = 0) => evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
    const film = (await state.lib.ensureFull('movie')).find(${pick}); playItem(film, { startAt: ${startAt} }); return String(film.id); })()`, { gesture: true });
  // The nth hand-over, and the app's answer to it (the fake's comes in
  // 20 ms): what the device says before that is not yet listened to.
  const waitLoad = async (n, what) => { await waitFor(page, `window.__sent.filter((m) => m.type === 'cast.load').length === ${n}`, what, 15000); await sleep(150); };
  // A channel of the list with an archive, and its HLS address.
  const archived = () => evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { streamUrl } = await import('./js/xtream.js');
    const { XtreamApi } = await import('./js/api.js');
    const channels = await new XtreamApi(state.config).streams('live');
    const row = state.rows.find((r) => r.k === 0 && channels.some((c) => String(c.id) === String(r.id) && c.archive > 0));
    return { name: row.n, address: streamUrl(state.config, row, 'm3u8') }; })()`);
  const [castOn, castControls, castStop, castCannot, castFailed, castPlaying, notifyDenied] = await (async () => { await openApp(); return words('cast.on', 'cast.controls', 'cast.stop', 'cast.cannot', 'cast.failed', 'cast.playing', 'setup.notify.denied'); })();

  /* What the app does not offer, and the words of an app. */
  const shown = await evaluate(page, `(async () => { const gone = (node) => getComputedStyle(node).display === 'none';
    const $ = (id) => document.getElementById(id);
    document.getElementById('btn-settings').click();
    const texts = [];
    for (const tab of document.querySelectorAll('#setup [role="tab"]')) {
      tab.click();
      for (const hint of document.querySelectorAll('#setup .hint-btn')) if (hint.getClientRects().length && hint.getAttribute('aria-expanded') !== 'true') hint.click();
      await new Promise((r) => setTimeout(r, 50));
      texts.push($('setup').innerText);
    }
    const setupHelp = document.querySelector('#setup a.setup-help').href;
    // The note is shown on a first run; here it is asked to show.
    $('setup-grant-note').hidden = false;
    const record = gone(document.querySelector('#setup [aria-labelledby="group-record"]')), sync = gone($('sync-box')), grant = gone($('setup-grant-note'));
    $('setup-grant-note').hidden = true;
    $('setup').close();
    $('btn-help').click();
    const { t } = await import('./js/i18n.js');
    const fold = document.querySelector('#help details');
    // What a finger does comes first; the keys, every one, behind the one fold.
    const help = { touch: [...document.querySelectorAll('#help .help-touch li')].filter((li) => li.getClientRects().length).map((li) => li.textContent),
      expected: ['help.touch.full', 'help.touch.menu', 'help.touch.guide'].map((key) => t(key)), open: fold.open,
      heading: gone(document.querySelector('#help h3')) && gone($('help-keys')), fold: fold.querySelector('.section-label').textContent === t('help.shortcuts'),
      keys: fold.querySelectorAll('dt').length, button: $('btn-help').title === t('btn.help') };
    fold.open = true;
    texts.push($('help').innerText);
    const links = [...document.querySelectorAll('#help a')].filter((a) => !gone(a)).map((a) => a.href);
    const back = gone(document.querySelector('#help [data-i18n="help.back"]'));
    $('help').close();
    return { ios: document.documentElement.classList.contains('ios'), screen: gone($('btn-screen')), record, sync, grant, back, help,
      recordButtons: gone($('btn-record')) && gone($('btn-recordings-menu')),
      canRecord: (await import('./js/recordingsui.js')).canRecord, castItem: Boolean($('btn-cast')), castTop: !gone($('btn-cast-top')),
      browser: texts.join(' | ').match(/[^.|]*\\b(browser|Chrome|Firefox)\\b[^.|]*/i)?.[0] || null, setupHelp, links }; })()`);
  assert(shown.ios && shown.screen && shown.record && shown.sync && shown.grant && shown.back && shown.recordButtons && shown.canRecord === false,
    `what the app does not offer is still there: ${JSON.stringify(shown)}`);
  assert(shown.browser === null, `Settings or the help names a browser in the app: "${shown.browser}"`);
  assert(shown.help.touch.length === 3 && shown.help.touch.join('|') === shown.help.expected.join('|') && shown.help.heading && shown.help.fold && shown.help.keys === 19 && !shown.help.open && shown.help.button,
    `the help in the app, where a pointer hovers: ${JSON.stringify(shown.help)}`);
  // On an iPhone nothing hovers: the keys stay folded away.
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: true });
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true });
  const folded = await evaluate(page, `(() => { document.getElementById('btn-help').click(); const fold = document.querySelector('#help details');
    const seen = { open: fold.open, touch: document.querySelector('#help .help-touch').getClientRects().length > 0 };
    document.getElementById('help').close(); return seen; })()`);
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: false });
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  assert(!folded.open && folded.touch, `the help where nothing hovers: ${JSON.stringify(folded)}`);
  const GUIDE = 'https://kepuli.tv/iptv-app-iphone-ipad/';
  assert(shown.setupHelp === GUIDE && shown.links[0] === GUIDE && new Set(shown.links).has('https://kepuli.tv/privacy/')
    && new Set(shown.links).has('https://kepuli.tv/licences/'), `the help's links in the app: ${shown.setupHelp}, ${shown.links.join(', ')}`);
  assert(!shown.castItem && shown.castTop, `before a device is known the bar has the Cast mark, to ask for one, and the menu no second one: ${JSON.stringify(shown)}`);

  /* A press outside a row's menu closes the menu and nothing more. On a
     phone nearly everything outside it is a row, and the press that closed
     a menu opened by mistake started the channel under the finger, in the
     place of what was playing. The next press is the row's own. */
  await openLiveList(page, 5);
  const pressRow = async (index) => {
    const at = await evaluate(page, `(() => { const row = document.querySelectorAll('#list .row')[${index}], r = row.getBoundingClientRect(), x = r.left + 40, y = r.top + r.height / 2;
      return { x, y, row: row.contains(document.elementFromPoint(x, y)), name: row.querySelector('.row-name').title }; })()`);
    assert(at.row, `row ${index} is not what lies at ${at.x}, ${at.y}`);
    await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y });
    await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', x: at.x, y: at.y, button: 'left', clickCount: 1 });
    await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'left', clickCount: 1 });
    await sleep(400);
    return at.name;
  };
  await evaluate(page, `document.querySelector('#list .row .row-more').click()`);
  await waitFor(page, `document.querySelector('.row-menu:popover-open')`, 'a row\'s menu');
  // The press under test is one made with the menu open. The menu closes
  // on any scroll or resize of the window (js/rowmenu.js), and on the CI's
  // virtual screen a late resize closed it once before the press, which
  // was then an ordinary press and played the row: once the window has
  // settled the menu is opened again if it has gone.
  await sleep(300);
  if (!await evaluate(page, `Boolean(document.querySelector('.row-menu:popover-open'))`)) {
    await evaluate(page, `document.querySelector('#list .row .row-more').click()`);
    await waitFor(page, `document.querySelector('.row-menu:popover-open')`, 'a row\'s menu again');
  }
  await pressRow(4);
  const outside = await evaluate(page, `import('./js/state.js').then(({ state }) => ({ menu: Boolean(document.querySelector('.row-menu')), playing: Boolean(state.playing) }))`);
  assert(!outside.menu && !outside.playing, `a press on another row with a row's menu open: ${JSON.stringify(outside)}`);
  const pressed = await pressRow(4);
  await waitFor(page, PLAYING, 'the row pressed once its menu had closed');
  assert(await evaluate(page, NOW_TITLE) === pressed, `the press after the menu had closed played ${await evaluate(page, NOW_TITLE)}, not ${pressed}`);

  /* The screen kept on by the app: said once at each change. */
  const awake = [];
  const told = async () => { await sleep(500); awake.push((await sent('awake')).map((m) => m.on)); };
  await playFirstChannel(page);
  await told();
  await evaluate(page, `document.getElementById('video').pause()`, { gesture: true });
  await told();
  await evaluate(page, `document.getElementById('video').play()`, { gesture: true });
  await told();
  assert(awake[0].at(-1) === true && awake[1].length === awake[0].length + 1 && awake[1].at(-1) === false && awake[2].length === awake[1].length + 1 && awake[2].at(-1) === true,
    `a channel playing, paused and playing again told the app ${awake.map((a) => a.join()).join(' | ')}`);

  const screen = await iosappScreen(page, assert, sent, say);

  /* VLC takes the address where MediaSource is there too (the iPad). */
  const handed = await evaluate(page, `(async () => { const { playExternal } = await import('./js/externalui.js');
    const clicks = [], click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { clicks.push({ href: this.href, download: this.download, target: this.target }); };
    try { playExternal(); await new Promise((r) => setTimeout(r, 2800)); } finally { HTMLAnchorElement.prototype.click = click; }
    return { clicks, mediaSource: typeof MediaSource }; })()`, { gesture: true });
  // The App Store's page without a target: WebKit drops a click that opens
  // a window from a timer, and the app hands the address on either way.
  assert(handed.mediaSource === 'function' && handed.clicks.length === 2 && !handed.clicks[0].download
    && /^vlc-x-callback:\/\/x-callback-url\/stream\?url=http%3A%2F%2F/.test(handed.clicks[0].href)
    && /^https:\/\/apps\.apple\.com\//.test(handed.clicks[1].href) && handed.clicks[1].target === '', `the hand-off in the app: ${JSON.stringify(handed)}`);

  /* Reminders are the app's notifications; one tapped plays its channel. */
  const reminder = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { toggleReminder } = await import('./js/remindersui.js');
    const store = await import('./js/config.js');
    const channel = state.rows.find((r) => r.k === 0), start = Date.now() + 10 * 60000;
    // The system refuses at this first question, as a viewer may.
    window.__answers['notify.set'] = { on: true, system: 'denied' };
    window.__toasts.length = 0;
    toggleReminder(channel, { title: 'Evening News', start, stop: start + 30 * 60000 });
    await new Promise((r) => setTimeout(r, 400));
    // Refused, the reminder is not set (its bell promised a notification),
    // and the message has the way to the device's settings.
    const { reminders } = await import('./js/remindersui.js'); const { t } = await import('./js/i18n.js');
    const action = document.querySelector('#toast .toast-action'), clicks = [], click = HTMLAnchorElement.prototype.click;
    const refusal = { kept: reminders.size, handed: window.__sent.filter((m) => m.type === 'reminders.set').at(-1).items.length, action: action?.textContent, expected: t('setup.notify.open') };
    HTMLAnchorElement.prototype.click = function () { clicks.push(this.href); };
    try { action?.click(); } finally { HTMLAnchorElement.prototype.click = click; }
    const toasts = window.__toasts.splice(0);
    // Set again: the leave has been asked for once, so it is set, for as long as the app is open.
    toggleReminder(channel, { title: 'Evening News', start, stop: start + 30 * 60000 });
    await new Promise((r) => setTimeout(r, 400));
    return { name: channel.n, id: String(channel.id), start, account: store.currentAccount(), toasts, refusal: { ...refusal, clicks } }; })()`, { gesture: true });
  // What says where notifications are turned on is left to be read: the
  // reminder's own message replaced it at once.
  assert(reminder.toasts.at(-1) === notifyDenied, `the first reminder, refused by the system, said ${JSON.stringify(reminder.toasts)}`);
  assert(reminder.refusal.kept === 0 && reminder.refusal.handed === 0 && reminder.refusal.action === reminder.refusal.expected && reminder.refusal.clicks.join() === 'app-settings:',
    `the first reminder, refused: ${JSON.stringify(reminder.refusal)}`);
  const [asked] = await sent('notify.set');
  const set = (await sent('reminders.set')).at(-1);
  assert(asked?.on === true && typeof asked.id === 'number', `the first reminder asked the app for notifications: ${JSON.stringify(asked)}`);
  assert(set && set.account === reminder.account && set.items.length === 1 && set.items[0].at === reminder.start - 60000 && typeof set.items[0].id === 'string'
    && set.items[0].text.includes('Evening News') && set.items[0].text.includes(reminder.name) && String(set.items[0].channel.id) === reminder.id,
  `the reminder handed to the app: ${JSON.stringify(set)}`);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await waitFor(page, `!(${PLAYING})`, 'the player stopped', 5000);
  // The app says a tap again to a page loaded after its process had ended,
  // with the tap's own time: one over a minute old starts nothing.
  await say({ type: 'reminder.open', channel: set.items[0].channel, account: set.account, id: set.items[0].id, at: Date.now() - 61000 });
  await sleep(700);
  const late = { playing: await evaluate(page, PLAYING), kept: await evaluate(page, `chrome.storage.local.get('watchAsked').then((d) => 'watchAsked' in d)`) };
  assert(!late.playing && !late.kept, `a tap heard a minute late: ${JSON.stringify(late)}`);
  await say({ type: 'reminder.open', channel: set.items[0].channel, account: set.account, id: set.items[0].id, at: Date.now() });
  await waitFor(page, PLAYING, 'the channel of the notification tapped');
  assert(await evaluate(page, NOW_TITLE) === reminder.name, `the tapped reminder played ${await evaluate(page, NOW_TITLE)}, not ${reminder.name}`);
  // A reminder that is due when the page looks: said in the strip, with
  // Watch, unless its notification is what the viewer has just tapped.
  // The app's notification leaves the page's list as it was, and the
  // strip said the reminder again over the channel that was starting.
  const due = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { toggleReminder, reminderKey } = await import('./js/remindersui.js');
    const { t } = await import('./js/i18n.js'); const { clock } = await import('./js/format.js'); const { shownName } = await import('./js/coversui.js'); const store = await import('./js/config.js');
    const [, second, third] = state.rows.filter((r) => r.k === 0), start = Date.now() + 30000, pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const said = (channel, title) => t('guide.remind.soon', { title, time: clock(start), channel: shownName(channel) });
    window.__toasts.length = 0;
    toggleReminder(second, { title: 'Late Film', start, stop: start + 30 * 60000 });
    const id = reminderKey(second, { start });
    window.__say({ type: 'reminder.open', channel: JSON.parse(JSON.stringify(second)), account: store.currentAccount(), id, at: Date.now() });
    await pause(1500);
    const tapped = window.__toasts.splice(0);
    toggleReminder(third, { title: 'Other Film', start, stop: start + 30 * 60000 });
    await pause(1500);
    const untapped = window.__toasts.splice(0);
    return { name: second.n, tapped: tapped.includes(said(second, 'Late Film')), untapped: untapped.includes(said(third, 'Other Film')), left: (await store.loadReminders()).map((r) => r.title) }; })()`, { gesture: true });
  await waitFor(page, `${PLAYING} && ${NOW_TITLE} === ${JSON.stringify(due.name)}`, 'the channel of the due reminder tapped');
  assert(!due.tapped && due.untapped && !due.left.includes('Late Film') && !due.left.includes('Other Film'), `a due reminder tapped, and one not: ${JSON.stringify(due)}`);
  // The switch in Settings, refused by the system: it falls back and says where.
  // Under the switch, where it can be read: the strip lies behind a dialog.
  // Then allowed in the device's settings, which the app says unasked when
  // it is in front again: the switch and the page follow.
  const refused = await evaluate(page, `(async () => { const $ = (id) => document.getElementById(id), pause = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__answers['notify.set'] = { on: true, system: 'denied' };
    $('btn-settings').click();
    // The port comes filled in and is selected when the focus reaches it:
    // a phone's Next put the caret after it, and 8841 typed made 80808841.
    const port = $('f-port'); $('f-host').focus(); port.focus(); await pause(100);
    const selected = port.value.length > 0 && port.selectionStart === 0 && port.selectionEnd === port.value.length;
    $('tab-general').click(); await pause(300);
    const hint = $('notify-hint'), box = $('f-notify'), quiet = hint.getClientRects().length === 0;
    window.__toasts.length = 0;
    box.checked = false; box.click();
    await pause(400);
    hint.scrollIntoView({ block: 'nearest' });
    const r = hint.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const out = { selected, quiet, checked: box.checked, hint: hint.textContent, read: r.height > 0 && hint.contains(at), toasts: window.__toasts.length,
      asked: window.__sent.filter((m) => m.type === 'notify.set').at(-1).on };
    window.__say({ type: 'notify', on: true, system: 'granted' });
    out.allowed = { checked: box.checked, hint: hint.getClientRects().length === 0, notifying: (await import('./js/remindersui.js')).notifying };
    $('setup').close();
    // The page's theme setting goes to the app, for the keyboard and the
    // dialogs the system draws.
    const { applyTheme } = await import('./js/theme.js'); const { state } = await import('./js/state.js');
    applyTheme('dark'); applyTheme(state.settings.theme);
    out.themes = window.__sent.filter((m) => m.type === 'screen.theme').slice(-2).map((m) => m.theme);
    return out; })()`, { gesture: true });
  assert(refused.asked === true && refused.checked === false && refused.quiet && refused.hint === notifyDenied && refused.read && refused.toasts === 0, `notifications refused by the system: ${JSON.stringify(refused)}`);
  assert(refused.allowed.checked && refused.allowed.hint && refused.allowed.notifying, `notifications allowed in the device's settings meanwhile: ${JSON.stringify(refused.allowed)}`);
  assert(refused.selected, 'the port was not selected when the focus reached it');
  assert(refused.themes[0] === 'dark' && ['dark', 'light', 'system'].includes(refused.themes[1]), `the theme said to the app: ${refused.themes.join()}`);

  /* The cast course. A device near puts the mark on the bar; the dialog is the app's. */
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1 });
  await evaluate(page, `document.getElementById('btn-cast-top').click()`, { gesture: true });
  const mark = await evaluate(page, `(() => { const b = document.getElementById('btn-cast-top'); return { shown: b.getClientRects().length > 0, on: b.classList.contains('on') }; })()`);
  assert(mark.shown && !mark.on && (await sent('cast.prompt')).length === 1, `the Cast mark with a device near: ${JSON.stringify(mark)}, ${(await sent('cast.prompt')).length} prompt(s)`);
  // In sight before anything plays, too, in a window of one pane and over
  // the guide in a low one: the mark stood on the player's bar, which
  // neither shows then, and with it went the only way to a device.
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await waitFor(page, `!(${PLAYING})`, 'the player stopped', 5000);
  const MARK = `(() => { const r = document.getElementById('btn-cast-top').getBoundingClientRect(), bar = document.querySelector('.topbar').getBoundingClientRect();
    return { shown: r.width >= 30 && r.height >= 30, inBar: r.top >= bar.top && r.bottom <= bar.bottom && r.left >= 0 && r.right <= innerWidth, fits: document.documentElement.scrollWidth <= innerWidth,
      playing: Boolean(document.querySelector('main.has-playback')), guide: document.getElementById('main').classList.contains('guide') }; })()`;
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const upright = await evaluate(page, MARK);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 750, height: 380, deviceScaleFactor: 1, mobile: true });
  await evaluate(page, `(document.getElementById('compact-browse').click(), document.getElementById('tab-live').click(), true)`);
  await sleep(500);
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await sleep(700);
  const lowGuide = await evaluate(page, MARK);
  await evaluate(page, `document.getElementById('epg-close').click()`);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  assert(upright.shown && upright.inBar && upright.fits && !upright.playing && lowGuide.shown && lowGuide.inBar && lowGuide.fits && lowGuide.guide,
    `the Cast mark with nothing playing: upright ${JSON.stringify(upright)}, over the guide lying down ${JSON.stringify(lowGuide)}`);
  // A film playing here goes over when the device connects, from its position.
  await playFilm(`(f) => String(f.id) === '5000'`, 42);
  await waitFor(page, PLAYING, 'the film here');
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  await waitLoad(1, 'the film handed to the device');
  const [load] = await sent('cast.load');
  const over = await evaluate(page, `(async () => ({ overlay: ${OVERLAY}, engine: (await import('./js/playing.js')).playback.engineKey, title: ${NOW_TITLE},
    on: document.getElementById('btn-cast-top').classList.contains('on') }))()`);
  assert(/\/movie\/demo\/demo\/5000\.mp4$/.test(load.url) && load.contentType === 'video/mp4' && load.live === false && load.startAt >= 42 && load.startAt < 60
    && load.title === over.title && !('image' in load) && typeof load.id === 'number', `the film handed over: ${JSON.stringify({ ...load, url: load.url.replace(/^.*\/movie/, '…/movie') })}`);
  assert(over.engine === null && over.on && over.overlay.shown && over.overlay.title === castOn.replace('{device}', 'Living Room TV')
    && over.overlay.buttons.join('|') === `${castControls}|${castStop}`, `the page while the device plays: ${JSON.stringify(over)}`);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 50, duration: 120 });
  assert((await evaluate(page, `document.getElementById('now-sub').textContent`)).includes(castPlaying), 'the line under the title does not say the device plays');
  await evaluate(page, `document.querySelector('#overlay-actions button').click()`, { gesture: true });
  assert((await sent('cast.controls')).length === 1, 'Remote control did not ask for the app\'s controls');
  // The session said again, as after the phone was unlocked: nothing starts.
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 60, duration: 120 });
  await sleep(500);
  assert(await loads() === 1 && !await evaluate(page, PLAYING), `a session said again started something: ${await loads()} load(s)`);
  // The device fails: said, and the film plays on here from where it was.
  await say({ type: 'cast.media', state: 'idle', reason: 'error', position: 60, duration: 120 });
  await waitFor(page, PLAYING, 'the film here after the device failed');
  const failed = { toast: (await toasts()).at(-1), at: await evaluate(page, `document.getElementById('video').currentTime`) };
  assert(failed.toast === castFailed && failed.at >= 60 && (await sent('cast.stop')).length === 1 && await loads() === 1,
    `after the device failed: ${JSON.stringify(failed)}, ${(await sent('cast.stop')).length} stop(s), ${await loads()} load(s)`);
  // An MKV episode cannot be cast: said, and it plays here.
  await playEpisode(page);
  const mkv = await toasts();
  assert(mkv.at(-1) === castCannot && await loads() === 1, `an MKV episode: "${mkv.join('", "')}", ${await loads()} load(s)`);
  // Its subtitles' look, opened by a finger: no picker takes the focus (an
  // iPhone springs a focused picker's menu open over the panel), and the
  // text keeps inside a phone's small picture while the panel or the
  // controls lift it: lifted by a desktop's measures it stood over the
  // heading above the picture, and on the controls in its middle.
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: true });
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true });
  await sleep(500);
  const look = await evaluate(page, `(async () => { const $ = (id) => document.getElementById(id), wrap = $('videowrap'), sub = wrap.querySelector('.subdisplay');
    document.activeElement.blur();
    $('btn-sublook').click();
    await new Promise((r) => setTimeout(r, 400));
    const opened = { coarse: matchMedia('(pointer: coarse)').matches, shown: !$('sublook-pop').hidden, focus: document.activeElement.tagName, looking: wrap.classList.contains('looking') };
    const kept = sub.innerHTML, classes = wrap.className;
    sub.style.transition = 'none';
    sub.innerHTML = '<div class="cue">Nobody has been up<br>there in forty years.</div>';
    const lifted = (name) => { wrap.classList.remove('controls', 'looking'); wrap.classList.add(name);
      const w = wrap.getBoundingClientRect(), c = sub.firstElementChild.getBoundingClientRect();
      return { above: Math.round(c.top - w.top), under: Math.round(w.bottom - c.bottom), below: Math.round(c.top - w.top - w.height / 2), picture: Math.round(w.height) }; };
    const lifts = { looking: lifted('looking'), controls: lifted('controls') };
    wrap.className = classes; sub.innerHTML = kept; sub.style.transition = '';
    $('btn-sublook').click();
    return { ...opened, ...lifts, picture: lifts.looking.picture, closed: $('sublook-pop').hidden }; })()`, { gesture: true });
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: false });
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  assert(look.coarse && look.shown && look.looking && look.focus !== 'SELECT' && look.closed, `the subtitles' look opened by a finger: ${JSON.stringify(look)}`);
  // Clear of WebKit's row along the bottom (some 30 px) and under the
  // marks in the middle (some 15 px either side of it).
  assert(look.picture > 150 && look.picture < 260 && look.looking.above >= 0 && look.controls.above >= 0 && look.controls.under >= 36 && look.controls.below >= 15,
    `a subtitle lifted in a picture ${look.picture} px high: under the look's panel ${JSON.stringify(look.looking)}, over the controls ${JSON.stringify(look.controls)}`);
  // Another film goes straight to the device.
  const other = await playFilm(`(f) => f.ext === 'mp4' && String(f.id) !== '5000'`);
  await waitLoad(2, 'another film handed to the device');
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 5, duration: 120 });
  assert(!await evaluate(page, PLAYING) && new RegExp(`/movie/demo/demo/${other}\\.mp4$`).test((await sent('cast.load'))[1].url), 'a film started during a session did not go to the device');
  // A channel whose server sends the header goes over as HLS.
  await openLiveList(page, 3);
  const channel = await archived();
  await evaluate(page, `[...document.querySelectorAll('#list .row-name')].find((n) => n.title === ${JSON.stringify(channel.name)}).closest('.row').click()`, { gesture: true });
  await waitLoad(3, 'the channel handed to the device');
  const live = (await sent('cast.load'))[2];
  assert(live.url === channel.address && /\/live\/demo\/demo\/\d+\.m3u8$/.test(live.url) && live.contentType === 'application/x-mpegURL' && live.live === true && live.hls === 'ts' && live.startAt === 0
    && !await evaluate(page, PLAYING), `the channel handed over: ${JSON.stringify({ ...live, url: live.url.replace(/^.*\/live/, '…/live') })}`);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 0, duration: null });
  // Its archive cannot be cast: the device lets go, and it plays here.
  await toasts();
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await click(page, '#epgv-actions', 'Start from the beginning', { gesture: true });
  await waitFor(page, PLAYING, 'the archive here');
  const archive = await toasts();
  assert(archive.at(-1) === castCannot && (await sent('cast.stop')).length === 2 && await loads() === 3,
    `catch-up during a session: "${archive.join('", "')}", ${(await sent('cast.stop')).length} stop(s), ${await loads()} load(s)`);
  await evaluate(page, `document.getElementById('epg-close').click()`);
  const stops = async () => (await sent('cast.stop')).length;
  // The film the device failed on, chosen while the device plays another:
  // it plays here, and the device lets go of the other, as the account
  // has one connection. It played on, and its place was still followed.
  await playFilm(`(f) => String(f.id) === '${other}'`);
  await waitLoad(4, 'the other film handed to the device');
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 10, duration: 120 });
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitFor(page, PLAYING, 'the film the device failed on, here');
  assert(await stops() === 3 && await loads() === 4, `the film the device failed on, chosen while it played another: ${await stops()} stop(s), ${await loads()} load(s)`);
  await say({ type: 'cast.media', state: 'idle', reason: 'stopped', position: 12, duration: 120 });
  await sleep(300);
  assert(await evaluate(page, PLAYING), 'the device stopping what it was told to stop ended the film playing here');
  // Left while the device still fetches what it was handed: the app has
  // nothing to stop yet and keeps the stop until the device has taken the
  // stream (CastService, stopWhenLoaded), so the page says it once. By
  // the logo, and for an episode the device cannot play.
  const answerLater = async (leave, what) => {
    const before = { stops: await stops(), loads: await loads() };
    await evaluate(page, `(delete window.__answers['cast.load'], true)`);
    await playFilm(`(f) => String(f.id) === '${other}'`);
    await waitFor(page, `window.__sent.filter((m) => m.type === 'cast.load').length === ${before.loads + 1}`, `${what}: the film handed over`, 15000);
    await leave();
    const left = await stops();
    await evaluate(page, `(() => { window.__answers['cast.load'] = {}; window.__say({ re: window.__sent.filter((m) => m.type === 'cast.load').at(-1).id, ok: true }); return true; })()`);
    await sleep(300);
    assert(left === before.stops + 1 && await stops() === before.stops + 1, `${what}: ${left - before.stops} stop(s) on leaving and ${await stops() - left} once the device had taken the film`);
  };
  await answerLater(async () => { await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true }); await sleep(300); }, 'left by the logo during the hand-over');
  await answerLater(async () => { await toasts(); await playEpisode(page); assert((await toasts()).at(-1) === castCannot, 'the MKV episode was not said to stay here'); }, 'an MKV episode chosen during the hand-over');
  assert(await evaluate(page, PLAYING) && !(await evaluate(page, OVERLAY)).shown, 'the episode does not play here, or the session\'s words lie over it');
  // The film again; Stop casting ends the session, and it plays on here.
  await playFilm(`(f) => String(f.id) === '${other}'`);
  await waitLoad(7, 'the film handed to the device again');
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 70, duration: 120 });
  await evaluate(page, `document.querySelectorAll('#overlay-actions button')[1].click()`, { gesture: true });
  assert((await sent('cast.end')).length === 1, 'Stop casting did not end the session');
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1, position: 80 });
  await waitFor(page, PLAYING, 'the film here after the session ended');
  const after = await evaluate(page, `({ at: document.getElementById('video').currentTime, on: document.getElementById('btn-cast-top').classList.contains('on'), title: ${NOW_TITLE} })`);
  assert(after.at >= 80 && !after.on && await loads() === 7, `after the session ended: ${JSON.stringify(after)}, ${await loads()} load(s)`);
  // A film seen to its end on the device is seen: the tick on its cover,
  // and no place to go on from. With resume points off it is seen as well.
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  await waitLoad(8, 'the film handed over when the device was chosen again');
  // The device reports every five seconds, so its last word before the
  // end is short of the 96 % that marks a film seen by its place: the
  // device's "finished" is what marks this one, and takes its place away.
  const ended = await evaluate(page, `(async () => { const { state } = await import('./js/state.js');
    const key = '1:${other}', was = state.settings.resumeEnabled;
    state.settings.resumeEnabled = true;
    window.__say({ type: 'cast.media', state: 'playing', reason: null, position: 90, duration: 120 });
    const before = { kept: state.resume.get(key)?.position, seen: state.seen.get(key)?.on === true };
    window.__say({ type: 'cast.media', state: 'idle', reason: 'finished', position: 120, duration: 120 });
    await new Promise((r) => setTimeout(r, 300));
    const after = { seen: state.seen.get(key)?.on === true, resume: state.resume.has(key), playing: Boolean(state.playing) };
    state.settings.resumeEnabled = was;
    return { before, after }; })()`);
  assert(ended.before.kept === 90 && !ended.before.seen && ended.after.seen && !ended.after.resume && !ended.after.playing, `a film seen to its end on the device: ${JSON.stringify(ended)}`);
  // Past 96 % of its length a film is seen by its place alone, with resume points off as well.
  const third = await playFilm(`(f) => f.ext === 'mp4' && !['5000', '${other}'].includes(String(f.id))`);
  await waitLoad(9, 'a third film handed to the device');
  const near = await evaluate(page, `(async () => { const { state } = await import('./js/state.js');
    const key = '1:${third}', was = state.settings.resumeEnabled, before = state.seen.get(key)?.on === true;
    state.settings.resumeEnabled = false;
    window.__say({ type: 'cast.media', state: 'playing', reason: null, position: 118, duration: 120 });
    state.settings.resumeEnabled = was;
    return { before, seen: state.seen.get(key)?.on === true, resume: state.resume.has(key) }; })()`);
  assert(!near.before && near.seen && !near.resume, `a film past 96 % on the device, resume points off: ${JSON.stringify(near)}`);
  /* What ended while the phone slept. The app could not hear the device,
     and says so: "gone" when the session came back and the device has
     nothing on, "stale" with the session's end. Nothing starts here (the
     place known is from before the sleep), the session's words go, and a
     film is seen only if it was running when last heard and has had the
     time to reach its end. The page kept "Playing on …" over an idle
     device, or began the film here from where the phone fell asleep. */
  const SEEN = `(async () => { const { state } = await import('./js/state.js');
    return { seen: state.seen.get('1:5000')?.on === true, item: Boolean(state.playing), playing: ${PLAYING}, overlay: ${OVERLAY} }; })()`;
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitLoad(10, 'the film handed to the device before the phone slept');
  const asleep = { before: await evaluate(page, SEEN) };
  await say({ type: 'cast.media', state: 'paused', reason: null, position: 114, duration: 120 });
  await sleep(1500);
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  await say({ type: 'cast.media', state: 'idle', reason: null, position: 0, duration: null });
  asleep.resumed = await evaluate(page, SEEN);
  await say({ type: 'cast.media', state: 'idle', reason: 'gone', position: 0, duration: null });
  await sleep(500);
  asleep.gone = await evaluate(page, SEEN);
  assert(!asleep.before.seen && asleep.resumed.item && asleep.resumed.overlay.buttons.includes(castStop), `a session resumed before the device has said what it has on: ${JSON.stringify(asleep.resumed)}`);
  assert(!asleep.gone.item && !asleep.gone.playing && !asleep.gone.seen && !asleep.gone.overlay.buttons.includes(castStop) && await loads() === 10,
    `a paused film gone from the device after a sleep: ${JSON.stringify(asleep.gone)}, ${await loads()} load(s)`);
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitLoad(11, 'the film handed to the device again');
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 114, duration: 120 });
  asleep.running = await evaluate(page, SEEN);
  await sleep(1500);
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1, stale: true });
  await sleep(800);
  asleep.stale = await evaluate(page, SEEN);
  assert(!asleep.running.seen && !asleep.stale.item && !asleep.stale.playing && asleep.stale.seen && !asleep.stale.overlay.buttons.includes(castStop) && await loads() === 11,
    `a film that ran to its end while the phone slept: before ${JSON.stringify(asleep.running)}, after ${JSON.stringify(asleep.stale)}, ${await loads()} load(s)`);

  /* A film handed over at its middle, and the session ends while the
     device still loads it: it plays on here from that place. A device that
     loads says zero, the page took that for where the film had got to, and
     the film began again from its beginning. */
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  await playFilm(`(f) => String(f.id) === '5000'`, 70);
  await waitLoad(12, 'the film handed over at 70 s');
  await say({ type: 'cast.media', state: 'buffering', reason: null, position: 0, duration: null });
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1 });
  await waitFor(page, PLAYING, 'the film here, the session ended as the device loaded it');
  const loading = await evaluate(page, `document.getElementById('video').currentTime`);
  assert(loading >= 70 && loading < 90, `the session ended while the device loaded a film handed over at 70 s: here it is at ${loading} s`);
  /* Open in VLC while the device plays: the device lets go first (the
     account has one connection), and the place is the device's. VLC and
     the Chromecast both held the stream, and Continue here went back to
     where the film was handed over. Continue hands it to the device again. */
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  await waitLoad(13, 'the film handed over when the device was chosen again');
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 95, duration: 120 });
  const stopsBefore = (await sent('cast.stop')).length;
  const vlc = await evaluate(page, `(async () => { const { playExternal } = await import('./js/externalui.js'); const { state } = await import('./js/state.js');
    const clicks = [], click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { clicks.push(this.href); };
    try { playExternal(); await new Promise((r) => setTimeout(r, 2800)); } finally { HTMLAnchorElement.prototype.click = click; }
    const buttons = [...document.querySelectorAll('#overlay-actions button')];
    buttons[0].click();
    return { clicks, buttons: buttons.length, item: Boolean(state.playing) }; })()`, { gesture: true });
  await waitLoad(14, 'the film handed back to the device by Continue');
  const handedBack = (await sent('cast.load')).at(-1);
  assert(/5000\.mp4/.test(decodeURIComponent(vlc.clicks[0] || '')) && (await sent('cast.stop')).length === stopsBefore + 1 && handedBack.startAt === 95,
    `Open in VLC while the device played at 95 s: ${JSON.stringify({ clicks: vlc.clicks.length, stops: (await sent('cast.stop')).length - stopsBefore, startAt: handedBack.startAt })}`);
  /* The language changed while the device plays this page's film: the
     session's words and its two buttons follow. "Nothing playing" was
     written over them, drawn as the empty player's page, and the buttons
     kept the language before. */
  const tongue = await evaluate(page, `(async () => { const { applyLanguage } = await import('./js/languageui.js'); const { t } = await import('./js/i18n.js');
    await applyLanguage('de');
    const said = { title: document.getElementById('overlay-title').textContent, buttons: [...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent).join('|'),
      expected: t('cast.on', { device: 'Living Room TV' }), words: [t('cast.controls'), t('cast.stop')].join('|'), idle: document.getElementById('overlay').classList.contains('idle') };
    await applyLanguage('en');
    return said; })()`);
  assert(tongue.title === tongue.expected && tongue.buttons === tongue.words && tongue.words !== `${castControls}|${castStop}` && !tongue.idle && (await evaluate(page, OVERLAY)).buttons.join('|') === `${castControls}|${castStop}`,
    `the session's words in German while the device plays this page's film: ${JSON.stringify(tongue)}`);
  /* Left by the logo: what the device still says of the stream it was
     told to stop is not a session found. The start page flashed "Playing
     on …" with the session's buttons, and an upright phone was thrown to
     the player's pane; during a hand-over, for as long as the device
     fetched. A stop that is lost leaves the session to be shown. */
  const START = `(() => ({ buttons: [...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent), pane: document.getElementById('main').className }))()`;
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 96, duration: 120 });
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(300);
  const leftPlaying = { before: await evaluate(page, START) };
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 97, duration: 120 });
  await sleep(200);
  leftPlaying.after = await evaluate(page, START);
  assert(!leftPlaying.before.buttons.includes(castStop) && JSON.stringify(leftPlaying.after) === JSON.stringify(leftPlaying.before), `the device's word after the logo: ${JSON.stringify(leftPlaying)}`);
  await say({ type: 'cast.media', state: 'idle', reason: 'stopped', position: 97, duration: 120 });
  // During a hand-over: the app keeps the stop until the device has the
  // stream, and the device says "buffering" meanwhile.
  await evaluate(page, `(delete window.__answers['cast.load'], true)`);
  await playFilm(`(f) => String(f.id) === '${other}'`);
  await waitFor(page, `window.__sent.filter((m) => m.type === 'cast.load').length === 15`, 'a film handed over, the device not yet answering', 15000);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(300);
  const leftLoading = { before: await evaluate(page, START) };
  // The stream before gives way to the one being fetched, then that one loads.
  await say({ type: 'cast.media', state: 'idle', reason: 'interrupted', position: 0, duration: null });
  await say({ type: 'cast.media', state: 'buffering', reason: null, position: 0, duration: null });
  await sleep(200);
  leftLoading.fetching = await evaluate(page, START);
  await evaluate(page, `(() => { window.__answers['cast.load'] = {}; window.__say({ re: window.__sent.filter((m) => m.type === 'cast.load').at(-1).id, ok: true }); return true; })()`);
  await sleep(200);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 1, duration: 120 });
  await sleep(200);
  leftLoading.taken = await evaluate(page, START);
  assert(!leftLoading.before.buttons.includes(castStop) && JSON.stringify(leftLoading.fetching) === JSON.stringify(leftLoading.before) && JSON.stringify(leftLoading.taken) === JSON.stringify(leftLoading.before),
    `the device's words after the logo during a hand-over: ${JSON.stringify(leftLoading)}`);
  // The stop was lost and the device plays on: eight seconds later its
  // word shows the session, with its Stop casting.
  await sleep(8200);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 10, duration: 120 });
  await sleep(200);
  const lost = await evaluate(page, START);
  assert(lost.buttons.join('|') === `${castControls}|${castStop}`, `a device that plays on after the stop was lost: ${JSON.stringify(lost)}`);
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1, stale: true });
  await sleep(300);

  /* One channel the device fails on is that channel's failure, not its
     server's: the next of the same server still goes over, and one the
     device played a moment before did too. It was refused, with every
     other channel of the list, until the page was loaded again. */
  await openApp();
  await openLiveList(page, 4);
  const rowNames = await evaluate(page, `[...document.querySelectorAll('#list .row')].slice(0, 4).map((r) => r.querySelector('.row-name').title)`);
  const choose = (n) => evaluate(page, `document.querySelectorAll('#list .row')[${n}].click()`, { gesture: true });
  const device = (media) => say({ type: 'cast.media', reason: null, position: 0, duration: null, ...media });
  const HERE = `({ title: ${NOW_TITLE}, playing: ${PLAYING} })`;
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  await choose(0);
  await waitLoad(1, 'the first channel handed to the device');
  await device({ state: 'playing' });
  await choose(1);
  await waitLoad(2, 'the second channel handed to the device');
  await toasts();
  await device({ state: 'idle', reason: 'error' });
  await waitFor(page, PLAYING, 'the channel the device failed on, here');
  const one = { toast: (await toasts()).at(-1), here: await evaluate(page, HERE) };
  await choose(0);
  await waitLoad(3, 'the channel the device had played, handed to it again');
  await device({ state: 'playing' });
  const again0 = { here: await evaluate(page, HERE), toasts: await toasts(), url: (await sent('cast.load')).map((m) => m.url) };
  assert(one.toast === castFailed && one.here.title === rowNames[1] && !again0.here.playing && again0.here.title === rowNames[0] && again0.url[2] === again0.url[0] && !again0.toasts.includes(castCannot),
    `a channel of the server after the device failed on another: ${JSON.stringify({ one, again0: { ...again0, url: again0.url.length } })}`);
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1, stale: true });
  await sleep(300);

  /* The page loaded again during a session, on a server that sends no
     Access-Control header: the session is shown, and a channel stays here. */
  await openApp(true);
  // The start page is drawn several times while the player starts (the
  // picks, the collections): none of them may write over the session.
  await sleep(2500);
  const again = await evaluate(page, OVERLAY);
  assert(again.shown && again.title === castOn.replace('{device}', 'Living Room TV') && again.buttons.join('|') === `${castControls}|${castStop}`, `a page loaded during a session: ${JSON.stringify(again)}`);
  // In a window of one pane the session is what shows, with its two
  // buttons, the lit mark and the way to the list: an upright phone showed
  // the plain list, with no sign of the session and nothing to stop it by.
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const PANE = `(() => { const shown = (node) => Boolean(node) && node.getClientRects().length > 0, $ = (id) => document.getElementById(id);
    return { overlay: shown($('overlay-title')), stop: shown(document.querySelectorAll('#overlay-actions button')[1]), list: shown($('list')), nav: shown(document.querySelector('.compact-nav')),
      mark: shown($('btn-cast-top')) && $('btn-cast-top').classList.contains('on') }; })()`;
  // The pane follows the window a moment after it narrows (the layout's
  // own listener): on a busy runner half a second was once too short, and
  // the list was still what showed.
  await waitFor(page, `${PANE}.overlay`, 'the session in the one pane', 5000).catch(() => {});
  const pane = await evaluate(page, PANE);
  await evaluate(page, `document.getElementById('compact-browse').click()`);
  await sleep(300);
  const browse = await evaluate(page, PANE);
  await evaluate(page, `document.getElementById('compact-player').click()`);
  await sleep(300);
  const back = await evaluate(page, PANE);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  assert(pane.overlay && pane.stop && !pane.list && pane.nav && pane.mark && browse.list && !browse.overlay && browse.nav && browse.mark && back.overlay && back.stop,
    `a page loaded during a session, in one pane: ${JSON.stringify(pane)}, Browse ${JSON.stringify(browse)}, Player ${JSON.stringify(back)}`);
  // In another language the session's words follow, and stay the session's.
  const german = await evaluate(page, `(async () => { const { applyLanguage } = await import('./js/languageui.js'); const { t } = await import('./js/i18n.js');
    await applyLanguage('de');
    const said = { title: document.getElementById('overlay-title').textContent, expected: t('cast.on', { device: 'Living Room TV' }), english: ${JSON.stringify(castOn)} };
    await applyLanguage('en');
    return said; })()`);
  assert(german.title === german.expected && german.expected !== german.english.replace('{device}', 'Living Room TV') && (await evaluate(page, OVERLAY)).title === again.title,
    `the session's words in German: ${JSON.stringify(german)}`);
  /* The session ends, and a channel chosen then is the viewer's and plays
     here: nothing is handed to a device that has let go. */
  await openApp(true);
  await openLiveList(page, 2);
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1 });
  await sleep(300);
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await waitFor(page, PLAYING, 'the channel chosen after the session ended', 15000);
  assert(await loads() === 0 && !(await evaluate(page, OVERLAY)).shown, `a channel chosen after the session ended: ${await loads()} load(s), the overlay ${JSON.stringify(await evaluate(page, OVERLAY))}`);
  const turned = await iosappTurned(page, assert);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });

  /* An episode seen to its end on the device is followed by the next, as
     one that ends here is: the countdown, and the next one handed over.
     The picture's own "ended" never comes there, and the player was left
     empty. Cancel leaves the player, as nothing is in the picture. */
  await openApp();
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  const [nextNow, nextCancel] = await words('player.next.now', 'player.next.cancel');
  const episodes = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
    state.settings.autoNext = true;
    const series = (await state.lib.ensureFull('series')).find((s) => s.n === 'Dad Band');
    const all = (await state.lib.seriesEpisodes(series.id)).episodes, at = all.findIndex((e, i) => e.ext === 'mp4' && all[i + 1]?.ext === 'mp4');
    const item = { seriesCover: series.logo, seriesName: series.n, seriesId: series.id, ...all[at] };
    playItem(item);
    return { first: String(all[at].id), second: String(all[at + 1].id) }; })()`, { gesture: true });
  await waitLoad(1, 'the episode handed to the device');
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 100, duration: 120 });
  await say({ type: 'cast.media', state: 'idle', reason: 'finished', position: 120, duration: 120 });
  await waitFor(page, `[...document.querySelectorAll('#overlay-actions button')].some((b) => b.textContent === ${JSON.stringify(nextNow)})`, 'the next episode\'s countdown after one ended on the device', 5000);
  await evaluate(page, `[...document.querySelectorAll('#overlay-actions button')].find((b) => b.textContent === ${JSON.stringify(nextNow)}).click()`, { gesture: true });
  await waitLoad(2, 'the next episode handed to the device');
  const followed = (await sent('cast.load')).map((m) => m.url.match(/(\d+)\.mp4$/)?.[1]);
  assert(followed[0] === episodes.first && followed[1] === episodes.second && !await evaluate(page, PLAYING), `the episode after one that ended on the device: ${JSON.stringify({ followed, episodes })}`);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 100, duration: 120 });
  await say({ type: 'cast.media', state: 'idle', reason: 'finished', position: 120, duration: 120 });
  await waitFor(page, `[...document.querySelectorAll('#overlay-actions button')].some((b) => b.textContent === ${JSON.stringify(nextCancel)})`, 'the countdown after the second episode', 5000);
  await evaluate(page, `[...document.querySelectorAll('#overlay-actions button')].find((b) => b.textContent === ${JSON.stringify(nextCancel)}).click()`, { gesture: true });
  await sleep(300);
  const stayed3 = await evaluate(page, `import('./js/state.js').then(({ state }) => ({ playing: Boolean(state.playing), idle: document.getElementById('overlay').classList.contains('idle') }))`);
  assert(!stayed3.playing && stayed3.idle && await loads() === 2, `Cancel after an episode ended on the device: ${JSON.stringify(stayed3)}, ${await loads()} load(s)`);

  /* Open in VLC as the device plays a film's last seconds: the film begins
     again there, as one at its end does here. VLC was handed it at its end. */
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitLoad(3, 'a film handed to the device');
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 115, duration: 120 });
  const atEnd = await evaluate(page, `import('./js/castui.js').then((m) => m.castTaken())`);
  assert(atEnd === 0, `a film taken from the device 5 s before its end is at ${atEnd}`);
  await say({ type: 'cast.media', state: 'idle', reason: 'stopped', position: 115, duration: 120 });
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(9000);

  /* A film left during the hand-over, and the device then refuses it: what
     the device says later is a session to show again. The stop that waited
     for the load's answer went on waiting, and no session was ever found. */
  const START2 = `[...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent)`;
  await evaluate(page, `(delete window.__answers['cast.load'], true)`);
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitFor(page, `window.__sent.filter((m) => m.type === 'cast.load').length === 4`, 'a film handed over, the device not yet answering', 15000);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(300);
  await evaluate(page, `(() => { window.__answers['cast.load'] = {}; window.__say({ re: window.__sent.filter((m) => m.type === 'cast.load').at(-1).id, ok: false, error: 'refused' }); return true; })()`);
  await sleep(300);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 3, duration: 120 });
  await sleep(200);
  const refusedSoon = await evaluate(page, START2);
  // Nine seconds on, by the page's own clock.
  await evaluate(page, `(() => { const real = Date.now; window.__now = real; Date.now = () => real() + 9000; return true; })()`);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 12, duration: 120 });
  await sleep(200);
  const refusedLater = await evaluate(page, START2);
  await evaluate(page, `(() => { Date.now = window.__now; return true; })()`);
  assert(!refusedSoon.includes(castStop) && refusedLater.includes(castStop), `after a hand-over that was left and then refused: at once ${JSON.stringify(refusedSoon)}, nine seconds on ${JSON.stringify(refusedLater)}`);
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1, stale: true });
  await sleep(300);

  /* A stream handed over after a stop: the stop's eight seconds are over
     with it. A film that then ended, and a device playing someone else's
     picture after it, is a session to show at once; and a stop that waited
     for a hand-over's answer (Infinity) waited for good. */
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  const base = await loads();
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitLoad(base + 1, 'a film handed to the device');
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(200);
  await say({ type: 'cast.media', state: 'idle', reason: 'stopped', position: 0, duration: null });
  await evaluate(page, `(delete window.__answers['cast.load'], true)`);
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitFor(page, `window.__sent.filter((m) => m.type === 'cast.load').length === ${base + 2}`, 'the film handed over again, unanswered', 15000);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(200);
  await playFilm(`(f) => String(f.id) === '5000'`);
  await waitFor(page, `window.__sent.filter((m) => m.type === 'cast.load').length === ${base + 3}`, 'the film handed over a third time', 15000);
  await evaluate(page, `(() => { window.__answers['cast.load'] = {}; for (const m of window.__sent.filter((m) => m.type === 'cast.load').slice(-2)) window.__say({ re: m.id, ok: true }); return true; })()`);
  await sleep(300);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 100, duration: 120 });
  await say({ type: 'cast.media', state: 'idle', reason: 'finished', position: 120, duration: 120 });
  await sleep(300);
  await say({ type: 'cast.media', state: 'playing', reason: null, position: 1, duration: 300 });
  await sleep(300);
  const foundAfter = await evaluate(page, START2);
  assert(foundAfter.includes(castStop), `a device that plays another's picture after this page's film ended: ${JSON.stringify(foundAfter)}`);
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1, stale: true });
  await sleep(300);

  /* A server whose first channel the device fails on, having played none
     of it: the next channel of that server stays here and is not handed
     over to fail in its turn. */
  await openLiveList(page, 3);
  await say({ type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 });
  const before7 = await loads();
  await evaluate(page, `document.querySelectorAll('#list .row')[0].click()`, { gesture: true });
  await waitLoad(before7 + 1, 'a channel handed to the device');
  await say({ type: 'cast.media', state: 'idle', reason: 'error', position: 0, duration: null });
  await waitFor(page, PLAYING, 'the channel here after the device failed on it');
  await toasts();
  await evaluate(page, `document.querySelectorAll('#list .row')[1].click()`, { gesture: true });
  await sleep(1500);
  const refusedServer = { toast: (await toasts()).at(-1), loads: await loads() - before7, playing: await evaluate(page, PLAYING) };
  assert(refusedServer.toast === castCannot && refusedServer.loads === 1 && refusedServer.playing, `the next channel of a server the device failed on at once: ${JSON.stringify(refusedServer)}`);
  await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1 });

  /* The start page asked for by the logo in one pane is not kept when the
     window widens: narrow again, the list is what shows. Kept, it came
     over the list the viewer had used since. */
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: true });
  await sleep(400);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(400);
  const WATCH = `document.getElementById('main').classList.contains('compact-watch')`;
  const homeNarrow = await evaluate(page, WATCH);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: true });
  await sleep(400);
  const homeAgain = await evaluate(page, WATCH);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  assert(homeNarrow && !homeAgain, `the start page by the logo, the window widened and narrowed again: ${JSON.stringify({ homeNarrow, homeAgain })}`);

  /* Reminders after the strip has said one: its notification tapped takes
     the strip away, the channel starting. And a change of language hands
     the reminders to the app again, in the words of now. */
  const strip = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { toggleReminder, reminderKey } = await import('./js/remindersui.js');
    const store = await import('./js/config.js'); const { applyLanguage } = await import('./js/languageui.js');
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__answers['notify.set'] = { on: true, system: 'granted' };
    const [first, second] = state.rows.filter((r) => r.k === 0), soon = Date.now() + 30000, later = Date.now() + 30 * 60000;
    toggleReminder(first, { title: 'Said Film', start: soon, stop: soon + 30 * 60000 });
    await pause(1500);
    const toast = document.getElementById('toast'), shown = !toast.hidden && Boolean(toast.querySelector('.toast-action'));
    window.__say({ type: 'reminder.open', channel: JSON.parse(JSON.stringify(first)), account: store.currentAccount(), id: reminderKey(first, { start: soon }), at: Date.now() });
    await pause(300);
    const hidden = toast.hidden;
    toggleReminder(second, { title: 'Morning Show', start: later, stop: later + 30 * 60000 });
    await pause(300);
    const before = window.__sent.filter((m) => m.type === 'reminders.set');
    await applyLanguage('de');
    const after = window.__sent.filter((m) => m.type === 'reminders.set');
    await applyLanguage('en');
    toggleReminder(second, { title: 'Morning Show', start: later, stop: later + 30 * 60000 });
    return { shown, hidden, name: first.n, sets: after.length - before.length, english: before.at(-1).items.map((i) => i.text).find((text) => text.includes('Morning Show')) || '', german: after.at(-1).items.map((i) => i.text).find((text) => text.includes('Morning Show')) || '' }; })()`, { gesture: true });
  await waitFor(page, `${PLAYING} && ${NOW_TITLE} === ${JSON.stringify(strip.name)}`, 'the channel of the reminder the strip had said');
  assert(strip.shown && strip.hidden, `a reminder said in the strip, then its notification tapped: ${JSON.stringify(strip)}`);
  assert(strip.sets === 1 && strip.english.includes('Morning Show') && strip.german.includes('Morning Show') && strip.german !== strip.english, `the reminders after a change of language: ${JSON.stringify(strip)}`);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });

  /* A press on a dialog's button while a field has the keyboard up is the
     button's press, and the field keeps the focus (js/iosapp.js): WebKit
     moved the focus first, the dialog moved under the finger as the
     keyboard went, and no click came. A touch here, as a finger makes it. */
  await page.call('Emulation.setDeviceMetricsOverride', { width: 402, height: 778, deviceScaleFactor: 1, mobile: true });
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await sleep(400);
  const eye = await evaluate(page, `(async () => { document.getElementById('btn-settings').click(); await new Promise((r) => setTimeout(r, 400));
    const field = document.getElementById('f-username'), button = document.getElementById('f-password-show'); field.focus();
    window.__clicks = 0; button.addEventListener('click', () => { window.__clicks += 1; });
    // In the middle of the dialog: where the focused field left it, the
    // button lay under the dialog's foot and the touch met the foot.
    button.scrollIntoView({ block: 'center' });
    const r = button.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await page.call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: eye.x, y: eye.y }] });
  await page.call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(400);
  const pressed2 = await evaluate(page, `({ clicks: window.__clicks, focus: document.activeElement.id, on: document.getElementById('f-password-show').getAttribute('aria-pressed') })`);
  /* A file picker closed without a file says "cancel" in the dialog: that
     is not the dialog's own, and Settings stays as it was. */
  const picker = await evaluate(page, `(() => { document.getElementById('f-file').dispatchEvent(new Event('cancel', { bubbles: true }));
    const seen = { open: document.getElementById('setup').open, asked: !document.getElementById('setup-discard').hidden };
    document.getElementById('setup').close(); return seen; })()`);
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: false });
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  assert(pressed2.clicks === 1 && pressed2.focus === 'f-username' && pressed2.on === 'true', `a touch on the password's eye while a field has the focus: ${JSON.stringify(pressed2)}`);
  assert(picker.open && !picker.asked, `a file picker cancelled in Settings: ${JSON.stringify(picker)}`);

  /* An account removed in Settings takes its notifications with it: the
     app is told which (reminders.clear), unless another entry of the list
     is the same account, and the last account removed clears them all
     before the page starts again. They stayed with the system, and fired
     for an account the viewer had deleted. */
  const had = await evaluate(page, `chrome.storage.local.get('config').then(({ config }) => config)`);
  await evaluate(page, `chrome.storage.local.set(${JSON.stringify({ accounts: [{ ...had, id: 'first', name: 'First' }, { ...had, id: 'twin', name: 'Twin' }, { ...had, id: 'second', name: 'Second', port: '1' }], config: { ...had, id: 'first', name: 'First' } })})`);
  await openApp();
  await evaluate(page, `(sessionStorage.removeItem('kepuli-cleared'), true)`);
  const keyAt = (port) => evaluate(page, `import('./js/config.js').then((store) => store.accountKey(${JSON.stringify({ ...had, port })}))`);
  // An account whose address is changed in the form leaves the address it
  // had: its notifications there go too, or a reminder was said twice.
  // (The app grants every address without a question; Chrome's own
  // question has no one to answer it here, and Save waited on it.)
  await evaluate(page, `(async () => { chrome.permissions.request = async () => true; document.getElementById('btn-settings').click(); await new Promise((r) => setTimeout(r, 300));
    [...document.querySelectorAll('#account-list .account-row')].find((row) => row.querySelector('b').textContent === 'Second').querySelector('.account-main').click();
    await new Promise((r) => setTimeout(r, 300));
    const port = document.getElementById('f-port'); port.value = '2'; port.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('f-save').click(); return true; })()`, { gesture: true });
  await waitFor(page, `chrome.storage.local.get('accounts').then(({ accounts }) => accounts.some((a) => a.id === 'second' && a.port === '2'))`, 'the second account saved at its new address');
  await sleep(400);
  const movedFrom = await evaluate(page, `JSON.parse(sessionStorage.getItem('kepuli-cleared') || '[]').map((m) => m.account)`);
  assert(movedFrom.length === 1 && movedFrom[0] === await keyAt('1'), `reminders.clear when an account's address changed: ${JSON.stringify(movedFrom)}, expected ${await keyAt('1')}`);
  await evaluate(page, `(sessionStorage.removeItem('kepuli-cleared'), true)`);
  const secondKey = await keyAt('2');
  // Twice: the first press only asks.
  const removeNamed = async (name) => {
    await evaluate(page, `(() => { if (!document.getElementById('setup').open) document.getElementById('btn-settings').click(); return true; })()`, { gesture: true });
    const button = `[...document.querySelectorAll('#account-list .account-row')].find((row) => row.querySelector('b').textContent === ${JSON.stringify(name)})?.querySelector('.danger')`;
    await waitFor(page, button, `Remove beside ${name}`);
    await evaluate(page, `${button}.click()`, { gesture: true });
    await evaluate(page, `${button}.click()`, { gesture: true });
  };
  const cleared = () => evaluate(page, `JSON.parse(sessionStorage.getItem('kepuli-cleared') || '[]').map((m) => ('account' in m ? m.account : null))`);
  const listed = (count) => waitFor(page, `chrome.storage.local.get('accounts').then(({ accounts }) => (accounts || []).length === ${count})`, `${count} account(s) left in the list`);
  await removeNamed('Twin');
  await listed(2);
  await sleep(300);
  const twin = await cleared();
  await removeNamed('Second');
  await listed(1);
  await sleep(300);
  const second = await cleared();
  await removeNamed('First');
  await sleep(1500);
  await waitFor(page, `document.getElementById('setup')?.open && !document.getElementById('account-list').children.length`, 'the welcome after the last account was removed', 15000);
  const last = await cleared();
  await evaluate(page, `chrome.storage.local.set(${JSON.stringify({ config: had })})`);
  assert(twin.length === 0 && second.length === 1 && second[0] === secondKey && last.length === 2 && last[1] === null,
    `reminders.clear as accounts were removed: none for one of two entries of an account ${JSON.stringify(twin)}, then ${JSON.stringify(second)} for ${secondKey}, then ${JSON.stringify(last)} with the last`);
  return { ok: true, detail: 'html.ios; no screen button, grant note, sync, Back note or recording; no browser named in Settings or the help, which says what a finger does and keeps the keys folded where nothing hovers, and whose links lead to the app\'s guide, the privacy policy and the licences; awake on, off, on; ' + screen + '; VLC takes the address with MediaSource present; a reminder handed to the app a minute before its start, a tapped one played, a refused switch said; cast: the dialog asked for, a film handed over from its position with Remote control and Stop casting, a repeated session started nothing, a failing device and an MKV played here, catch-up took the connection back, a channel went over as HLS; the film the device failed on took its connection back, a film left during the hand-over was stopped once the device had it, one seen to its end on the device is marked seen; the end of the session played on here; what ended while the phone slept started nothing here, and was seen only when it had been running; a channel the device failed on left the others of its server castable, and what the device said of the stream before did not touch a channel just chosen; the Cast mark in sight with nothing playing, upright and over the guide lying down; the subtitles\' look opened by a finger with no picker sprung open, the text inside a small picture; a page loaded during a session kept the session\'s words and showed them in a window of one pane, and a channel chosen as the session ended played here; ' + turned
    + '; a press outside a row\'s menu closed it and started nothing; a tap a minute old played nothing, a due reminder tapped was not said again in the strip; a refusal is said under the switch in Settings, and the switch follows the leave given meanwhile; the theme goes to the app; a film handed over at 70 s played on from there when the session ended as the device loaded it; VLC took the stream from the device at the device\'s place; the session\'s words followed the language; the device\'s late words after the logo showed no session, a lost stop did; an episode that ended on the device was followed by the next; a server the device failed on at once kept its next channel here; a reminder said in the strip went when its notification was tapped, and a change of language handed the reminders over again; a touch on a dialog\'s button with a field in the focus pressed it once; a cancelled file picker left Settings alone; an account moved or removed took its notifications with it' };
}

/**
 * Full screen in the app is the app's own: the page never asks the
 * browser. The button over the picture, f, Escape and a swipe down ask the
 * app, and what the app says lays the picture's box over the window,
 * clear of the strips the app calls unsafe, except the home indicator's
 * when the picture needs the height. A finger lifted leaves the controls
 * their time, or the button could not be pressed.
 */
async function iosappScreen(page, assert, sent, say) {
  const size = async (width, height) => { await page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await sleep(500); };
  const LOOK = `(() => { const wrap = document.getElementById('videowrap'), r = wrap.getBoundingClientRect(), b = document.getElementById('btn-full'), s = getComputedStyle(b), v = document.getElementById('video');
    return { full: wrap.classList.contains('full'), box: [r.left, r.top, r.width, r.height].map(Math.round), window: [innerWidth, innerHeight], asked: window.__browserAsked,
      element: document.fullscreenElement ? document.fullscreenElement.id || 'an element' : null, label: b.title, second: document.getElementById('second-full').title,
      button: s.display !== 'none' && s.opacity === '1' && s.pointerEvents === 'auto', subs: document.body.dataset.subrender, playing: !v.paused && v.readyState >= 2,
      top: (() => { const at = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return at && wrap.contains(at); })() }; })()`;
  const asked = async () => (await sent('screen.full')).map((m) => m.on);
  const full = (on) => waitFor(page, `document.getElementById('videowrap').classList.contains('full') === ${on}`, `the picture ${on ? 'laid over the window' : 'back in its place'}`, 5000);
  const [enter, leave] = await evaluate(page, `import('./js/i18n.js').then((m) => [m.t('screen.enter'), m.t('screen.leave')])`);
  await evaluate(page, `(() => { window.__browserAsked = 0; Element.prototype.requestFullscreen = function () { window.__browserAsked++; return Promise.resolve(); }; return true; })()`);
  await size(402, 778);
  // A finger down and lifted: the controls, and the button with them, stay.
  await evaluate(page, `(() => { const v = document.getElementById('video'), at = { bubbles: true, pointerType: 'touch', pointerId: 5, clientX: 300, clientY: 300 };
    v.dispatchEvent(new PointerEvent('pointerdown', at)); v.dispatchEvent(new PointerEvent('pointerup', at)); v.dispatchEvent(new PointerEvent('pointerleave', { ...at, bubbles: false }));
    document.getElementById('videowrap').dispatchEvent(new PointerEvent('pointerleave', { ...at, bubbles: false })); return true; })()`);
  await sleep(600);
  const before = await evaluate(page, LOOK);
  assert(!before.full && before.button && before.label === enter, `before full screen, a finger lifted from the picture: ${JSON.stringify(before)}`);
  // The app has the whole screen, an iPhone's upright: 402 x 874.
  await evaluate(page, `document.getElementById('btn-full').click()`, { gesture: true });
  await full(true);
  await size(402, 874);
  const upright = await evaluate(page, LOOK);
  assert((await asked()).join() === 'true' && upright.asked === 0 && upright.element === null, `the button asked the app ${await asked()} and the browser ${upright.asked} time(s)`);
  assert(upright.box.join() === '0,62,402,778' && upright.top && upright.label === leave && upright.second === leave && upright.subs === 'overlay' && upright.playing,
    `full screen upright with 62 px unsafe above and 34 below: ${JSON.stringify(upright)}`);
  // Turned: the island's sides stay clear, and a 16:9 picture takes the
  // home indicator's strip, as the screen is no higher than the picture.
  await size(874, 402);
  await say({ type: 'screen', full: true, top: 0, right: 62, bottom: 20, left: 62 });
  await sleep(300);
  const lying = await evaluate(page, LOOK);
  assert(lying.full && lying.box.join() === '62,0,750,402' && lying.playing, `full screen lying down with 62 px unsafe at the sides and 20 below: ${JSON.stringify(lying)}`);
  // A window with height to spare keeps the strip clear.
  await size(874, 600);
  const spare = await evaluate(page, LOOK);
  assert(spare.box.join() === '62,0,750,580', `with height to spare the box is ${spare.box.join()}`);
  // A swipe down leaves: asked of the app, and done when the app says so.
  await evaluate(page, `(() => { const v = document.getElementById('video'), at = (y, x = 400) => ({ bubbles: true, pointerType: 'touch', pointerId: 7, clientX: x, clientY: y });
    v.dispatchEvent(new PointerEvent('pointerdown', at(100))); v.dispatchEvent(new PointerEvent('pointermove', at(140, 480))); v.dispatchEvent(new PointerEvent('pointerup', at(140, 480)));
    v.dispatchEvent(new PointerEvent('pointerdown', at(100))); v.dispatchEvent(new PointerEvent('pointermove', at(150))); v.dispatchEvent(new PointerEvent('pointermove', at(190, 410)));
    v.dispatchEvent(new PointerEvent('pointermove', at(260, 420))); return true; })()`);
  await full(false);
  assert((await asked()).join() === 'true,false', `a move aside and a swipe down asked the app ${await asked()}`);
  await size(402, 778);
  const left = await evaluate(page, LOOK);
  assert(!left.full && left.label === enter && left.box[1] > 62 && left.box[3] < 400 && left.playing, `after the swipe: ${JSON.stringify(left)}`);
  // f and Escape, on a keyboard joined to an iPad.
  await evaluate(page, `document.getElementById('list').focus()`);
  await pressKey(page, 'f', 'KeyF', 70);
  await full(true);
  await pressKey(page, 'Escape', 'Escape', 27);
  await full(false);
  // The picture taken out into picture in picture (WebKit's event and
  // property, which Chrome has not): full screen held its empty place.
  await pressKey(page, 'f', 'KeyF', 70);
  await full(true);
  await evaluate(page, `(() => { const v = document.getElementById('video'); Object.defineProperty(v, 'webkitPresentationMode', { value: 'picture-in-picture', configurable: true });
    v.dispatchEvent(new Event('webkitpresentationmodechanged')); delete v.webkitPresentationMode; return true; })()`);
  await full(false);
  // A page that is loaded again finds the app out of full screen and says nothing of its own.
  await say({ type: 'screen', full: false, top: 0, right: 0, bottom: 0, left: 0 });
  const end = await evaluate(page, LOOK);
  assert((await asked()).join() === 'true,false,true,false,true,false' && end.asked === 0 && !end.full && end.playing, `f, Escape and picture in picture asked the app ${await asked()}, the browser ${end.asked} time(s)`);
  await size(1280, 800);
  return 'full screen asked of the app by the button, f, Escape and a swipe down, never of the browser: the box 0,62 402 × 778 upright, 62,0 750 × 402 lying down (the home indicator\'s strip given to a 16:9 picture), 750 × 580 with height to spare';
}

/**
 * The device turned while a channel plays: the app follows the way it is
 * held, and a phone lying down gives the page some 750 × 380 px (870 × 400
 * on a large one, and 170 px of height with a keyboard up). The stream is
 * not started again and goes on, the same channel is the one marked, the
 * page is no wider than the window, the list shows rows and the picture is
 * whole with its bar under it, the menu and Settings fit, and with the
 * keyboard up Settings scrolls to a field and to its button.
 */
async function iosappTurned(page, assert) {
  const size = async (width, height) => { await page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await sleep(700); };
  const LOOK = `(() => { const box = (id) => document.getElementById(id).getBoundingClientRect(), v = document.getElementById('video');
    const list = box('list'), wrap = box('videowrap'), bar = document.querySelector('.nowbar').getBoundingClientRect(), row = document.querySelector('#list .row.playing');
    const at = row ? row.getBoundingClientRect() : null;
    return { fits: document.documentElement.scrollWidth <= innerWidth, t: v.currentTime, restarts: window.__restarts,
      rows: [...document.querySelectorAll('#list .row')].filter((r) => { const b = r.getBoundingClientRect(); return b.height && b.bottom > list.top + 8 && b.top < list.bottom - 8; }).length,
      marked: at ? at.height > 0 && at.bottom > list.top && at.top < list.bottom : null, name: row ? row.querySelector('.row-name').title : null,
      picture: [Math.round(wrap.width), Math.round(wrap.height)], whole: wrap.top >= 0 && wrap.right <= innerWidth + 1 && wrap.bottom <= bar.top + 1 && bar.bottom <= innerHeight + 1, }; })()`;
  await size(390, 844);
  await evaluate(page, `(() => { window.__restarts = 0; for (const type of ['emptied', 'loadstart']) document.getElementById('video').addEventListener(type, () => window.__restarts++); return true; })()`);
  const playing = await evaluate(page, NOW_TITLE);
  const upright = await evaluate(page, LOOK);
  assert(upright.fits, `upright the page is wider than the window`);
  // A finger held on a cover or a logo is the menu's, never the start of
  // a drag: an iPad lifted the picture and threw it to the window's corner.
  const drag = await evaluate(page, `(() => { const event = new DragEvent('dragstart', { bubbles: true, cancelable: true });
    (document.querySelector('#list img') || document.getElementById('list')).dispatchEvent(event); return event.defaultPrevented; })()`);
  assert(drag, 'a picture of the page can be lifted for a drag in the app');
  // The message strip with its button, on an upright phone: placed by its
  // middle it had half the window, six lines, and the button out of its side.
  const strip = await evaluate(page, `(async () => { const { toast } = await import('./js/toast.js');
    toast('Evening News starts at 20.00 on Maple Business', { action: { label: 'Go to channel', onClick() {} } });
    await new Promise((r) => setTimeout(r, 100));
    const box = document.getElementById('toast').getBoundingClientRect(), button = document.querySelector('.toast-action').getBoundingClientRect();
    document.getElementById('toast').hidden = true;
    return { left: Math.round(box.left), right: Math.round(box.right), height: Math.round(box.height), button: Math.round(button.right), window: innerWidth }; })()`);
  assert(strip.left >= 0 && strip.right <= strip.window && strip.button < strip.right && strip.height <= 70, `a reminder's message with its button at 390 px: ${JSON.stringify(strip)}`);
  // A field of a dialog that WebKit scrolls the page to: on an iPhone the
  // account's form went up with the page and only its buttons were in
  // sight. The page is made taller than the window here, as the app's is
  // with the keyboard up, and scrolled as WebKit scrolls it.
  const typed = await evaluate(page, `(async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (id) => document.getElementById(id);
    $('btn-settings').click(); await pause(400);
    const root = document.documentElement, was = [root.style.cssText, document.body.style.cssText];
    root.style.overflow = 'auto'; root.style.height = 'auto'; document.body.style.height = (innerHeight + 400) + 'px'; document.body.style.overflow = 'visible';
    const field = $('f-name'); field.focus({ preventScroll: true });
    scrollTo(0, 300); await pause(300);
    const box = field.getBoundingClientRect(), dialog = $('setup').getBoundingClientRect();
    const seen = { could: root.scrollHeight > innerHeight, scrollY, field: [Math.round(box.top), Math.round(box.bottom)], dialog: Math.round(dialog.top), window: innerHeight, focus: document.activeElement.id };
    root.style.cssText = was[0]; document.body.style.cssText = was[1]; scrollTo(0, 0);
    // With the keyboard up and 300 px or more in sight, Settings keeps its
    // frame in what is in sight: the section alone scrolls and the
    // buttons stand under it, so that no field can lie under them (one
    // was drawn over a pinned bar on an iPhone).
    // (The page's own measure of the keyboard runs once more after the
    // scroll back above, and would take the class away again.)
    await pause(400);
    root.classList.add('kb', 'kb-tall'); root.style.setProperty('--vvh', '480px');
    await pause(100);
    const sheet = $('setup'), bar = sheet.querySelector('.modal-actions'), panel = $('panel-connection');
    // (A field in a closed fold has a box but cannot take the focus.)
    const low = [...panel.querySelectorAll('input:not([type=hidden])')].filter((n) => n.getClientRects().length && !n.closest('details:not([open])')).pop();
    low.focus(); await pause(300);
    const at = (n) => { const r = n.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
    // The message strip stands in what is in sight: where the window
    // keeps its height (an upright iPad) its foot is under the keys.
    root.style.setProperty('--vvt', '0px'); root.style.setProperty('--vvh', '480px');
    const { toast, hideToast } = await import('./js/toast.js'); toast('A message with the keyboard up'); await pause(100);
    seen.strip = { bottom: Math.round($('toast').getBoundingClientRect().bottom), window: innerHeight }; hideToast();
    root.style.removeProperty('--vvt');
    seen.frame = { sheet: at(sheet), fixed: sheet.scrollHeight <= sheet.clientHeight + 1, bar: at(bar), pinned: getComputedStyle(bar).position, panel: at(panel), scrolls: panel.scrollHeight > panel.clientHeight + 1, field: at(low), id: low.id };
    root.classList.remove('kb', 'kb-tall'); root.style.removeProperty('--vvh'); $('setup').close();
    return seen; })()`, { gesture: true });
  assert(typed.strip.window > 600 && typed.strip.bottom <= 480 && typed.strip.bottom >= 400, `the message strip with a keyboard over the window's foot: ${JSON.stringify(typed.strip)}`);
  const frame = typed.frame;
  assert(frame.fixed && frame.pinned === 'static' && frame.sheet[1] <= 480 && frame.bar[1] <= frame.sheet[1] && frame.panel[1] <= frame.bar[0] && frame.scrolls,
    `Settings' frame with a keyboard up: ${JSON.stringify(frame)}`);
  assert(frame.field[0] >= frame.panel[0] && frame.field[1] <= frame.panel[1], `the field the focus reached in Settings with a keyboard up: ${JSON.stringify(frame)}`);
  const seen = [];
  for (const [width, height] of [[750, 380], [870, 400]]) {
    await size(width, height);
    await sleep(800);
    const lying = await evaluate(page, LOOK);
    assert(lying.fits && lying.restarts === 0 && lying.t > upright.t + 1, `${width} × ${height}: the page ${lying.fits ? 'fits' : 'is wider than the window'}, the stream started again ${lying.restarts} time(s), the picture went from ${upright.t.toFixed(1)} to ${lying.t.toFixed(1)} s`);
    assert(lying.marked && lying.name === playing && lying.rows >= 3, `${width} × ${height}: ${lying.rows} row(s) of the list in sight, the playing one ${lying.marked ? 'among them' : 'not'} (${lying.name}, playing ${playing})`);
    assert(lying.whole && lying.picture[1] >= 180 && Math.abs(lying.picture[0] / lying.picture[1] - 16 / 9) < 0.35, `${width} × ${height}: the picture's box is ${lying.picture.join(' × ')}, ${lying.whole ? 'whole with its bar under it' : 'cut, or its bar out of sight'}`);
    // The top bar's own menu, made from its buttons: the app's has no full screen.
    const top = await evaluate(page, `(async () => { const button = document.getElementById('btn-topmenu'), { t } = await import('./js/i18n.js');
      if (!button.getClientRects().length) return null;
      button.click();
      const items = [...document.querySelectorAll('#topmenu-pop .popitem')].map((item) => item.textContent.trim());
      button.click();
      return { items, screen: [t('screen.enter'), t('screen.leave')] }; })()`, { gesture: true });
    assert(top && top.items.length >= 2 && !top.items.some((item) => top.screen.includes(item)), `${width} × ${height}: the top bar's menu in the app holds ${top ? top.items.join(', ') : 'nothing: no menu button'}`);
    await evaluate(page, `document.getElementById('btn-more').click()`, { gesture: true });
    await sleep(200);
    const menu = await evaluate(page, `(() => { const r = document.getElementById('more-pop').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: innerHeight, pip: !document.getElementById('btn-pip').hidden }; })()`);
    await evaluate(page, `document.getElementById('btn-more').click()`, { gesture: true });
    assert(menu.bottom > menu.top && menu.top >= 0 && menu.bottom <= menu.height, `${width} × ${height}: the menu reaches from ${menu.top} to ${menu.bottom} in a window of ${menu.height}`);
    // Picture in picture is offered where the picture can be put in one,
    // and not where it cannot (an iPhone's simulator says so): the item
    // stood there and answered with an error.
    const without = await evaluate(page, `(() => { Object.defineProperty(document, 'pictureInPictureEnabled', { value: false, configurable: true });
      const more = document.getElementById('btn-more'); more.click(); const offered = !document.getElementById('btn-pip').hidden; more.click();
      delete document.pictureInPictureEnabled; return offered; })()`, { gesture: true });
    assert(menu.pip && !without, `${width} × ${height}: Picture in picture ${menu.pip ? 'offered' : 'not offered'} where it is there, ${without ? 'offered' : 'not offered'} where it is not`);
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await sleep(200);
    const dialog = await evaluate(page, `(() => { const r = document.getElementById('setup').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })()`);
    assert(dialog, `${width} × ${height}: Settings does not fit the window`);
    if (width === 750) {
      // The device turned with the keyboard up: the field that has the
      // focus is brought back into what is left of the window (js/iosapp.js).
      await evaluate(page, `(() => { document.querySelector('#setup .setup').scrollTop = 0; document.getElementById('f-password').focus(); return true; })()`);
      await size(750, 170);
      await sleep(500);
      const kept = await evaluate(page, `(() => { const r = document.getElementById('f-password').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), window: innerHeight }; })()`);
      assert(kept.top >= 0 && kept.bottom <= kept.window, `750 × 170, the window shrunk under a focused field: the field reaches from ${kept.top} to ${kept.bottom} in a window of ${kept.window}`);
      // The keyboard up: a field focused is in sight, and so is Save once scrolled to.
      const typing = await evaluate(page, `(async () => { const inside = (node) => { const r = node.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
        const form = document.querySelector('#setup .setup'), field = document.getElementById('f-username'), save = document.getElementById('f-save');
        form.scrollTop = 0; field.focus();
        await new Promise((r) => setTimeout(r, 200));
        const fieldSeen = inside(field);
        save.scrollIntoView({ block: 'nearest' });
        await new Promise((r) => setTimeout(r, 100));
        // The dialog scrolls as one where the page knows of the keyboard (html.kb), the form in it otherwise.
        return { scrolls: [form, document.getElementById('setup')].some((box) => box.scrollHeight > box.clientHeight + 40), fieldSeen, saveSeen: inside(save), fits: document.documentElement.scrollWidth <= innerWidth }; })()`);
      assert(typing.scrolls && typing.fieldSeen && typing.saveSeen && typing.fits, `750 × 170, a keyboard up: Settings ${JSON.stringify(typing)}`);
      await size(width, height);
      // The subtitles' section on a phone lying down: its preview has a
      // height of its own and the dialog scrolls to it. Drawn into the room
      // between the controls and Save it was 64 × 36 px, its text 2 px high.
      const touch = async (w, h, on = true) => { await page.call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: on });
        await page.call('Emulation.setTouchEmulationEnabled', { enabled: on }); await sleep(700); };
      await touch(width, height);
      await evaluate(page, `document.getElementById('tab-subs').click()`);
      await sleep(500);
      const PREVIEW = `(() => { const box = (node) => node.getBoundingClientRect(), f = box(document.querySelector('#panel-subs .sublook-preview'));
        return { preview: [Math.round(f.width), Math.round(f.height)], panel: Math.round(box(document.getElementById('panel-subs')).height), window: innerHeight }; })()`;
      const low = await evaluate(page, PREVIEW);
      assert(low.preview[1] >= 120 && low.preview[0] >= 200, `750 × 380, the subtitles' preview in Settings: ${JSON.stringify(low)}`);
      // Turned upright with Settings open: the sections are measured again.
      // They kept the height measured lying down, 324 px in a window of 844.
      await touch(390, 844);
      const tall = await evaluate(page, PREVIEW);
      await touch(width, height);
      const lowAgain = await evaluate(page, PREVIEW);
      await touch(width, height, false);
      assert(tall.panel >= 400 && tall.preview[0] >= 280 && lowAgain.preview[1] >= 120 && lowAgain.preview[1] <= 160, `Settings turned upright while open: ${JSON.stringify(tall)}; lying down again ${JSON.stringify(lowAgain)}`);
    }
    await evaluate(page, `document.getElementById('f-done').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
    seen.push(`${width} × ${height}: ${lying.rows} rows, picture ${lying.picture.join(' × ')}`);
  }
  await size(390, 844);
  await sleep(800);
  const again = await evaluate(page, LOOK);
  assert(again.fits && again.restarts === 0 && again.t > upright.t + 3 && await evaluate(page, NOW_TITLE) === playing,
    `upright again: the stream started again ${again.restarts} time(s), the picture at ${again.t.toFixed(1)} s, playing ${await evaluate(page, NOW_TITLE)}`);
  return `turned while ${playing} played, it went on without a new start; ${seen.join('; ')}; Settings scrolls to a field and to Save with a keyboard up, shows the subtitles' preview lying down and is measured again when turned`;
}

/**
 * The cast session in the Android app (player.html?app=1; js/castui.js),
 * and the page's other words with that app (js/androidapp.js).
 * The app's side of the line is played here: what the page sent is kept,
 * cast.load is answered at once, and __say speaks as the app does unasked.
 */
export async function appcast(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const sent = (type) => evaluate(page, `window.__sent.filter((m) => m.type === ${JSON.stringify(type)})`);
  const say = (message) => evaluate(page, `(window.__say(${JSON.stringify(message)}), true)`);
  const toasts = () => evaluate(page, `new Promise((r) => setTimeout(() => r(window.__toasts.splice(0)), 50))`);
  const waitLoad = async (n, what) => { await waitFor(page, `window.__sent.filter((m) => m.type === 'cast.load').length === ${n}`, what, 15000); await sleep(150); };
  const OVERLAY = `(() => { const o = document.getElementById('overlay'); return { shown: !o.hidden, title: document.getElementById('overlay-title').textContent,
    buttons: [...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent) }; })()`;
  const TV = { type: 'cast.state', state: 'connected', device: 'Living Room TV', devices: 1 };
  try {
    await page.call('Page.navigate', { url: `${plain}?app=1#/live` });
    await sleep(1000);
    await waitFor(page, `location.search === '?app=1' && ${CONNECTED}`, 'the connection in the app\'s page');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `(async () => {
      const listeners = [];
      window.__sent = [];
      window.__say = (message) => listeners.forEach((l) => l(message));
      (await import('./js/host.js')).attach({
        postMessage(m) { window.__sent.push(m); if (m.id && m.type === 'cast.load') setTimeout(() => window.__say({ re: m.id, ok: true }), 20); },
        onMessage: { addListener: (l) => listeners.push(l) }, onDisconnect: { addListener() {} } });
      window.__toasts = [];
      new MutationObserver(() => window.__toasts.push(document.getElementById('toast-text').textContent)).observe(document.getElementById('toast-text'), { childList: true });
      window.__say({ type: 'cast.state', state: 'disconnected', device: null, devices: -1 });
      return true; })()`);
    const [castOn, castControls, castStop, castCannot, castFailed, castPlaying] = await evaluate(page,
      `import('./js/i18n.js').then((m) => ['cast.on', 'cast.controls', 'cast.stop', 'cast.cannot', 'cast.failed', 'cast.playing'].map((key) => m.t(key)))`);
    const MARK = `(() => { const b = document.getElementById('btn-cast-top'); return { shown: b.getClientRects().length > 0, on: b.classList.contains('on') }; })()`;
    const before = await evaluate(page, MARK);

    // The mark is on the bar before any device is known, to ask for one;
    // the dialog is the app's.
    await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1 });
    await evaluate(page, `document.getElementById('btn-cast-top').click()`, { gesture: true });
    const mark = await evaluate(page, MARK);
    assert(before.shown && mark.shown && !mark.on && (await sent('cast.prompt')).length === 1,
      `the Cast mark: before any device ${JSON.stringify(before)}, with one near ${JSON.stringify(mark)}, ${(await sent('cast.prompt')).length} prompt(s)`);

    // A film playing here goes over when the device connects, from its position.
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
      const film = (await state.lib.ensureFull('movie')).find((f) => String(f.id) === '5000'); playItem(film, { startAt: 42 }); return true; })()`, { gesture: true });
    await waitFor(page, PLAYING, 'the film here');
    // What is on is told to the app for its notification and the lock
    // screen (js/androidapp.js): the name, that it plays, the picture's
    // shape for the small window, and its cover as a small PNG.
    await waitFor(page, `window.__sent.some((m) => m.type === 'app.now' && m.playing) && window.__sent.some((m) => m.type === 'app.shape')
      && (!navigator.mediaSession.metadata?.artwork?.length || window.__sent.some((m) => m.type === 'app.art' && m.png))`, 'the film told to the app', 15000);
    const told = { now: (await sent('app.now')).at(-1), shape: (await sent('app.shape')).at(-1), art: (await sent('app.art')).at(-1),
      title: await evaluate(page, `navigator.mediaSession.metadata.title`), cover: await evaluate(page, `navigator.mediaSession.metadata.artwork.length`) };
    assert(told.now.on === true && told.now.playing === true && told.now.live === false && told.now.title === told.title && told.shape.width > 0 && told.shape.height > 0
      && (!told.cover || /^iVBOR/.test(told.art.png)), `the film told to the app: ${JSON.stringify({ ...told, art: told.art && told.art.png.slice(0, 12) })}`);
    await say(TV);
    await waitLoad(1, 'the film handed to the device');
    const [load] = await sent('cast.load');
    const over = await evaluate(page, `(async () => ({ overlay: ${OVERLAY}, engine: (await import('./js/playing.js')).playback.engineKey,
      title: document.getElementById('now-title').textContent, on: document.getElementById('btn-cast-top').classList.contains('on') }))()`);
    assert(/\/movie\/demo\/demo\/5000\.mp4$/.test(load.url) && load.contentType === 'video/mp4' && load.live === false && load.startAt >= 42 && load.startAt < 60
      && load.title === over.title && typeof load.id === 'number', `the film handed over: ${JSON.stringify({ ...load, url: load.url.replace(/^.*\/movie/, '…/movie') })}`);
    assert(over.engine === null && over.on && over.overlay.shown && over.overlay.title === castOn.replace('{device}', 'Living Room TV')
      && over.overlay.buttons.join('|') === `${castControls}|${castStop}`, `the page while the device plays: ${JSON.stringify(over)}`);
    await say({ type: 'cast.media', state: 'playing', reason: null, position: 50, duration: 120 });
    assert((await evaluate(page, `document.getElementById('now-sub').textContent`)).includes(castPlaying), 'the line under the title does not say the device plays');
    // While a television plays it the app is told that nothing is on here,
    // or its notification would stand for a picture that is elsewhere.
    assert((await sent('app.now')).at(-1).on === false, `what the app was told while the device played: ${JSON.stringify((await sent('app.now')).at(-1))}`);
    await evaluate(page, `document.querySelector('#overlay-actions button').click()`, { gesture: true });
    assert((await sent('cast.controls')).length === 1, 'Remote control did not ask for the app\'s controls');

    // Stop casting ends the session, and the film plays on here from where the device was.
    await say({ type: 'cast.media', state: 'playing', reason: null, position: 80, duration: 120 });
    await evaluate(page, `document.querySelectorAll('#overlay-actions button')[1].click()`, { gesture: true });
    assert((await sent('cast.end')).length === 1, 'Stop casting did not end the session');
    await say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1, position: 80 });
    await waitFor(page, PLAYING, 'the film here after the session ended');
    const back = await evaluate(page, `({ at: document.getElementById('video').currentTime, on: document.getElementById('btn-cast-top').classList.contains('on') })`);
    assert(back.at >= 80 && !back.on, `after Stop casting: ${JSON.stringify(back)}`);

    // What the app says: a press on its notification, a headset or the
    // lock screen, and that it has become the small window, where the page
    // is the picture alone.
    const paused = () => evaluate(page, `document.getElementById('video').paused`);
    await say({ type: 'app.press', what: 'pause' });
    await sleep(300);
    const afterPause = await paused();
    await say({ type: 'app.press', what: 'pause' });
    await sleep(200);
    const stillPaused = await paused();
    await say({ type: 'app.press', what: 'play' });
    await waitFor(page, PLAYING, 'the film after Play on the notification');
    await say({ type: 'app.pip', on: true });
    const small = await evaluate(page, `document.documentElement.classList.contains('pip')`);
    await say({ type: 'app.pip', on: false });
    const whole = await evaluate(page, `document.documentElement.classList.contains('pip')`);
    assert(afterPause && stillPaused && small && !whole, `the app's words: ${JSON.stringify({ afterPause, stillPaused, small, whole })}`);

    // A session again, and the device fails: said, and the film plays on here.
    await say(TV);
    await waitLoad(2, 'the film handed over again');
    await say({ type: 'cast.media', state: 'playing', reason: null, position: 90, duration: 120 });
    await toasts();
    await say({ type: 'cast.media', state: 'idle', reason: 'error', position: 90, duration: 120 });
    await waitFor(page, PLAYING, 'the film here after the device failed');
    const failed = { toast: (await toasts()).at(-1), at: await evaluate(page, `document.getElementById('video').currentTime`), stops: (await sent('cast.stop')).length };
    assert(failed.toast === castFailed && failed.at >= 90 && failed.stops === 1, `after the device failed: ${JSON.stringify(failed)}`);

    // An MKV episode cannot be cast: said, and it plays here, the session kept.
    await playEpisode(page);
    const mkv = await toasts();
    const kept = await evaluate(page, MARK);
    assert(mkv.includes(castCannot) && (await sent('cast.load')).length === 2 && kept.on, `an MKV episode during a session: "${mkv.join('", "')}", ${(await sent('cast.load')).length} load(s), the mark ${JSON.stringify(kept)}`);
    // A reminder's notification that started the app: its channel is left
    // where a clicked notification's is, for js/remindersui.js to play.
    // The player takes it from there at once, so the leaving is what is seen.
    await evaluate(page, `(chrome.storage.onChanged.addListener((changes) => { if (changes.watchAsked?.newValue) window.__watch = changes.watchAsked.newValue; }), true)`);
    await say({ type: 'app.watch', channel: { k: 0, id: '1', n: 'A channel' }, account: 'an account' });
    await waitFor(page, `window.__watch?.channel?.id === '1' && window.__watch.account === 'an account' && window.__watch.at > 0`, 'the reminder\'s channel left for the player', 5000);
    return { ok: true, detail: 'the film on here was told to the app with its shape and its cover, and nothing while a television played it; Pause and Play from the app and the small window were heard, and a reminder\'s channel left for the player; a device near showed the Cast mark, whose press asked for the app\'s dialog; a film went to the device from its place when one connected and came back at the device\'s place on Stop casting; a failure on the device was said and the film played on here; an MKV episode was said to be uncastable and played here' };
  } catch (err) {
    return { ok: false, detail: err.message };
  } finally {
    await evaluate(page, `chrome.storage.local.remove('watchAsked')`).catch(() => {});
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

/**
 * Back in the Android app on a phone or a tablet (js/androidapp.js): the page
 * opened as player.html?app=1, as that app opens it, and Back sent as
 * Escape. With a drop-down open Back closes it and nothing else; from the
 * player's pane of the narrow layout it shows the list again; with nothing
 * open it asks for the window to be closed, which the app answers by
 * stepping back. On the phone emulator one Back did both: the drop-down
 * heard the key first and closed, and the same key then found nothing open.
 */
export async function appback(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  const back = async () => { await pressKey(page, 'Escape', 'Escape', 27); await sleep(300); };
  const open = () => evaluate(page, `Boolean(document.querySelector('.picker-pop:popover-open'))`);
  const closed = () => evaluate(page, `window.__closed`);
  try {
    await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    await page.call('Page.navigate', { url: `${plain}?app=1#/live` });
    await sleep(1000);
    await waitFor(page, `location.search === '?app=1' && ${CONNECTED}`, 'the connection');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `document.getElementById('tab-live').click()`);
    await waitFor(page, `document.querySelectorAll('#group-select option').length >= 7`, 'the countries');
    await evaluate(page, `(window.__closed = 0, window.close = () => { window.__closed++; })`);
    const at = await evaluate(page, `(() => { const r = document.getElementById('group-select').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    for (const type of ['mousePressed', 'mouseReleased']) await page.call('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
    await waitFor(page, `Boolean(document.querySelector('.picker-pop:popover-open'))`, 'the drop-down');

    await back();
    const shut = !(await open());
    const early = await closed();

    // A channel played fills the narrow page with the player's pane: Back
    // shows the list again and the picture plays on.
    await evaluate(page, `document.querySelector('#list .row').click()`);
    await waitFor(page, `document.getElementById('main').classList.contains('compact-watch')`, "the player's pane");
    await back();
    const browsing = !(await evaluate(page, `document.getElementById('main').classList.contains('compact-watch')`));
    const kept = await evaluate(page, `document.getElementById('main').classList.contains('has-playback')`);
    const paneEarly = await closed();

    await back();
    const asked = await closed();

    const problems = [];
    if (!shut) problems.push('Back left the drop-down open');
    if (early) problems.push(`Back with the drop-down open also asked to close the window ${early} time(s)`);
    if (!browsing || !kept) problems.push(`Back from the player's pane left ${browsing ? 'the list in sight' : 'the pane up'}, the channel ${kept ? 'still on' : 'stopped'}`);
    if (paneEarly) problems.push(`Back from the player's pane also asked to close the window ${paneEarly} time(s)`);
    if (asked !== 1) problems.push(`Back with nothing open asked to close ${asked} time(s), not once`);
    if (problems.length) return { ok: false, detail: problems.join('; ') };
    return { ok: true, detail: "Back closed the drop-down and nothing else, then left the player's pane for the list with the channel still on; the next one, with nothing open, asked for the window to be closed" };
  } finally {
    await page.call('Emulation.clearDeviceMetricsOverride').catch(() => {});
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

/**
 * A turn of the device in an app (js/playercontrols.js): with a channel
 * on, the phone laid on its side asks for the picture's full screen, and
 * stood up again leaves it; with nothing on, with a dialog open over the
 * page or with the list in the picture's place, a turn asks for nothing. The page is opened as the Android
 * app opens it and the screen's orientation is the emulated one. Chrome
 * allows full screen only on a press, which a turn is not (the app's
 * engine is set to allow it), so the request is counted here, and the
 * full screen that the upright turn leaves is entered as by a press.
 */
export async function appturn(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  const turn = async (lying) => {
    await page.call('Emulation.setDeviceMetricsOverride', {
      width: lying ? 844 : 390, height: lying ? 390 : 844, deviceScaleFactor: 1, mobile: true,
      screenOrientation: lying ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 },
    });
    await sleep(400);
  };
  const asked = () => evaluate(page, `window.__full`);
  try {
    await turn(false);
    await page.call('Page.navigate', { url: `${plain}?app=1#/live` });
    await sleep(1000);
    await waitFor(page, `location.search === '?app=1' && ${CONNECTED}`, 'the connection');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `(window.__full = 0, window.__real = document.getElementById('videowrap').requestFullscreen, document.getElementById('videowrap').requestFullscreen = () => { window.__full++; return Promise.resolve(); })`);
    const upright = await evaluate(page, `screen.orientation.type`);

    await turn(true);
    const idle = await asked();
    await turn(false);

    await evaluate(page, `document.getElementById('tab-live').click()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the channels');
    await evaluate(page, `document.querySelector('#list .row').click()`);
    await waitFor(page, `document.getElementById('main').classList.contains('has-playback')`, 'the channel');

    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `Boolean(document.querySelector('dialog[open]'))`, 'the settings');
    await turn(true);
    const under = await asked();
    await turn(false);
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);

    // The list in the player's place, as Back leaves it on a phone. The
    // pane is waited for: on CI's runner the turn came before a Back with
    // a fixed wait had been answered.
    await evaluate(page, `document.getElementById('compact-browse').click()`);
    await waitFor(page, `!document.getElementById('main').classList.contains('compact-watch')`, 'the list in front');
    await turn(true);
    const behind = await asked();
    await turn(false);
    await evaluate(page, `document.getElementById('compact-player').click()`);

    await turn(true);
    const lying = await asked();

    // Really full screen now, as the app's engine would have made it, and
    // upright again.
    await evaluate(page, `document.getElementById('videowrap').requestFullscreen = window.__real`);
    await page.call('Runtime.evaluate', { expression: `document.getElementById('videowrap').requestFullscreen()`, userGesture: true, awaitPromise: true });
    await waitFor(page, `document.fullscreenElement?.id === 'videowrap'`, 'the picture full screen', 5000);
    await turn(false);
    const left = await waitFor(page, `!document.fullscreenElement`, 'the full screen left', 3000).then(() => true, () => false);

    const problems = [];
    if (!String(upright).startsWith('portrait')) problems.push(`the emulated screen stood as ${upright}`);
    if (idle) problems.push(`a turn with nothing on asked for full screen ${idle} time(s)`);
    if (under !== idle) problems.push('a turn with the settings open asked for full screen');
    if (behind !== under) problems.push('a turn with the list in the playing channel\'s place asked for full screen');
    if (lying !== behind + 1) problems.push(`the turn with a channel on asked for full screen ${lying - behind} time(s), not once`);
    if (!left) problems.push('the picture stayed full screen when the phone was stood up');
    if (problems.length) return { ok: false, detail: problems.join('; ') };
    return { ok: true, detail: 'laid on its side with a channel on, the phone asked for full screen once, and stood up it left it; with nothing on, the settings open or the list where the picture was a turn asked for nothing' };
  } finally {
    await evaluate(page, `document.fullscreenElement && document.exitFullscreen()`).catch(() => {});
    await page.call('Emulation.clearDeviceMetricsOverride').catch(() => {});
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

/**
 * Left and right in a film on a television aim before they jump: a jump
 * for every press made the picture stop to buffer each time, and a key
 * held down got nowhere. The place aimed at shows on a bar, the picture
 * stays where it is while the keys go, and it goes there once, when they
 * rest; Back lets the aim go.
 */
export async function remotescrub(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  const arrow = (key) => pressKey(page, key, key, { ArrowLeft: 37, ArrowRight: 39 }[key]);
  const video = (what) => evaluate(page, `document.getElementById('video').${what}`);
  try {
    await page.call('Page.navigate', { url: `${plain}?tv=1#/movie` });
    await sleep(1000);
    await waitFor(page, `location.search === '?tv=1' && ${CONNECTED}`, 'the connection');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the movie rows');
    await evaluate(page, `document.querySelector('#list .row').click()`);
    await waitFor(page, `!document.getElementById('video').paused && document.getElementById('video').readyState > 2 && document.getElementById('video').duration > 30`, 'the film playing', 30000);
    // The film's details under the picture, a short strip here so that it
    // scrolls. Up from its foot lands on the words about the film with the
    // strip back at its top: nothing used to lead back up there. OK on
    // those words presses nothing: it opened the row under the list's
    // cursor. Down from them stays in the strip until its end, scrolling
    // it where there is nothing to stop on, and a bar at the strip's edge
    // says how far that is, as one does on every pane that scrolls.
    await waitFor(page, `document.querySelector('#infostrip .vodinfo-body .info-stop')`, 'the details with their stop', 15000);
    await evaluate(page, `(() => { const s = document.getElementById('infostrip'); s.style.flex = 'none'; s.style.height = '150px'; s.scrollTop = 9999;
      ([...s.querySelectorAll('.related-tile')].at(-1) || s.querySelector('.info-stop')).focus(); })()`);
    for (let i = 0; i < 6 && !(await evaluate(page, `document.activeElement.classList.contains('info-stop')`)); i++) { await pressKey(page, 'ArrowUp', 'ArrowUp', 38); await sleep(450); }
    const upThere = await evaluate(page, `({ stop: document.activeElement.classList.contains('info-stop'), top: document.getElementById('infostrip').scrollTop })`);
    if (!upThere.stop || upThere.top !== 0) throw new Error(`Up from the foot of the film's details left ${JSON.stringify(upThere)}`);
    const titleBefore = await evaluate(page, `document.getElementById('now-title').textContent`);
    await evaluate(page, `import('./js/state.js').then(({ state }) => { state.cursor = 1; })`);
    await pressKey(page, 'Enter', 'Enter', 13);
    await sleep(1200);
    const titleAfter = await evaluate(page, `document.getElementById('now-title').textContent`);
    if (titleAfter !== titleBefore) throw new Error(`OK on the words about "${titleBefore}" opened "${titleAfter}"`);
    // Down from those words lands on a cover that is in sight, however far
    // along its strip stands: the first cover, scrolled away, took the
    // focus unseen.
    const strips = await evaluate(page, `(() => { const row = [...document.querySelectorAll('#infostrip .related-row')].find((r) => r.scrollWidth > r.clientWidth + 4); if (!row) return false; row.scrollLeft = row.scrollWidth; return true; })()`);
    if (strips) {
      await sleep(300);
      // The short strip scrolls a step or two before its covers are near.
      for (let i = 0; i < 6 && !(await evaluate(page, `Boolean(document.activeElement.closest('.related-row'))`)); i++) { await pressKey(page, 'ArrowDown', 'ArrowDown', 40); await sleep(500); }
      const landed = await evaluate(page, `(() => { const a = document.activeElement; const row = a.closest('.related-row'); if (!row) return { on: a.className };
        const r = a.getBoundingClientRect(), f = row.getBoundingClientRect(); return { on: 'tile', seen: r.left >= f.left - 1 && r.right <= f.right + 1, along: Math.round(row.scrollLeft) }; })()`);
      if (landed.on !== 'tile' || !landed.seen || !(landed.along > 0)) throw new Error(`Down from the words about the film, its titles alike scrolled along: ${JSON.stringify(landed)}`);
      // The strip drawn again keeps its place and the cover its focus.
      await evaluate(page, `import('./js/infostrip.js').then((m) => m.renderInfoStrip())`);
      await sleep(300);
      const redrawn = await evaluate(page, `(() => { const a = document.activeElement; const row = a.closest?.('.related-row'); return { tile: Boolean(row), along: row ? Math.round(row.scrollLeft) : 0 }; })()`);
      if (!redrawn.tile || !(redrawn.along > 0)) throw new Error(`the titles alike drawn again lost their place or the focus: ${JSON.stringify(redrawn)}`);
      await evaluate(page, `document.querySelector('#infostrip .info-stop').focus()`);
    }
    const walked = [];
    for (let i = 0; i < 14; i++) {
      await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
      await sleep(450);
      const at = await evaluate(page, `(() => { const s = document.getElementById('infostrip'); return { inStrip: Boolean(document.activeElement.closest('#infostrip')), top: Math.round(s.scrollTop), end: s.scrollHeight - s.clientHeight - s.scrollTop <= 1 }; })()`);
      walked.push(at);
      if (at.end || !at.inStrip) break;
    }
    const foot = walked.at(-1);
    if (!foot.inStrip || !foot.end) throw new Error(`Down through the film's details left the strip before its end: ${JSON.stringify(walked)}`);
    await sleep(500);
    const bars = await evaluate(page, `(() => { const near = (pane) => { const s = pane.getBoundingClientRect(); const bar = [...document.querySelectorAll('.pane-bar')].find((b) => { const r = b.getBoundingClientRect(); return Math.abs(r.right - s.right) <= 8 && r.top >= s.top && r.bottom <= s.bottom + 1; });
        return bar ? parseFloat(bar.firstElementChild.style.top) : null; };
      const list = document.getElementById('list');
      return { strip: near(document.getElementById('infostrip')), list: near(list), listScrolls: list.scrollHeight > list.clientHeight + 1 }; })()`);
    if (!(bars.strip > 0) || (bars.listScrolls && bars.list === null)) throw new Error(`the bars of the panes that scroll: ${JSON.stringify(bars)}`);
    // A strip that goes on sideways has its bar along its foot, and no
    // arrows at its ends: those are a pointer's.
    await evaluate(page, `document.querySelector('#infostrip .related-row')?.scrollIntoView({ block: 'end' })`);
    await sleep(300);
    const sideways = await evaluate(page, `(() => { const row = [...document.querySelectorAll('#infostrip .related-row')].find((r) => r.scrollWidth > r.clientWidth + 4);
      const arrows = [...document.querySelectorAll('.side-scroll-arrow')].filter((a) => a.getClientRects().length).length;
      if (!row) return { arrows, row: false };
      const s = row.getBoundingClientRect(); const bar = [...document.querySelectorAll('.pane-bar.across')].find((b) => { const r = b.getBoundingClientRect(); return Math.abs(r.bottom - s.bottom) <= 8 && r.left >= s.left && r.right <= s.right + 1; });
      return { arrows, row: true, bar: Boolean(bar) }; })()`);
    if (sideways.arrows || (sideways.row && !sideways.bar)) throw new Error(`a strip that goes on sideways: ${JSON.stringify(sideways)}`);
    // Its covers follow the focus both ways (without arrows to stand clear
    // of, the strip was pushed to its end at every step and stayed), and a
    // cover's ring fits in the strip, clear of the bar under it.
    if (sideways.row) {
      const walk = await evaluate(page, `(async () => { const row = [...document.querySelectorAll('#infostrip .related-row')].find((r) => r.scrollWidth > r.clientWidth + 4); const tiles = [...row.children]; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        tiles.at(-1).focus(); await wait(500); const atEnd = Math.round(row.scrollLeft); tiles[0].focus(); await wait(500); const back = Math.round(row.scrollLeft);
        row.scrollIntoView({ block: 'end' }); await wait(400);
        const cover = tiles[0].querySelector('.related-cover').getBoundingClientRect(), frame = row.getBoundingClientRect();
        const bar = [...document.querySelectorAll('.pane-bar.across')].map((b) => b.getBoundingClientRect()).find((b) => Math.abs(b.bottom - frame.bottom) <= 8);
        return { atEnd, back, ringTop: Math.round(cover.top - frame.top), ringLeft: Math.round(cover.left - frame.left), barGap: bar ? Math.round(bar.top - tiles[0].getBoundingClientRect().bottom) : null }; })()`);
      if (!(walk.atEnd > 0) || walk.back !== 0 || walk.ringTop < 5 || walk.ringLeft < 5 || !(walk.barGap >= 5)) throw new Error(`the covers of a strip under the remote: ${JSON.stringify(walk)}`);
    }
    await evaluate(page, `(() => { const s = document.getElementById('infostrip'); s.style.flex = ''; s.style.height = ''; })()`);
    await page.call('Runtime.evaluate', { expression: `document.getElementById('videowrap').requestFullscreen()`, userGesture: true, awaitPromise: true });
    await waitFor(page, `document.fullscreenElement?.id === 'videowrap'`, 'the picture full screen', 5000);
    const length = await video('duration');
    const before = await video('currentTime');
    for (let i = 0; i < 3; i++) { await arrow('ArrowRight'); await sleep(150); }
    const aimed = await evaluate(page, `document.getElementById('scrub').hidden ? '' : document.getElementById('scrub-time').textContent`);
    const during = await video('currentTime');
    await sleep(1400);
    const after = await video('currentTime');
    const barGone = await evaluate(page, `document.getElementById('scrub').hidden`);
    // Back lets an aim go.
    await arrow('ArrowRight');
    await pressKey(page, 'Escape', 'Escape', 27);
    await sleep(1400);
    const kept = await video('currentTime');
    const stillFull = await evaluate(page, `document.fullscreenElement?.id === 'videowrap'`);
    const problems = [];
    if (!aimed) problems.push('no bar showed the place aimed at');
    if (during - before > 5) problems.push(`the picture jumped while the keys went (${before.toFixed(1)} to ${during.toFixed(1)} s)`);
    if (after - before < 20 || !barGone) problems.push(`three presses and a rest took ${before.toFixed(1)} s to ${after.toFixed(1)} s of ${length.toFixed(0)} s${barGone ? '' : ', the bar still showing'}`);
    if (kept - after > 6 || !stillFull) problems.push(`Back on an aim ${stillFull ? '' : 'left the full screen and '}took the picture to ${kept.toFixed(1)} s`);
    if (problems.length) return { ok: false, detail: problems.join('; ') };
    // The cross of a card of Continue watching: OK held down on the card
    // asks (the cross takes the focus, armed), a plain OK then takes the
    // card away, and the focus is not left on nothing.
    const enterKey = (type) => page.call('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
    await evaluate(page, `document.exitFullscreen?.().catch(() => {})`);
    await sleep(300);
    await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
    await waitFor(page, `document.querySelector('.idle-cards .idle-card')`, 'a card of Continue watching', 10000);
    const cardsBefore = await evaluate(page, `(() => { document.querySelector('.idle-cards .idle-card').focus(); return document.querySelectorAll('.idle-cards .idle-card').length; })()`);
    await enterKey('keyDown');
    await sleep(900);
    await enterKey('keyUp');
    await sleep(300);
    const asked = await evaluate(page, `({ on: document.activeElement.className, title: document.querySelectorAll('.idle-cards .idle-card').length })`);
    await enterKey('keyDown');
    await enterKey('keyUp');
    await sleep(900);
    const taken = await evaluate(page, `({ cards: document.querySelectorAll('.idle-cards .idle-card').length, focus: document.activeElement.id || document.activeElement.className || document.activeElement.tagName })`);
    if (!/idle-forget/.test(asked.on) || !/armed/.test(asked.on) || asked.title !== cardsBefore || taken.cards !== cardsBefore - 1 || taken.focus === 'BODY')
      throw new Error(`the cross of a Continue watching card under the remote: ${JSON.stringify({ cardsBefore, asked, taken })}`);
    return { ok: true, detail: `three presses aimed at ${aimed} with the picture at ${during.toFixed(0)} s, and the rest took it to ${after.toFixed(0)} s; Back let a fourth go` };
  } finally {
    await evaluate(page, `document.fullscreenElement && document.exitFullscreen()`).catch(() => {});
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

/**
 * A television's remote control (js/remote.js): the page opened as
 * player.html?tv=1, as the Android TV app opens it, and driven with the
 * four arrows, OK (Enter) and Back (Escape) alone. The arrows walk the
 * list up to its first row and then leave it for the control above; among
 * the tabs they move the focus without changing the tab, which OK does; a
 * text field takes the focus with the on-screen keyboard held down
 * (inputmode none) until OK; OK plays the row and, on the row playing,
 * fills the screen, where Down changes the channel and the channel is named
 * over the picture; OK held down opens the
 * row's menu, which begins with the star; Back goes to the list from
 * anywhere else, and from the list asks for the window to be closed.
 */
export async function remote(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  const focus = () => evaluate(page, `(document.activeElement.id || document.activeElement.tagName)`);
  const arrow = async (name, times = 1) => {
    const code = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }[name];
    for (let i = 0; i < times; i++) { await pressKey(page, name, name, code); await sleep(120); }
  };
  // Enter with its character, without which Chrome does not press a button.
  const enter = (type) => page.call('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
  const ok = async () => { await enter('keyDown'); await enter('keyUp'); };
  const back = () => pressKey(page, 'Escape', 'Escape', 27);
  const selected = () => evaluate(page, `(document.querySelector('#list .row.selected')?.id || '')`);
  const playing = `!document.getElementById('video').paused && document.getElementById('video').readyState > 2`;
  const title = () => evaluate(page, `document.querySelector('#list .row.playing .row-name, #list .row.playing')?.textContent.trim().slice(0, 40) || ''`);
  try {
    await page.call('Page.navigate', { url: `${plain}?tv=1#/live` });
    await sleep(1000);
    await waitFor(page, `location.search === '?tv=1' && ${CONNECTED}`, 'the connection');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channel rows');
    await evaluate(page, `(window.__closed = 0, window.close = () => { window.__closed++; }, document.getElementById('list').focus())`);
    const marked = await evaluate(page, `document.documentElement.classList.contains('tv')`);

    // The list keeps its arrows down to its first row, and Up from there leaves it.
    await arrow('ArrowDown', 2);
    const second = await selected();
    await arrow('ArrowUp');
    const first = await selected();
    await arrow('ArrowUp');
    const above = await focus();

    // The tabs: the arrows move the focus only, OK changes the tab.
    await evaluate(page, `document.getElementById('tab-live').focus()`);
    await arrow('ArrowRight');
    const onTab = await focus();
    const tabKept = await evaluate(page, `document.getElementById('tab-live').classList.contains('active')`);
    await ok();
    await waitFor(page, `document.getElementById('tab-movie').classList.contains('active')`, 'the Movies tab on OK', 8000);

    // A text field: the focus without the keyboard, OK for the keyboard.
    await evaluate(page, `document.getElementById('tab-recent').focus()`);
    await arrow('ArrowRight');
    const field = await focus();
    const held = await evaluate(page, `document.getElementById('search').inputMode`);
    await ok();
    const typing = await evaluate(page, `document.getElementById('search').inputMode`);
    // The keyboard's own Search key (Enter) hands the focus to the results:
    // it was left on nothing, and the rows were walked without their ring.
    await ok();
    await sleep(200);
    const afterSearch = await focus();
    // The × of a field with words in it is one press to the right of the
    // field, and the field one to the left of it: it lies inside the field's
    // own box, and was reached only from beyond the field.
    await evaluate(page, `(() => { const s = document.getElementById('search'); s.focus(); s.value = 'maple'; s.dispatchEvent(new Event('input', { bubbles: true })); s.inputMode = 'none'; s.setSelectionRange(0, 0); })()`);
    await sleep(600);
    await arrow('ArrowRight');
    const onCross = await evaluate(page, `({ id: document.activeElement.id || document.activeElement.className, inField: (() => { const a = document.activeElement.getBoundingClientRect(), f = document.getElementById('search').closest('.search-field, .searchbox, label, div').getBoundingClientRect(); return a.left >= f.left && a.right <= f.right + 1; })() })`);
    await arrow('ArrowLeft');
    const backInField = await focus();
    await arrow('ArrowRight');
    await ok();
    await sleep(600);
    const cleared = await evaluate(page, `document.getElementById('search').value`);
    if (onCross.id === 'search' || !onCross.inField || backInField !== 'search' || cleared !== '') problems.push(`the search field's ×: Right went to ${JSON.stringify(onCross)}, Left back to ${backInField}, OK left "${cleared}"`);
    // Back from a control that is not the list returns to the list.
    await evaluate(page, `document.getElementById('tab-live').focus()`);
    await ok();
    await waitFor(page, `document.getElementById('tab-live').classList.contains('active') && document.querySelectorAll('#list .row').length > 2`, 'the channels again', 8000);
    await back();
    await sleep(200);
    const home = await focus();
    const closedEarly = await evaluate(page, `window.__closed`);

    // OK plays the row; OK on the row playing fills the screen; Down there is the next channel.
    await arrow('ArrowDown');
    await ok();
    await waitFor(page, playing, 'the channel playing on OK', 20000);
    const one = await title();
    await evaluate(page, `(() => { window.__fs = []; const note = (w) => (e) => window.__fs.push(w + ':' + (e.key || e.target.id || '') + ':' + navigator.userActivation?.isActive);
      addEventListener('keydown', note('down'), true); addEventListener('keyup', note('up'), true); document.addEventListener('fullscreenerror', note('error'), true); document.addEventListener('fullscreenchange', note('change'), true); })()`);
    await ok();
    await waitFor(page, `document.fullscreenElement?.id === 'videowrap'`, 'the picture full screen on a second OK', 5000).catch(async (err) => {
      // What the page stood at, as this has timed out now and then without saying why.
      const at = await evaluate(page, `import('./js/state.js').then(({ state }) => ({ cursor: state.cursor, row: state.rows[state.cursor]?.id, playing: state.playing?.id, focus: document.activeElement.id || document.activeElement.tagName,
        menu: Boolean(document.querySelector('.row-menu')), active: navigator.userActivation?.isActive, inFront: document.hasFocus(), seen: document.visibilityState, fs: window.__fs, pane: document.getElementById('main').className }))`).catch(() => null);
      throw new Error(`${err.message}: ${JSON.stringify(at)}`);
    });
    await arrow('ArrowDown');
    await waitFor(page, `(document.querySelector('#list .row.playing')?.textContent.trim().slice(0, 40) || '') !== ${JSON.stringify(one)} && ${playing}`, 'the next channel on Down', 20000).catch(() => {});
    const two = await title();
    // What is on is named over the picture, which covers the head that says it.
    const banner = await evaluate(page, `document.getElementById('zap').hidden ? '' : document.getElementById('zap').textContent`);
    const named = await evaluate(page, `document.getElementById('now-title').textContent`);
    await evaluate(page, `document.exitFullscreen()`);
    await waitFor(page, `!document.fullscreenElement`, 'the window again', 5000);
    await sleep(200);
    const after = await focus();

    // A topic's star is no stop of its own: the arrows go from topic to topic.
    const stops = [];
    if (await evaluate(page, `(() => { const chip = document.querySelector('#subcats .chip-main'); chip?.focus(); return Boolean(chip && document.querySelector('#subcats .chip-star')); })()`)) {
      for (let i = 0; i < 3; i++) { await arrow('ArrowRight'); stops.push(await evaluate(page, `document.activeElement.className`)); }
    }
    // The help names the remote's keys, not a keyboard's.
    await evaluate(page, `document.getElementById('btn-help').click()`);
    const helpKeys = await evaluate(page, `[...document.querySelectorAll('#help-keys dt')].map((d) => d.textContent)`);
    const helpMore = await evaluate(page, `document.querySelector('#help .help-more').getClientRects().length`);
    // Back closes it, by the player's own hand (the engine's fell over on
    // a television), and the page is still there.
    await back();
    await sleep(200);
    const helpOpen = await evaluate(page, `document.getElementById('help').open`);
    await evaluate(page, `document.getElementById('help').close()`);
    await evaluate(page, `document.getElementById('list').focus()`);

    // OK held down: the row's menu, beginning with the star.
    // A remote control repeats the key for as long as it is down: the
    // repeats after the menu opened must not press its first choice.
    const again = () => page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r', autoRepeat: true });
    await enter('keyDown');
    await sleep(900);
    await again();
    await again();
    await enter('keyUp');
    await sleep(200);
    const menu = await evaluate(page, `[...document.querySelectorAll('.row-menu button')].map((b) => b.textContent)`);
    const star = await evaluate(page, `import('./js/i18n.js').then((i) => [i.t('row.fav.add'), i.t('row.fav.remove')])`);
    const stillPlaying = (await title()) === two;
    await back();
    await sleep(200);
    const menuShut = !(await evaluate(page, `Boolean(document.querySelector('.row-menu'))`));

    // OK held down on a country stars it, and the ring stays on that row:
    // the star draws the sidebar again, and the new rows had no cursor.
    await evaluate(page, `document.getElementById('groups').focus()`);
    await arrow('ArrowDown');
    const country = () => evaluate(page, `(() => { const row = document.querySelector('#groups .group.cursor');
      return row ? { at: [...row.parentElement.children].indexOf(row), on: row.querySelector('.group-star')?.classList.contains('on') ?? null } : null; })()`);
    const countryBefore = await country();
    const countryProblems = [];
    for (const turn of ['starred', 'unstarred']) {
      await enter('keyDown');
      await sleep(900);
      await enter('keyUp');
      await sleep(300);
      const now = await country();
      if (!(now && now.at === countryBefore.at && now.on === (turn === 'starred' ? !countryBefore.on : countryBefore.on) && (await focus()) === 'groups')) {
        countryProblems.push(`a country ${turn} with OK held down left the cursor at ${JSON.stringify(now)}, from ${JSON.stringify(countryBefore)}, the focus on ${await focus()}`);
      }
    }
    // A country chosen with OK: the cursor is on the first of its rows.
    await evaluate(page, `document.getElementById('groups').focus()`);
    // The sidebar with the focus is told by its row's ring alone: no frame
    // round the whole strip, no second edge inside the ring.
    const side = await evaluate(page, `(() => { const g = getComputedStyle(document.getElementById('groups')); const r = getComputedStyle(document.querySelector('#groups .group.cursor'));
      return { strip: g.outlineStyle, row: r.outlineStyle + ' ' + r.outlineWidth, edge: r.boxShadow }; })()`);
    if (side.strip !== 'none' || side.row !== 'solid 3px' || side.edge !== 'none') countryProblems.push(`the sidebar under the remote wears ${JSON.stringify(side)}`);
    // On its last row the sidebar is at its very end, and so is the list:
    // each stopped a few pixels short, and so did the bar that shows it.
    const ends = {};
    for (const [id, cursor, count] of [['groups', 'groupCursor', `document.getElementById('groups').children.length`], ['list', 'cursor', 'state.rows.length']]) {
      await evaluate(page, `import('./js/state.js').then(({ state }) => { const pane = document.getElementById('${id}'); pane.style.flex = 'none'; pane.style.height = '160px'; pane.focus(); state.${cursor} = ${count} - 2; })`);
      await arrow('ArrowDown');
      await sleep(400);
      ends[id] = await evaluate(page, `(() => { const pane = document.getElementById('${id}'); const short = Math.round(pane.scrollHeight - pane.clientHeight - pane.scrollTop); pane.style.flex = ''; pane.style.height = ''; return short; })()`);
    }
    if (ends.groups > 1 || ends.list > 1) countryProblems.push(`on the last row the pane is short of its end by ${JSON.stringify(ends)} px`);
    await evaluate(page, `document.getElementById('groups').focus()`);
    await ok();
    await sleep(800);
    const onRows = await evaluate(page, `({ focus: document.activeElement.id, first: document.querySelector('#list .row.selected') === document.querySelector('#list .row') })`);
    if (onRows.focus !== 'list' || !onRows.first) countryProblems.push(`a country chosen with OK left ${JSON.stringify(onRows)}`);
    // The row under the remote wears its ring alone: the keyboard's bar at
    // its left edge used to stay inside the ring, turquoise in purple.
    const worn = `(() => { const s = getComputedStyle(document.querySelector('#list .row.selected')); return { ring: s.outlineStyle + ' ' + s.outlineWidth, bar: s.boxShadow }; })()`;
    const ringed = await evaluate(page, worn);
    if (ringed.ring !== 'solid 3px' || ringed.bar !== 'none') countryProblems.push(`the row under the remote wears ${JSON.stringify(ringed)}`);
    // The ringed row ends short of the bar at the list's edge, not under it.
    const clear = await evaluate(page, `(() => { const row = document.querySelector('#list .row.selected').getBoundingClientRect(); const list = document.getElementById('list').getBoundingClientRect(); return Math.round(list.right - row.right); })()`);
    if (clear < 8) countryProblems.push(`the row under the remote ends ${clear} px from the list's edge, under its bar`);
    // So does the row that plays, whose own bar stood out of the ring. With
    // the focus in the search field there is one ring, the field's: the
    // row the list last stood on wore one as well, as if it were chosen.
    const others = await evaluate(page, `(async () => { const row = document.querySelector('#list .row.selected'); row.classList.add('playing'); const playing = ${worn}; row.classList.remove('playing');
      document.getElementById('search').focus(); await new Promise((r) => setTimeout(r, 100)); const searching = ${worn}; document.getElementById('list').focus(); return { playing, searching }; })()`);
    if (others.playing.ring !== 'solid 3px' || others.playing.bar !== 'none') countryProblems.push(`the row under the remote, playing, wears ${JSON.stringify(others.playing)}`);
    if (/^solid/.test(others.searching.ring)) countryProblems.push(`with the focus in the search field a row of the list wears a ring too: ${JSON.stringify(others.searching)}`);

    // A topic chosen with OK: its fold closes and the cursor is on the
    // first of its channels. The focus used to be on nothing afterwards.
    const topicAt = () => evaluate(page, `({ open: document.getElementById('channel-filters').open, focus: document.activeElement.id || document.activeElement.nodeName,
      first: document.querySelector('#list .row.selected') === document.querySelector('#list .row'), chosen: document.querySelector('#subcats .chip.active .chip-main')?.textContent ?? '' })`);
    for (const pick of [1, 0]) {
      const name = await evaluate(page, `(() => { document.getElementById('channel-filters').open = true; const chip = document.querySelectorAll('#subcats .chip-main')[${pick}]; chip?.focus(); return chip?.textContent ?? null; })()`);
      if (name == null) break;
      await ok();
      await sleep(600);
      const at = await topicAt();
      if (at.open || at.focus !== 'list' || !at.first || at.chosen !== name) countryProblems.push(`the topic ${name} chosen with OK left ${JSON.stringify(at)}`);
    }
    await evaluate(page, `document.getElementById('channel-filters').open = true`);
    await evaluate(page, `document.getElementById('list').focus()`);

    // The hidden channels' list is the remote's too: a channel hidden from
    // the row's menu, the list opened from the foot of the channels, the
    // arrows on its buttons and OK showing the channel again.
    await evaluate(page, `document.getElementById('list').focus()`);
    await enter('keyDown');
    await sleep(900);
    await enter('keyUp');
    await sleep(200);
    await arrow('ArrowDown');
    await ok();
    await sleep(500);
    const hiddenButton = await evaluate(page, `(() => { const b = document.getElementById('btn-hidden'); b?.focus(); return Boolean(b); })()`);
    await ok();
    await sleep(500);
    const where = () => evaluate(page, `(() => { const a = document.activeElement; return (a.closest('#hidden') ? 'hidden: ' : 'outside: ') + (a.id || a.textContent.trim() || a.className || a.nodeName); })()`);
    const hiddenStops = [await where()];
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp']) { await arrow(key); hiddenStops.push(await where()); }
    await ok();
    await sleep(500);
    const hiddenLeft = await evaluate(page, `({ button: Boolean(document.getElementById('btn-hidden')) })`);
    await evaluate(page, `document.getElementById('hidden').close()`);
    await evaluate(page, `document.getElementById('list').focus()`);
    // A list drawn again keeps the logos it has shown: each went back to
    // its placeholder until loaded anew, and on a television the list
    // flashed whenever a channel was chosen.
    const logos = await evaluate(page, `(async () => { const { vlist } = await import('./js/state.js'); const count = () => document.querySelectorAll('#list .poster.loaded').length;
      const before = count(); vlist.refresh(); return { before, after: count() }; })()`);

    // On a film's card the menu opens beside the card, level with it:
    // under the card it lay over the next line's cards.
    await evaluate(page, `document.getElementById('tab-movie').click()`);
    await waitFor(page, `document.querySelector('#list .row.card')`, 'the films as cards');
    // A film's length has two handles on one track: OK on one takes the
    // other, which then moves by Left and Right. Only the first could be reached.
    const handles = await evaluate(page, `(() => { const d = document.getElementById('movie-filters') || document.querySelector('.range-pair')?.closest('details'); if (d) d.open = true;
      const from = document.querySelector('.range-pair input[data-end="from"]'); if (!from || !from.getClientRects().length) return null; from.focus(); return { to: document.querySelector('.range-pair input[data-end="to"]').value }; })()`);
    if (handles) {
      await ok();
      await sleep(200);
      const taken = await evaluate(page, `document.activeElement.dataset.end || document.activeElement.id`);
      const boxed = await evaluate(page, `getComputedStyle(document.activeElement).outlineStyle`);
      if (boxed !== 'none') countryProblems.push(`the length's handle in focus has a ring round its whole field as well (${boxed})`);
      await arrow('ArrowLeft');
      await sleep(300);
      const moved = await evaluate(page, `document.querySelector('.range-pair input[data-end="to"]').value`);
      if (taken !== 'to' || !(Number(moved) < Number(handles.to))) countryProblems.push(`OK on the length's first handle took ${taken}, and Left moved the second from ${handles.to} to ${moved}`);
      await evaluate(page, `(() => { const to = document.querySelector('.range-pair input[data-end="to"]'); to.value = to.max; to.dispatchEvent(new Event('input', { bubbles: true })); to.dispatchEvent(new Event('change', { bubbles: true })); })()`);
      await sleep(500);
    } else countryProblems.push('no length filter in the films to try the remote on');
    // A drop-down's list: the choice the remote stands on wears the ring.
    await evaluate(page, `(document.querySelector('.range-pair')?.closest('details') || document.body).querySelector('select')?.focus()`);
    await ok();
    await sleep(400);
    await arrow('ArrowDown');
    const choice = await evaluate(page, `(() => { const at = document.querySelector('.picker-option.active'); if (!at) return null; const s = getComputedStyle(at); return s.outlineStyle + ' ' + s.outlineWidth; })()`);
    if (choice !== 'solid 3px') countryProblems.push(`the choice under the remote in a drop-down's list wears ${choice}`);
    // Its filter field is reached by Up from the first choice, the keyboard
    // down until OK; Down gives the focus back to the choices.
    if (await evaluate(page, `Boolean(document.querySelector('.picker-pop .picker-filter'))`)) {
      for (let i = 0; i < 40 && !(await evaluate(page, `document.activeElement.classList.contains('picker-filter')`)); i++) await arrow('ArrowUp');
      const onFilter = await evaluate(page, `({ on: document.activeElement.classList.contains('picker-filter'), mode: document.activeElement.inputMode })`);
      await ok();
      await sleep(200);
      const typingThere = await evaluate(page, `({ on: document.activeElement.classList.contains('picker-filter'), mode: document.activeElement.inputMode, open: Boolean(document.querySelector('.picker-pop')) })`);
      await arrow('ArrowDown');
      const backOnList = await evaluate(page, `document.activeElement.classList.contains('picker-list')`);
      if (!onFilter.on || onFilter.mode !== 'none' || !typingThere.on || typingThere.mode === 'none' || !typingThere.open || !backOnList)
        countryProblems.push(`a drop-down's filter under the remote: ${JSON.stringify({ onFilter, typingThere, backOnList })}`);
    } else countryProblems.push('no drop-down with a filter field in the films to try the remote on');
    await back();
    await sleep(300);
    await evaluate(page, `document.getElementById('list').focus()`);
    await arrow('ArrowDown');
    // The cover under the remote is told from the film that plays: the two
    // rings were both two pixels of purple. The ring is the colour of the
    // row's ring in the channels, the film that plays has it in thin.
    const rings = await evaluate(page, `(() => { const ring = (card) => getComputedStyle(card.querySelector('.card-poster')).boxShadow; const at = document.querySelector('#list .row.card.selected');
      const other = [...document.querySelectorAll('#list .row.card')].find((c) => c !== at); other.classList.add('playing'); at.classList.add('playing');
      const said = { focus: ring(at), playing: ring(other) }; other.classList.remove('playing'); at.classList.remove('playing'); return said; })()`);
    const ink = await evaluate(page, `(() => { const probe = document.createElement('i'); probe.style.color = 'var(--accent-ink)'; document.body.append(probe); const c = getComputedStyle(probe).color; probe.remove(); return c; })()`);
    if (!rings.focus.includes(`${ink} 0px 0px 0px 5px`) || !rings.playing.includes(`${ink} 0px 0px 0px 3px`)) countryProblems.push(`the cover under the remote wears ${rings.focus}, the film that plays ${rings.playing}`);
    await enter('keyDown');
    await sleep(900);
    await enter('keyUp');
    await sleep(200);
    const beside = await evaluate(page, `(() => { const box = (n) => { const r = n?.getBoundingClientRect(); return r && { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
      return { menu: box(document.querySelector('.row-menu')), card: box(document.querySelector('#list .row.card.selected')) }; })()`);
    await back();
    await sleep(200);
    await evaluate(page, `document.getElementById('tab-live').click()`);
    await waitFor(page, `document.querySelector('#list .row:not(.card)')`, 'the channels again');
    await evaluate(page, `document.getElementById('list').focus()`);

    // Back from the list, with a channel on, goes to the start page (what
    // plays stops) and asks for nothing yet: it left the app from wherever
    // the list stood. From the start page a first Back says what a second
    // one does, and only the second asks for the window to be closed.
    const before = await evaluate(page, `import('./js/state.js').then(({ state }) => ({ playing: Boolean(state.playing), closed: window.__closed }))`);
    await back();
    await waitFor(page, `!document.getElementById('idle-home').hidden && !document.getElementById('main').classList.contains('has-playback')`, 'the start page on Back from the list', 8000).catch(() => {});
    await sleep(600);
    const atStart = await evaluate(page, `({ start: !document.getElementById('idle-home').hidden && !document.getElementById('main').classList.contains('has-playback'), focus: document.activeElement.id, closed: window.__closed,
      said: !document.getElementById('toast').hidden && /Back again/.test(document.getElementById('toast').textContent) })`);
    if (!before.playing || !atStart.start || atStart.focus !== 'list' || atStart.closed !== before.closed || atStart.said) problems.push(`Back from the list with a channel on: ${JSON.stringify({ before, atStart })}`);
    await back();
    await sleep(200);
    const closedAtOnce = await evaluate(page, `({ closed: window.__closed, said: !document.getElementById('toast').hidden && document.getElementById('toast').textContent.trim() })`);
    await back();
    await sleep(200);
    const closed = await evaluate(page, `window.__closed`);

    // What does nothing on a television is not offered there.
    const idle = await evaluate(page, `['#mode-pick', '#btn-pip', '#btn-copy', '#btn-ext', '#sync-box', '.toggle:has(#f-notify)', '.setup-group[aria-labelledby="group-trouble"]'].filter((pick) => getComputedStyle(document.querySelector(pick)).display !== 'none')`);
    const problems = [...countryProblems];
    if (idle.length) problems.push(`offered on a television with nothing to do there: ${idle.join(', ')}`);
    if (closedAtOnce.closed || !closedAtOnce.said) problems.push(`one Back from the list: ${JSON.stringify(closedAtOnce)}, not a message and the app still open`);
    if (!marked) problems.push('the page is not marked .tv');
    if (second !== 'row-1' || first !== 'row-0') problems.push(`the arrows moved the list to ${second} then ${first}, not row-1 then row-0`);
    if (above === 'list' || above === 'BODY') problems.push('Up from the first row stayed in the list');
    if (onTab !== 'tab-movie' || !tabKept) problems.push(`Right on the tabs gave the focus to ${onTab}, Channels still chosen: ${tabKept}`);
    // The names of a film's makers are text on a television: as links they
    // were hidden with every other link, and the commas between them stayed.
    const credits = await evaluate(page, `import('./js/titleinfo.js').then(({ titleCredits }) => { const list = titleCredits({ director: 'Ada Lund', cast: 'Bo Ek, Cy Dahl, Di Falk' }); document.body.append(list);
      const said = [...list.querySelectorAll('dd')].map((dd) => dd.innerText.trim()).join(' | '); list.remove(); return said; })`);
    if (credits !== 'Ada Lund | Bo Ek, Cy Dahl, Di Falk') problems.push(`a film's director and cast read "${credits}"`);
    if (afterSearch !== 'list') problems.push(`Enter in the search field left the focus on ${afterSearch || 'nothing'}, not on the results`);
    if (field !== 'search' || held !== 'none') problems.push(`the field took the focus as ${field} with inputmode "${held}", not none`);
    if (typing === 'none') problems.push('OK on the field left the keyboard held down');
    if (home !== 'list' || closedEarly) problems.push(`Back from a tab left the focus on ${home} and asked to close ${closedEarly} time(s)`);
    if (!one || one === two) problems.push(`Down in full screen stayed on "${one}"`);
    if (!named || !banner.includes(named)) problems.push(`the banner over the full-screen picture says "${banner}", not "${named}"`);
    if (after !== 'list') problems.push(`out of full screen the focus is on ${after}`);
    if (!hiddenButton || !hiddenStops[1].startsWith('hidden: ') || hiddenStops[1] === hiddenStops[0] || hiddenStops[2] === hiddenStops[1] || hiddenLeft.button) problems.push(`the hidden channels' list under the arrows: ${JSON.stringify({ hiddenButton, hiddenStops, hiddenLeft })}`);
    if (!beside.menu || !beside.card || beside.menu.top < beside.card.top - 2 || beside.menu.top > beside.card.bottom - 40
      || !(Math.abs(beside.menu.left - beside.card.right) <= 6 || Math.abs(beside.card.left - beside.menu.right) <= 6)) problems.push(`a film's menu away from its card: ${JSON.stringify(beside)}`);
    if (!logos.before || logos.after !== logos.before) problems.push(`a list drawn again showed ${logos.after} of its ${logos.before} logos at once`);
    if (!star.includes(menu[0])) problems.push(`OK held down opened ${menu.length ? `a menu beginning with "${menu[0]}"` : 'no menu'}`);
    if (!stillPlaying) problems.push('OK held down also pressed the row');
    if (!stops.length) problems.push('no topic with a star to walk past');
    if (helpOpen) problems.push('Back left the help open');
    if (!helpKeys.includes('OK') || helpKeys.includes('Space') || helpMore) problems.push(`the help listed ${helpKeys.join(', ')}${helpMore ? ' and the keyboard\'s further shortcuts' : ''}`);
    if (stops.some((name) => /chip-star/.test(name))) problems.push(`the arrows stopped at a topic's star (${stops.join(', ')})`);
    if (!menuShut) problems.push('Back left the menu open');
    if (closed !== 1) problems.push(`Back from the list asked to close ${closed} time(s), not once`);
    // In Settings the "?" beside "Filter countries" is one press to its
    // right (at a finger's size its box lay over the button, which is not
    // "to the right" for the arrows), and the "?" of Accounts, which opens
    // a line about a link a television hides, is not there.
    await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
    await sleep(700);
    const accountsHint = await evaluate(page, `document.getElementById('accounts-help').getClientRects().length > 0`);
    await evaluate(page, `(() => { document.getElementById('tab-general').click(); document.getElementById('f-countries').focus(); })()`);
    await sleep(300);
    await arrow('ArrowRight');
    const onHint = await evaluate(page, `({ cls: document.activeElement.className, for: document.activeElement.getAttribute('aria-controls') })`);
    await arrow('ArrowLeft');
    const backOnButton = await focus();
    await evaluate(page, `document.getElementById('setup').close()`);
    await sleep(300);
    if (accountsHint || onHint.for !== 'countries-hint' || backOnButton !== 'f-countries') problems.push(`the "?" marks of Settings under the remote: ${JSON.stringify({ accountsHint, onHint, backOnButton })}`);
    // The help opens with the focus on its cross, and OK there closes it.
    await evaluate(page, `document.getElementById('btn-help').focus()`);
    await ok();
    await sleep(500);
    const helpAtCross = await evaluate(page, `({ open: document.getElementById('help').open, focus: document.activeElement.id })`);
    await ok();
    await sleep(400);
    const helpClosedByOk = await evaluate(page, `document.getElementById('help').open`);
    if (!helpAtCross.open || helpAtCross.focus !== 'help-close' || helpClosedByOk) problems.push(`the help under the remote: opened ${JSON.stringify(helpAtCross)}, still open after OK: ${helpClosedByOk}`);
    // A series' description that is longer than its box is a stop of its
    // own: Down scrolls it to its end with the focus on it, and only then
    // goes on. It could be neither reached nor read.
    await evaluate(page, `document.getElementById('tab-series').click()`);
    await waitFor(page, `document.querySelector('#list .row')`, 'the series', 8000).catch(() => {});
    await evaluate(page, `document.querySelector('#list .row').click()`);
    await waitFor(page, `document.querySelector('.detail-plot')`, 'a series page with its description', 10000).catch(() => {});
    const plotThere = await evaluate(page, `(() => { const p = document.querySelector('.detail-plot'); if (!p) return false; p.style.maxHeight = '1.2rem'; p.textContent = (p.textContent + ' ').repeat(12); return true; })()`);
    if (plotThere) {
      await waitFor(page, `document.querySelector('.detail-plot.read-stop')`, 'the description made a stop', 3000).catch(() => {});
      const stopMade = await evaluate(page, `(() => { const p = document.querySelector('.detail-plot'); const made = p.classList.contains('read-stop') && p.tabIndex === 0; p.focus(); return made; })()`);
      await arrow('ArrowDown');
      await sleep(500);
      const reading = await evaluate(page, `(() => { const p = document.querySelector('.detail-plot'); return { on: document.activeElement === p, top: Math.round(p.scrollTop) }; })()`);
      for (let i = 0; i < 40 && await evaluate(page, `document.activeElement === document.querySelector('.detail-plot')`); i++) { await arrow('ArrowDown'); await sleep(350); }
      const afterText = await evaluate(page, `(() => { const p = document.querySelector('.detail-plot'); return { left: document.activeElement !== p, end: p.scrollHeight - p.clientHeight - p.scrollTop <= 1 }; })()`);
      if (!stopMade || !reading.on || !(reading.top > 0) || !afterText.left || !afterText.end) problems.push(`a series' long description under the remote: ${JSON.stringify({ stopMade, reading, afterText })}`);
    } else problems.push('no series page with a description to try the remote on');
    // The keyboard's own key puts the keyboard away in every field that is
    // being written in, the focus staying on the field: the filter of
    // "Filter countries", the guide's search and a field of Settings here.
    const keyboards = {};
    const written = async (name, open, field, close) => {
      await evaluate(page, open, { gesture: true });
      await sleep(700);
      const there = await evaluate(page, `(() => { const f = ${field}; if (!f || !f.getClientRects().length) return false; f.focus(); f.removeAttribute('inputmode'); f.value = 'a'; f.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      if (there) {
        await ok();
        await sleep(300);
        // A field that is gone took the key for its form, and the keyboard went with it.
        keyboards[name] = await evaluate(page, `(() => { const f = ${field}; if (!f) return 'on the field, inputmode none'; return (document.activeElement === f ? 'on the field' : 'off the field') + ', inputmode ' + (f.inputMode || 'unset'); })()`);
        await evaluate(page, `(() => { const f = ${field}; if (!f) return; f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      } else keyboards[name] = 'no such field in sight';
      await evaluate(page, close);
      await sleep(400);
    };
    await evaluate(page, `document.getElementById('tab-live').click()`);
    await waitFor(page, `document.querySelectorAll('#groups .group').length > 3`, 'the countries before the fields', 8000).catch(() => {});
    await written('Filter countries', `document.getElementById('btn-countries').click()`, `document.getElementById('countries-filter')`, `document.getElementById('countries').close()`);
    await written('the guide', `document.getElementById('btn-guide').click()`, `document.getElementById('programme-query')`, `document.getElementById('btn-guide').click()`);
    await written('Settings', `document.getElementById('btn-settings').click()`, `[...document.querySelectorAll('#setup input[type="text"]')].find((f) => f.getClientRects().length)`, `document.getElementById('setup').close()`);
    for (const [name, left] of Object.entries(keyboards)) if (left !== 'on the field, inputmode none') problems.push(`the keyboard's key in a field of ${name} left it ${left}`);
    // The same key in the sidebar's field: the keyboard is put away (the
    // field lets go of the focus) and the first country found has the cursor.
    await evaluate(page, `document.getElementById('tab-live').click()`);
    await waitFor(page, `document.querySelectorAll('#groups .group').length > 3`, 'the countries for a filter', 8000).catch(() => {});
    const sideField = await evaluate(page, `(() => { const f = document.querySelector('#groups-col input[type="search"], #groups-col input'); f.focus(); f.removeAttribute('inputmode'); f.value = 'can'; f.dispatchEvent(new Event('input', { bubbles: true })); return f.id; })()`);
    await ok();
    await sleep(400);
    const found = await evaluate(page, `(() => { const rows = [...document.querySelectorAll('#groups .group')]; return { focus: document.activeElement.id, rows: rows.map((r) => r.textContent.trim()).slice(0, 3), first: rows.length > 0 && rows[0].classList.contains('cursor') }; })()`);
    if (found.focus !== 'groups' || !found.first || !/Canada/.test(found.rows.join())) problems.push(`the Search key in the sidebar's field (${sideField}) left ${JSON.stringify(found)}`);
    await evaluate(page, `(() => { const f = document.getElementById(${JSON.stringify(sideField)}); f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await sleep(400);
    // The keyboard's Search key with results in the list: the cursor is on
    // the first of them, wherever it stood before.
    await evaluate(page, `document.getElementById('tab-live').click()`);
    await waitFor(page, `document.querySelector('#list .row:not(.card)')`, 'the channels for a search', 8000).catch(() => {});
    await evaluate(page, `document.getElementById('list').focus()`);
    await arrow('ArrowDown', 2);
    await evaluate(page, `(() => { const s = document.getElementById('search'); s.focus(); s.removeAttribute('inputmode'); s.value = 'maple'; s.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 0 && [...document.querySelectorAll('#list .row-name')].every((n) => /maple/i.test(n.textContent))`, 'the channels searched for', 8000).catch(() => {});
    await ok();
    await sleep(400);
    const firstResult = await evaluate(page, `(() => { const rows = [...document.querySelectorAll('#list .row')]; return { focus: document.activeElement.id, rows: rows.length, first: rows.length > 0 && rows[0].classList.contains('selected') }; })()`);
    if (firstResult.focus !== 'list' || !firstResult.rows || !firstResult.first) problems.push(`the Search key with results left ${JSON.stringify(firstResult)}`);
    await evaluate(page, `(() => { const s = document.getElementById('search'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('list').focus(); })()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 2`, 'the channels again after the search', 8000).catch(() => {});
    if (problems.length) return { ok: false, detail: problems.join('; ') };
    return { ok: true, detail: `the arrows left the list for #${above}, moved among the tabs without changing one, held the keyboard down on the search field until OK; OK played "${one}" and filled the screen, Down went on to "${two}"; OK held down opened the menu (${menu.join(', ')}); Back returned to the list and then asked to close` };
  } finally {
    await evaluate(page, `document.fullscreenElement && document.exitFullscreen()`).catch(() => {});
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

/**
 * The app's own player as the page meets it (js/nativeplayer.js), in the
 * page of the app for the iPhone and the iPad with the app's side of the
 * port played here: the app says in its greeting that it has a player,
 * and the page hands it a film and a channel instead of playing them. A
 * film handed over from its place with the picture's box, the place kept
 * from what the app says, what lies over the picture said as holes, pause
 * and picture in picture sent to the app, a film the app fails on played
 * by the page and not handed over again, a film's end, and leaving.
 */
export async function appplayer(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const sent = (type) => evaluate(page, `window.__sent.filter((m) => m.type === ${JSON.stringify(type)})`);
  const say = (message) => evaluate(page, `(window.__say(${JSON.stringify(message)}), true)`);
  const count = (type, n, what) => waitFor(page, `window.__sent.filter((m) => m.type === ${JSON.stringify(type)}).length >= ${n}`, what, 15000);
  const playFilm = (pick, startAt = 0) => evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
    const film = (await state.lib.ensureFull('movie')).find(${pick}); playItem(film, { startAt: ${startAt} }); return String(film.id); })()`, { gesture: true });
  const HERE = `(async () => { const { state } = await import('./js/state.js'); const v = document.getElementById('video'); const b = v.getBoundingClientRect();
    return { engine: (await import('./js/playing.js')).playback.engineKey, src: v.currentSrc, title: document.getElementById('now-title').textContent,
      box: [b.left + scrollX, b.top + scrollY, b.width, b.height].map(Math.round), playing: state.playing ? String(state.playing.id) : null,
      ratio: document.getElementById('videowrap').style.getPropertyValue('--pic-ratio'),
      resume: state.playing ? state.resume.get(state.playing.k + ':' + state.playing.id)?.position ?? null : null }; })()`;
  try {
    await evaluate(page, `(document.documentElement.dataset.before = '1', true)`);
    await page.call('Page.navigate', { url: `${plain}?ios=1` });
    await sleep(1000);
    await waitFor(page, `!document.documentElement.dataset.before && ${CONNECTED}`, 'the connection in the app\'s page');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `(async () => {
      const listeners = [];
      window.__sent = [];
      window.__say = (message) => listeners.forEach((l) => l(message));
      (await import('./js/host.js')).attach({
        postMessage(m) { window.__sent.push(m); },
        onMessage: { addListener: (l) => listeners.push(l) }, onDisconnect: { addListener() {} } });
      // The place is kept only with the setting on, which the suite's profile may have off.
      const { state } = await import('./js/state.js');
      state.settings = { ...state.settings, resumeEnabled: true };
      window.__say({ type: 'host', v: 1, idiom: 'pad', version: '1.14.0', build: '11400.1', debug: true, simulator: true, player: true });
      window.__say({ type: 'cast.state', state: 'disconnected', device: null, devices: -1 });
      return true; })()`);

    // A film goes to the app from its place, and nothing plays in the page.
    await playFilm(`(f) => String(f.id) === '5000'`, 42);
    await count('player.load', 1, 'the film handed to the app');
    // The box settles as the film's details arrive: the last one said is the picture's.
    await waitFor(page, `(() => { const f = window.__sent.filter((m) => m.type === 'player.frame').at(-1), b = document.getElementById('video').getBoundingClientRect();
      return Boolean(f) && Math.abs(f.height - b.height) < 1 && Math.abs(f.width - b.width) < 1; })()`, 'the picture\'s box said to the app', 15000);
    await sleep(600);
    const [load] = await sent('player.load');
    const handed = await evaluate(page, HERE);
    const frame = (await sent('player.frame')).at(-1);
    assert(/\/movie\/demo\/demo\/5000\.mp4$/.test(load.url) && load.live === false && load.startAt === 42 && load.title === handed.title && typeof load.id === 'number'
      && load.labels.live && load.labels.cast && load.labels.off, `the film handed to the app: ${JSON.stringify({ ...load, url: load.url.replace(/^.*\/movie/, '…/movie') })}`);
    // The subtitles' look goes with it, and again when Settings changes it: the app draws the stream's own subtitles.
    assert(load.look && typeof load.look.style === 'string' && load.look.size > 0.01 && load.look.size < 0.2 && load.look.lift >= 0 && load.look.lift <= 0.3,
      `the subtitles' look handed to the app: ${JSON.stringify(load.look)}`);
    await evaluate(page, `import('./js/tracksui.js').then(async (m) => { const { state } = await import('./js/state.js'); m.applySubtitleLook({ ...state.settings, subtitleStyle: 'yellow' }); m.applySubtitleLook(state.settings); return true; })`);
    const looks = await sent('player.look');
    assert(looks.length === 2 && looks[0].style === 'yellow' && looks[1].style === load.look.style, `a change of the look said to the app: ${JSON.stringify(looks)}`);
    assert(handed.engine === null && !handed.src, `the page still plays beside the app's player: ${JSON.stringify(handed)}`);
    assert([frame.x, frame.y, frame.width, frame.height].map(Math.round).join() === handed.box.join() && frame.width > 200 && frame.height > 100 && Array.isArray(frame.holes),
      `the box said to the app ${JSON.stringify(frame)}, the picture's ${handed.box}`);

    // What the app says of the picture: its place is kept, and its shape taken.
    await say({ type: 'player.state', id: load.id, state: 'playing', position: 70, duration: 120, width: 1920, height: 800 });
    await sleep(300);
    const kept = await evaluate(page, HERE);
    assert(kept.resume === 70 && kept.ratio === '1920 / 800', `the place and the shape from the app: ${JSON.stringify(kept)}`);

    // A dialog of the page over the picture is said as a hole in it.
    await evaluate(page, `document.getElementById('btn-help').click()`, { gesture: true });
    await waitFor(page, `window.__sent.filter((m) => m.type === 'player.frame').at(-1).holes.length > 0`, 'the dialog said as a hole in the picture', 5000);
    const hole = (await sent('player.frame')).at(-1).holes[0];
    const dialog = await evaluate(page, `(() => { const d = document.getElementById('help').getBoundingClientRect(), v = document.getElementById('video').getBoundingClientRect();
      return [d.left - v.left, d.top - v.top, d.width, d.height].map(Math.round); })()`);
    assert([hole.x, hole.y, hole.width, hole.height].map(Math.round).join() === dialog.join() && hole.radius > 0, `the hole ${JSON.stringify(hole)}, the dialog ${dialog}`);
    await evaluate(page, `document.getElementById('help').close()`);
    await waitFor(page, `window.__sent.filter((m) => m.type === 'player.frame').at(-1).holes.length === 0`, 'the hole gone with the dialog', 5000);

    // Pause and play, and the menu's picture in picture, are the app's.
    await evaluate(page, `import('./js/playercontrols.js').then((m) => (m.togglePause(), true))`);
    await say({ type: 'player.state', id: load.id, state: 'paused', position: 71, duration: 120, width: 1920, height: 800 });
    await evaluate(page, `import('./js/playercontrols.js').then((m) => (m.togglePause(), true))`);
    await evaluate(page, `document.getElementById('btn-more').click()`, { gesture: true });
    const offered = await evaluate(page, `!document.getElementById('btn-pip').hidden`);
    await evaluate(page, `document.getElementById('btn-pip').click()`, { gesture: true });
    await sleep(200);
    assert((await sent('player.pause')).length === 1 && (await sent('player.play')).length === 1 && offered && (await sent('player.pip')).length === 1,
      `pause, play and picture in picture: ${(await sent('player.pause')).length}, ${(await sent('player.play')).length}, ${(await sent('player.pip')).length}, the item ${offered ? 'offered' : 'hidden'}`);
    await evaluate(page, `document.getElementById('more-pop').hidden || document.getElementById('btn-more').click()`);

    // The app fails on it: the page's own player takes it from that place, and it is not handed over again.
    await say({ type: 'player.state', id: load.id, state: 'idle', reason: 'error', position: 75 });
    await waitFor(page, PLAYING, 'the film in the page after the app failed on it', 30000);
    const fell = await evaluate(page, `(async () => ({ engine: (await import('./js/playing.js')).playback.engineKey, at: document.getElementById('video').currentTime }))()`);
    assert(fell.engine && fell.at >= 74, `the film in the page after the app's failure: ${JSON.stringify(fell)}`);
    await playFilm(`(f) => String(f.id) === '5000'`, 10);
    await waitFor(page, PLAYING, 'the film in the page again', 30000);
    const toApp = async () => (await sent('player.load')).filter((m) => m.url);
    assert((await toApp()).length === 1, 'a film the app failed on was handed to it again');

    // What the page plays itself lies under the app's controls: the app
    // is told so with no address, WebKit's controls are off the picture,
    // the picture's place is said, and the controls' presses are done.
    const own = (await sent('player.load')).at(-1);
    await waitFor(page, `window.__sent.some((m) => m.type === 'player.page' && m.id === ${own.id} && m.state === 'playing' && m.position > 0 && m.duration > 0)`, 'the page\'s own picture said to the app\'s controls', 10000);
    const bare = await evaluate(page, `!document.getElementById('video').controls`);
    assert(own.page === true && bare, `the page's own picture under the app's controls: ${JSON.stringify(own)}, WebKit's controls ${bare ? 'off' : 'on'}`);
    await say({ type: 'player.command', id: own.id, what: 'pause' });
    await waitFor(page, `document.getElementById('video').paused && window.__sent.filter((m) => m.type === 'player.page').at(-1).state === 'paused'`, 'the page\'s picture paused from the app\'s controls', 5000);
    await say({ type: 'player.command', id: own.id, what: 'seek', to: 40 });
    await say({ type: 'player.command', id: own.id, what: 'play' });
    await waitFor(page, `(() => { const v = document.getElementById('video'); return !v.paused && v.currentTime >= 40; })()`, 'the page\'s picture moved and started from the app\'s controls', 10000);
    // While the page says something in the picture's place (a wait with
    // its Cancel, a failure) the app's controls give way: the box said to
    // the app is empty, so that the page's buttons take the press. With
    // the picture back, so is the box.
    const lastBox = `window.__sent.filter((m) => m.type === 'player.frame').at(-1)`;
    await waitFor(page, `${lastBox}.width > 0`, 'the app\'s controls over the page\'s picture', 5000);
    await evaluate(page, `(() => { const o = document.getElementById('overlay'); o.hidden = false; o.classList.add('loading'); return true; })()`);
    await waitFor(page, `${lastBox}.width === 0`, 'the app\'s controls out of the way of the page\'s wait', 5000);
    await evaluate(page, `(() => { const o = document.getElementById('overlay'); o.hidden = true; o.classList.remove('loading'); return true; })()`);
    await waitFor(page, `${lastBox}.width > 0`, 'the app\'s controls back over the picture', 5000);

    // Another film, seen to its end in the app: the player is empty and its place is gone.
    const other = await playFilm(`(f) => String(f.id) !== '5000' && f.ext === 'mp4'`, 0);
    await waitFor(page, `window.__sent.filter((m) => m.type === 'player.load' && m.url).length === 2`, 'the second film handed to the app', 10000);
    const second = (await toApp()).at(-1);
    await say({ type: 'player.state', id: second.id, state: 'playing', position: 60, duration: 120 });
    await sleep(200);
    const mid = await evaluate(page, HERE);
    await say({ type: 'player.state', id: second.id, state: 'idle', reason: 'finished', position: 120 });
    await waitFor(page, `import('./js/state.js').then((m) => !m.state.playing)`, 'the player empty after the film\'s end', 10000);
    const after = await evaluate(page, `import('./js/state.js').then((m) => m.state.resume.has('1:${other}'))`);
    assert(mid.engine === null && mid.resume === 60 && after === false, `the second film: in the app ${JSON.stringify(mid)}, its place kept after the end: ${after}`);
    assert(await evaluate(page, `document.getElementById('video').controls`), 'the page\'s picture is left without WebKit\'s controls after the app\'s are gone');

    // A channel goes over by its HLS address, and leaving it stops the app's player.
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`, { gesture: true });
    await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'the channels');
    await evaluate(page, `document.querySelector('#list .row').click()`, { gesture: true });
    await count('player.load', 3, 'the channel handed to the app');
    const channel = (await sent('player.load')).at(-1);
    const stops = (await sent('player.stop')).length;
    await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
    await waitFor(page, `window.__sent.filter((m) => m.type === 'player.stop').length > ${stops}`, 'the app\'s player stopped when the channel was left', 5000);
    assert(channel.live === true && /\.m3u8$/.test(channel.url) && channel.startAt === 0, `the channel handed to the app: ${JSON.stringify({ ...channel, url: channel.url.replace(/^.*\/live/, '…/live') })}`);

    // Two pictures side by side are two of the app's players: the second
    // channel goes to the app's second slot by its HLS address, the sound
    // is the first picture's until a speaker is pressed and each picture
    // is told which is heard, a channel the app fails on plays in the
    // page's second picture under the app's controls, and the bar's close
    // ends it. The second picture used to be WebKit's beside the app's.
    const handedBefore = (await toApp()).length;
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`, { gesture: true });
    await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'the channels again');
    await evaluate(page, `document.querySelector('#list .row').click()`, { gesture: true });
    await waitFor(page, `window.__sent.filter((m) => m.type === 'player.load' && m.url && m.slot !== 2).length > ${handedBefore}`, 'the channel handed to the app again', 10000);
    const first = (await sent('player.load')).filter((m) => m.url && m.slot !== 2).at(-1);
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const u = await import('./js/secondui.js');
      await u.playSecond(state.rows.filter((r) => r.k === 0)[1]); return true; })()`);
    await waitFor(page, `window.__sent.some((m) => m.type === 'player.load' && m.slot === 2 && m.url)`, 'the second channel handed to the app\'s second slot', 10000);
    const beside = (await sent('player.load')).filter((m) => m.slot === 2).at(-1);
    const heardFrom = () => evaluate(page, `({ first: window.__sent.filter((m) => m.type === 'player.sound' && m.slot === 1).at(-1), second: window.__sent.filter((m) => m.type === 'player.sound' && m.slot === 2).at(-1),
      page: !document.getElementById('video2').paused, bar: getComputedStyle(document.querySelector('#second .second-bar')).display })`);
    await sleep(300);
    const quiet = await heardFrom();
    assert(beside.live === true && /\.m3u8$/.test(beside.url) && quiet.first.on && quiet.first.offered && !quiet.second.on && quiet.second.offered && !quiet.page && quiet.bar === 'none',
      `the second picture in the app: ${JSON.stringify({ live: beside.live, hls: /\.m3u8$/.test(beside.url), ...quiet })}`);
    await say({ type: 'player.command', slot: 2, id: beside.id, what: 'sound' });
    await sleep(300);
    const moved = await heardFrom();
    await say({ type: 'player.command', slot: 1, id: first.id, what: 'sound' });
    await sleep(300);
    const back = await heardFrom();
    assert(!moved.first.on && moved.second.on && back.first.on && !back.second.on, `the sound moved by the speakers: ${JSON.stringify({ moved, back })}`);
    await say({ type: 'player.state', slot: 2, id: beside.id, state: 'idle', reason: 'error', position: 0 });
    await waitFor(page, `window.__sent.some((m) => m.type === 'player.load' && m.slot === 2 && m.page === true) && !document.getElementById('video2').paused && document.getElementById('video2').currentTime > 0`,
      'the second channel in the page\'s own picture under the app\'s controls', 40000);
    const inPage = (await sent('player.load')).filter((m) => m.slot === 2).at(-1);
    await say({ type: 'player.command', slot: 2, id: inPage.id, what: 'close' });
    await waitFor(page, `document.getElementById('second').hidden && window.__sent.filter((m) => m.type === 'player.stop' && m.slot === 2).length > 0`, 'the second picture closed from the app\'s bar', 5000);
    const alone = await heardFrom();
    assert(alone.first.on && !alone.first.offered, `the first picture alone again: ${JSON.stringify(alone.first)}`);
    return { ok: true, detail: 'a film went to the app from 42 s with the picture\'s box; its place (70 s) and shape came from the app; a dialog over the picture was said as a hole; pause, play and picture in picture went to the app; the film it failed on played in the page from 75 s and was not handed over again; a film\'s end emptied the player; a channel went over as HLS and leaving it stopped the app\'s player' };
  } catch (err) {
    return { ok: false, detail: err.message };
  } finally {
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

/**
 * The Android app's own player as the page meets it (js/nativeplayer.js,
 * android/…/NativePlayer.java), in the page of the Android app on a phone
 * or a tablet with the app's side of the port played here: the app says
 * in its greeting that it has a player, a film is handed to it with the
 * picture's box in the window and the screen's pixels to one of the
 * page's, what is on is told to the app from the app's own word of its
 * picture (no event of the page's <video> comes), the notification's
 * pause reaches the app's player, and a film the app fails on is played
 * by the page from where it had got to, under the app's controls, whose
 * presses the page does. Then the television's page: the app gets the
 * picture alone, the remote's seek goes to the app's player, and the bar
 * the page draws for it is said as a hole in the app's view.
 */
export async function androidplayer(page, { target }) {
  const plain = bare(target.url).split('?')[0];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const sent = (type) => evaluate(page, `window.__sent.filter((m) => m.type === ${JSON.stringify(type)})`);
  const say = (message) => evaluate(page, `(window.__say(${JSON.stringify(message)}), true)`);
  const count = (type, n, what) => waitFor(page, `window.__sent.filter((m) => m.type === ${JSON.stringify(type)}).length >= ${n}`, what, 15000);
  try {
    await evaluate(page, `(document.documentElement.dataset.before = '1', true)`);
    await page.call('Page.navigate', { url: `${plain}?app=1` });
    await sleep(1000);
    await waitFor(page, `!document.documentElement.dataset.before && ${CONNECTED}`, 'the connection in the app\'s page');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `(async () => {
      const listeners = [];
      window.__sent = [];
      window.__say = (message) => listeners.forEach((l) => l(message));
      (await import('./js/host.js')).attach({
        postMessage(m) { window.__sent.push(m); },
        onMessage: { addListener: (l) => listeners.push(l) }, onDisconnect: { addListener() {} } });
      const { state } = await import('./js/state.js');
      state.settings = { ...state.settings, resumeEnabled: true };
      window.__say({ type: 'host', v: 1, player: true });
      window.__say({ type: 'cast.state', state: 'disconnected', device: null, devices: -1 });
      return true; })()`);
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
      const film = (await state.lib.ensureFull('movie')).find((f) => String(f.id) === '5000'); playItem(film, { startAt: 42 }); return true; })()`, { gesture: true });
    await count('player.load', 1, 'the film handed to the Android app');
    await waitFor(page, `(() => { const f = window.__sent.filter((m) => m.type === 'player.frame').at(-1), b = document.getElementById('video').getBoundingClientRect();
      return Boolean(f) && Math.abs(f.height - b.height) < 1 && Math.abs(f.width - b.width) < 1; })()`, 'the picture\'s box said to the app', 15000);
    // The box settles as the film's details arrive: the last one said is the picture's.
    await sleep(1200);
    const [load] = await sent('player.load');
    const here = await evaluate(page, `(async () => { const v = document.getElementById('video'), b = v.getBoundingClientRect();
      return { engine: (await import('./js/playing.js')).playback.engineKey, src: v.currentSrc, box: [b.left, b.top, b.width, b.height].map(Math.round), ratio: devicePixelRatio }; })()`);
    const frame = (await sent('player.frame')).at(-1);
    assert(/\/movie\/demo\/demo\/5000\.mp4$/.test(load.url) && load.live === false && load.startAt === 42, `the film handed to the app: ${JSON.stringify({ ...load, url: load.url.replace(/^.*\/movie/, '…/movie') })}`);
    assert(here.engine === null && !here.src, `the page still plays beside the app's player: ${JSON.stringify(here)}`);
    assert(load.controls === true && frame.full === false, `the app's controls asked for, the box not full: ${JSON.stringify({ controls: load.controls, full: frame.full })}`);
    assert([frame.left, frame.top, frame.width, frame.height].map(Math.round).join() === here.box.join() && frame.ratio === here.ratio && Array.isArray(frame.holes),
      `the box in the window said to the app ${JSON.stringify(frame)}, the picture's ${here.box} at ${here.ratio}`);
    // What is on is told from the app's word of its own picture.
    await say({ type: 'player.state', id: load.id, state: 'playing', position: 43, duration: 6000, width: 1280, height: 720 });
    await waitFor(page, `window.__sent.filter((m) => m.type === 'app.now').at(-1)?.playing === true`, 'what plays told to the app');
    const shape = (await sent('app.shape')).at(-1);
    assert(shape && shape.width === 1280 && shape.height === 720, `the picture's shape told to the app: ${JSON.stringify(shape)}`);
    // The sizes the app's player found: the page picks the largest, the viewer another, and a wait or two takes the best down.
    await say({ type: 'player.qualities', id: load.id, list: [{ group: 0, track: 0, width: 1280, height: 720, fps: 25, bitrate: 1 }, { group: 0, track: 2, width: 3840, height: 2160, fps: 25, bitrate: 8 }, { group: 0, track: 1, width: 1920, height: 1080, fps: 50, bitrate: 9 }] });
    await count('player.quality', 1, 'a size asked of the app');
    const pick = (value) => evaluate(page, `(() => { const q = document.getElementById('quality'); q.value = ${JSON.stringify(value)}; q.dispatchEvent(new Event('change', { bubbles: true })); return [...q.options].map((o) => o.text).join(); })()`);
    const sizes = await pick('720p');
    await pick('');
    // Two seeks, which wait too, and then two waits of the connection.
    for (const to of [400, 900]) for (const now of ['loading', 'playing']) await say({ type: 'player.state', id: load.id, state: now, position: to, duration: 6000, width: 1280, height: 720 });
    assert((await sent('player.quality')).length === 3, 'two seeks took the picture down a size');
    await say({ type: 'player.state', id: load.id, state: 'playing', position: 43, duration: 6000, width: 1280, height: 720 });
    for (let i = 0; i < 2; i++) for (const now of ['loading', 'playing']) await say({ type: 'player.state', id: load.id, state: now, position: 43, duration: 6000, width: 1280, height: 720 });
    await count('player.quality', 4, 'a smaller size after two waits');
    const asked = (await sent('player.quality')).map((m) => m.track).join();
    assert(asked === '2,0,2,1' && /2160p,1080p50,720p$/.test(sizes), `the sizes asked of the app: ${asked} of ${sizes}`);
    // The stream's details of the app's own picture, and the app's view cut open over them.
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); state.settings = { ...state.settings, statsEnabled: true };
      (await import('./js/nextepisode.js')).renderStatBadge(); return true; })()`);
    const details = await evaluate(page, `(() => { const b = document.getElementById('statbadge'); return { hidden: b.hidden, text: b.textContent, width: b.getBoundingClientRect().width }; })()`);
    assert(!details.hidden && details.text === '1280×720, ExoPlayer', `the stream's details in the app: ${JSON.stringify(details)}`);
    // Every detail asked for: what the app says with its player's state.
    const facts = (drawn) => say({ type: 'player.state', id: load.id, state: 'playing', position: 43, duration: 6000, width: 1280, height: 720, video: 'video/hevc', audio: 'audio/eac3', dropped: 3, drawn, buffer: 12.4, decoder: 'hardware' });
    await facts(1000);
    await sleep(2000);
    await facts(1100);
    const all = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'), { renderStatBadge } = await import('./js/nextepisode.js'), b = document.getElementById('statbadge');
      state.settings = { ...state.settings, statsDetails: true }; renderStatBadge();
      const lines = [...b.querySelectorAll('b')].map((x) => x.textContent);
      state.settings = { ...state.settings, statsDetails: false }; renderStatBadge(); return lines; })()`);
    assert(all.length === 6 && /ExoPlayer$/.test(all[0]) && /^H\.265, 1280×720, (4[0-9]|50) fps$/.test(all[1]) && all[2] === 'Hardware' && all[3] === 'E-AC-3' && all[4] === '3 / 1,100' && all[5] === '12 s', `every detail in the app: ${JSON.stringify(all)}`);
    await waitFor(page, `window.__sent.filter((m) => m.type === 'player.frame').at(-1).holes.some((h) => Math.abs(h.width - ${details.width}) < 1)`, 'the details said as a hole in the app\'s view', 5000);
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); state.settings = { ...state.settings, statsEnabled: false };
      (await import('./js/nextepisode.js')).renderStatBadge(); return true; })()`);
    // Pause from the notification goes to the app's player, and the app's word of it back to the notification.
    await say({ type: 'app.press', what: 'pause' });
    await count('player.pause', 1, 'the notification\'s pause sent to the app\'s player');
    await say({ type: 'player.state', id: load.id, state: 'paused', position: 50, duration: 6000, width: 1280, height: 720 });
    await waitFor(page, `window.__sent.filter((m) => m.type === 'app.now').at(-1)?.playing === false`, 'the pause told to the app');
    await say({ type: 'app.press', what: 'play' });
    await count('player.play', 1, 'the notification\'s play sent to the app\'s player');
    // A failure: the page plays the film itself, from where the app had got to.
    await say({ type: 'player.state', id: load.id, state: 'idle', reason: 'error', position: 61 });
    await waitFor(page, `document.getElementById('video').currentSrc && document.getElementById('video').currentTime >= 60`, 'the film in the page from the app\'s place', 30000);
    const after = await evaluate(page, `({ at: Math.floor(document.getElementById('video').currentTime), loads: window.__sent.filter((m) => m.type === 'player.load' && m.url).length,
      own: window.__sent.filter((m) => m.type === 'player.load' && m.page === true).at(-1), controls: document.getElementById('video').controls })`);
    assert(after.at >= 60 && after.at < 75 && after.loads === 1 && after.own && !after.controls, `after the app's failure: ${JSON.stringify(after)}`);
    // The app's controls over the page's own picture: their presses are the page's to do.
    await count('player.page', 1, 'the page\'s own picture said to the app\'s controls');
    await say({ type: 'player.command', slot: 1, id: after.own.id, what: 'pause' });
    await waitFor(page, `document.getElementById('video').paused`, 'the controls\' pause done by the page', 5000);
    await say({ type: 'player.command', slot: 1, id: after.own.id, what: 'seek', to: 20 });
    await waitFor(page, `Math.abs(document.getElementById('video').currentTime - 20) < 3`, 'the controls\' seek done by the page', 10000);

    // A live channel that can be wound back, played by the page under the
    // app's controls (the app failed on it): the controls had only the
    // mark of a live channel, with no time line to wind it back on. The
    // page says the length of what the playlist reaches and the picture's
    // place in it, and a seek from the controls is a place in the same.
    process.env.KEPULI_MOCK_LIVE_WINDOW = '300';
    try {
      await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
        playItem((await state.lib.ensureFull('live')).find((c) => c.k === 0)); return true; })()`, { gesture: true });
      await waitFor(page, `window.__sent.filter((m) => m.type === 'player.load' && m.url).at(-1)?.live === true`, 'a live channel handed to the Android app', 15000);
      const channel = (await sent('player.load')).filter((m) => m.url).at(-1);
      await say({ type: 'player.state', id: channel.id, state: 'idle', reason: 'error', position: 0 });
      await waitFor(page, `window.__sent.filter((m) => m.type === 'player.page').at(-1)?.wound === true`, 'the live channel\'s window said to the app\'s controls', 40000);
      const lined = (await sent('player.page')).at(-1);
      assert(lined.duration > 150 && lined.duration < 320 && lined.position > lined.duration - 60, `a live channel listing five minutes was said as ${JSON.stringify(lined)}`);
      await say({ type: 'player.command', slot: 1, id: lined.id, what: 'seek', to: 60 });
      await waitFor(page, `(() => { const m = window.__sent.filter((m) => m.type === 'player.page').at(-1); return m.wound && m.state === 'playing' && m.position > 55 && m.position < 100; })()`, 'the controls\' seek back on a live channel done by the page', 20000);
    } finally {
      delete process.env.KEPULI_MOCK_LIVE_WINDOW;
    }

    // A live channel the app's player played to an end was a clip sent in
    // the broadcast's place: playback was just left, without a word. The
    // page says "No broadcast right now", and hands the address to nobody.
    {
      const before = (await sent('player.load')).filter((m) => m.url).length;
      await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
        playItem((await state.lib.ensureFull('live')).filter((c) => c.k === 0)[1]); return true; })()`, { gesture: true });
      await waitFor(page, `window.__sent.filter((m) => m.type === 'player.load' && m.url).length === ${before + 1}`, 'another live channel handed to the Android app', 15000);
      const clip = (await sent('player.load')).filter((m) => m.url).at(-1);
      assert(clip.live === true, `the channel handed to the app: ${JSON.stringify({ live: clip.live })}`);
      await say({ type: 'player.state', id: clip.id, state: 'playing', position: 2, width: 1280, height: 720 });
      await say({ type: 'player.state', id: clip.id, state: 'idle', reason: 'finished', position: 60 });
      await waitFor(page, `!document.getElementById('overlay').hidden && document.getElementById('overlay-title').textContent === 'No broadcast right now'`, '"No broadcast right now" after the app played the channel\'s clip to its end', 8000);
      await sleep(1500);
      const ended = await evaluate(page, `(async () => ({ loads: window.__sent.filter((m) => m.type === 'player.load' && m.url).length, engine: (await import('./js/playing.js')).playback.engineKey,
        title: document.getElementById('overlay-title').textContent, text: document.getElementById('overlay-text').textContent, shown: !document.getElementById('overlay').hidden }))()`);
      // The page saw no file, only the app's word that the channel ended: it says that.
      assert(ended.loads === before + 1 && ended.engine === null && ended.shown && ended.title === 'No broadcast right now' && /has ended or has not begun yet/.test(ended.text), `after the clip's end: ${JSON.stringify(ended)}`);
    }

    // A recording of the channel the app's player has, on an account that
    // allows one connection: the page's player takes the channel as the
    // recording starts, and the two read one connection. The recorder took
    // a second one before, and the app's picture stood still until its
    // player gave up. On an account that allows two the app keeps it.
    {
      const record = async (nth, connections) => {
        const loads = (await sent('player.load')).filter((m) => m.url).length;
        await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
          state.settings = { ...state.settings, recordingEnabled: true }; state.account = { ...state.account, maxConnections: ${connections} };
          await chrome.storage.local.remove('recordings');
          playItem((await state.lib.ensureFull('live')).filter((c) => c.k === 0)[${nth}]); return true; })()`, { gesture: true });
        await waitFor(page, `window.__sent.filter((m) => m.type === 'player.load' && m.url).length === ${loads + 1}`, 'a channel to record handed to the Android app', 15000);
        const load = (await sent('player.load')).filter((m) => m.url).at(-1);
        await say({ type: 'player.state', id: load.id, state: 'playing', position: 2, width: 1280, height: 720 });
        // Counted from here: taking the channel from the page's player before it says its own stop.
        const stops = (await sent('player.stop')).length;
        await evaluate(page, `(document.getElementById('btn-record').click(), true)`, { gesture: true });
        await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings?.[0]?.bytes > 100000)`, 'the recording to grow', 40000);
        const now = await evaluate(page, `(async () => ({ engine: (await import('./js/playing.js')).playback.engineKey, running: !document.getElementById('video').paused && document.getElementById('video').currentTime > 0,
          stops: window.__sent.filter((m) => m.type === 'player.stop').length, own: window.__sent.filter((m) => m.type === 'player.load').at(-1)?.page === true }))()`);
        await evaluate(page, `(document.getElementById('btn-record').click(), true)`, { gesture: true });
        await waitFor(page, `chrome.storage.local.get('recordings').then((d) => d.recordings?.[0]?.state === 'done')`, 'the recording saved', 20000);
        return { ...now, stops: now.stops - stops };
      };
      const one = await record(2, 1);
      assert(one.engine && one.own && one.stops >= 1, `recording on one connection, the page did not take the channel: ${JSON.stringify(one)}`);
      await waitFor(page, `!document.getElementById('video').paused && document.getElementById('video').currentTime > 1`, 'the page playing the recorded channel', 20000).catch(() => {});
      const two = await record(3, 2);
      assert(two.engine === null && !two.own && two.stops === 0, `recording on an account with two connections took the channel from the app: ${JSON.stringify(two)}`);
      await evaluate(page, `chrome.storage.local.remove('recordings')`);
    }

    // A film in Matroska is the app's too: its player reads the container
    // itself, and the page's own filled a television's memory with one.
    const matroska = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playItem } = await import('./js/playing.js');
      const film = (state.lib.full.movie || state.rows).find((x) => x.k === 1 && x.ext === 'mkv'); if (film) playItem(film); return Boolean(film); })()`);
    assert(matroska, 'no film in Matroska in the mock\'s list');
    await waitFor(page, `/\\.mkv$/.test(window.__sent.filter((m) => m.type === 'player.load' && m.url).at(-1)?.url || '')`, 'a Matroska film handed to the Android app', 15000);

    // The archive too: the page's own player is what a television must
    // not be left with, and Media3 reads the archive's MPEG-TS.
    const archive = await evaluate(page, `(async () => { const { state } = await import('./js/state.js'); const { playCatchup } = await import('./js/recordingsui.js');
      const { XtreamApi } = await import('./js/api.js');
      const channel = (await new XtreamApi(state.config).streams('live')).find((x) => x.archive > 0);
      if (channel) playCatchup(channel, { start: Date.now() - 50 * 60000, stop: Date.now() - 20 * 60000, title: 'Earlier' }); return Boolean(channel); })()`);
    assert(archive, 'no channel with an archive in the mock\'s list');
    await waitFor(page, `/timeshift/.test(window.__sent.filter((m) => m.type === 'player.load' && m.url).at(-1)?.url || '')`, 'a programme from the archive handed to the Android app', 15000);

    // A television: the same player with the picture alone, driven by the remote through the page.
    await evaluate(page, `(document.documentElement.dataset.before = '1', true)`);
    await page.call('Page.navigate', { url: `${plain}?tv=1#/movie` });
    await sleep(1000);
    await waitFor(page, `!document.documentElement.dataset.before && location.search === '?tv=1' && ${CONNECTED}`, 'the connection in the television\'s page');
    await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
    await evaluate(page, `(async () => {
      const listeners = [];
      window.__sent = [];
      window.__say = (message) => listeners.forEach((l) => l(message));
      (await import('./js/host.js')).attach({
        postMessage(m) { window.__sent.push(m); },
        onMessage: { addListener: (l) => listeners.push(l) }, onDisconnect: { addListener() {} } });
      window.__say({ type: 'host', v: 1, player: true });
      return true; })()`);
    // The film is started from its row and taken to full screen with OK,
    // as a remote does both: a windowed Chrome grants the page's full
    // screen to a key it saw pressed, and refused the request made for
    // it from here ("not granted", CI's full run).
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 1`, 'the television\'s film rows');
    await evaluate(page, `(async () => { const { state } = await import('./js/state.js');
      const at = state.rows.findIndex((r) => (r.ext || r.container) === 'mp4'); document.querySelectorAll('#list .row')[at].click(); return at; })()`, { gesture: true });
    await count('player.load', 1, 'the film handed to the television\'s app');
    const tv = (await sent('player.load')).at(-1);
    assert(tv.controls === false && /\.mp4$/.test(tv.url), `the television's app gets the picture alone: ${JSON.stringify({ controls: tv.controls })}`);
    await say({ type: 'player.state', id: tv.id, state: 'playing', position: 10, duration: 120, width: 1280, height: 720 });
    // The picture is said to be full screen without asking the browser for
    // it: in CI's full run its windowed Chrome refuses this scenario's
    // request ("not granted", with the page focused, in sight and nothing
    // open; alone it grants it), and the remote's own way into full screen
    // is the remote scenario's. What is looked at here is what the remote
    // does with the app's player once the picture fills the screen.
    await evaluate(page, `(() => { const wrap = document.getElementById('videowrap');
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => wrap });
      document.dispatchEvent(new Event('fullscreenchange')); wrap.focus(); return true; })()`);
    for (let i = 0; i < 3; i++) { await pressKey(page, 'ArrowRight', 'ArrowRight', 39); await sleep(150); }
    await waitFor(page, `(() => { const f = window.__sent.filter((m) => m.type === 'player.frame').at(-1); return Boolean(f) && f.full === true && f.holes.length > 0; })()`, 'the seek\'s bar said as a hole in the app\'s view', 5000);
    await count('player.seek', 1, 'the remote\'s seek sent to the app\'s player');
    const sought = (await sent('player.seek')).at(-1);
    const untouched = await evaluate(page, `!document.getElementById('video').currentSrc`);
    assert(sought.to > 20 && sought.to < 119 && untouched, `the remote's seek: ${JSON.stringify({ to: sought.to, untouched })}`);
    return { ok: true, detail: `the television's app got the picture alone and the remote's seek to ${Math.round(sought.to)} s, with its bar a hole in the app's view; a film handed to the Android app from 42 s with its box in the window (${here.box.join(', ')} at ${here.ratio}); what is on, its shape and a pause told from the app's own word; after a failure the page played on from ${after.at} s` };
  } finally {
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(800);
  }
}
