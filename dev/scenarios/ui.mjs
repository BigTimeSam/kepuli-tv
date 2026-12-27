// Scenarios of dev/playcheck.mjs: the page itself: touch, keys, layout, accessibility, speed.
// Run by name, `node dev/playcheck.mjs <name>`; what each one is for is said
// over it, and in the list at the top of dev/playcheck.mjs.

import { decodePng, MOCK_PORT, USER, PASS, session, sleep, evaluate, waitFor, DEVTOOLS_PORT, ACTIVE_GROUP, CONNECTED, FRAME_BOUND, PLAYING, axHeadings, bare, click, clickFirstChannel, clickFirstEpisode, errorsSeen, failureAfterClick, freshPlayer, mouseClick, openLiveList, playEpisode, playEpisodeRow, playFirstChannel, pressKey, watchErrors } from './shared.mjs';

/** What assistive technology is told: roles, names, the cursor, the tabs. */
export async function a11y(page) {
  await openLiveList(page, 2);
  await evaluate(page, `document.getElementById('list').focus()`);
  await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
  await sleep(300);
  const st = await evaluate(page, `(() => {
    const list = document.getElementById('list');
    const groups = document.getElementById('groups');
    const selected = list.querySelector('.row.selected');
    const tabs = [...document.querySelectorAll('#tabs [role="tab"]')];
    const iconButtons = [...document.querySelectorAll('button[data-i18n-title]')].filter((b) => !/\\p{L}/u.test(b.textContent));
    const rows = [...groups.children];
    const cursor = groups.querySelector('.group.cursor');
    return {
      listRole: list.getAttribute('role'), listName: list.getAttribute('aria-label'),
      pointsAtCursor: Boolean(selected) && list.getAttribute('aria-activedescendant') === selected.id && selected.getAttribute('role') === 'option' && selected.getAttribute('aria-selected') === 'true',
      cursorMark: selected ? getComputedStyle(selected).boxShadow !== 'none' : false,
      tablist: document.getElementById('tabs').getAttribute('role'),
      selectedTabs: tabs.filter((b) => b.getAttribute('aria-selected') === 'true').map((b) => b.dataset.tab),
      // A tab strip is one stop in the tab order, and its panel takes its name.
      tabStops: tabs.filter((b) => b.tabIndex === 0).map((b) => b.dataset.tab),
      panelNamedBy: document.getElementById('listcol').getAttribute('aria-labelledby'),
      toastRole: !document.getElementById('toast-live').hidden && document.getElementById('toast-live').getAttribute('role'),
      unnamedIcons: iconButtons.filter((b) => !b.getAttribute('aria-label')).map((b) => b.id || b.className),
      // The sidebar is a listbox of options, not a list of tabbable items.
      groupsRole: groups.getAttribute('role'), groupsTabbable: groups.tabIndex === 0,
      optionRoles: [...new Set(rows.map((r) => r.getAttribute('role')))],
      rowsTabbable: rows.filter((r) => r.tabIndex >= 0).length,
      pointsAtGroup: Boolean(cursor) && groups.getAttribute('aria-activedescendant') === cursor.id,
      target: rows[2] ? rows[2].textContent.trim().replace(/\\s*\\d+$/, '') : null,
      at: rows.indexOf(cursor),
    }; })()`);
  // A sidebar group by keyboard: one Tab into the listbox, the arrows to the
  // row, Enter to choose it.
  await evaluate(page, `document.getElementById('groups').focus()`);
  for (let i = st.at; i < 2; i++) await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
  for (let i = st.at; i > 2; i--) await pressKey(page, 'ArrowUp', 'ArrowUp', 38);
  await sleep(200);
  await pressKey(page, 'Enter', 'Enter', 13);
  await sleep(800);
  const chosen = await evaluate(page, ACTIVE_GROUP);
  const aid = await a11yWays(page);
  const ok = aid.ok && st.listRole === 'listbox' && Boolean(st.listName) && st.pointsAtCursor && st.cursorMark
    && st.tablist === 'tablist' && st.selectedTabs.length === 1 && st.selectedTabs[0] === 'live'
    && st.tabStops.length === 1 && st.tabStops[0] === 'live' && st.panelNamedBy === 'tab-live'
    && st.toastRole === 'status' && st.unnamedIcons.length === 0
    && st.groupsRole === 'listbox' && st.groupsTabbable && st.optionRoles.join() === 'option'
    && st.rowsTabbable === 0 && st.pointsAtGroup && chosen === st.target;
  const base = `list ${st.listRole}/${st.listName}, cursor ${st.pointsAtCursor ? 'announced' : 'not announced'} and ${st.cursorMark ? 'marked' : 'unmarked'}, tabs ${st.tablist} selected ${st.selectedTabs.join(',')} with ${st.tabStops.length} stop naming ${st.panelNamedBy}, sidebar ${st.groupsRole} of ${st.optionRoles.join('/')} with ${st.rowsTabbable} tabbable rows, toast ${st.toastRole}, unnamed icon buttons ${st.unnamedIcons.length}, group by keyboard: "${st.target}" → "${chosen}"`;
  if (!ok) return { ok, detail: `${base}; ${aid.detail}` };
  return { ok: true, detail: `${base}; ${aid.detail}; ${await a11yNames(page)}; ${await a11yLooks(page)}` };
}

/** The role and name Chrome's accessibility tree gives the first element a selector finds. */
async function axNode(page, selector) {
  const { result } = await page.call('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` });
  if (!result.objectId) return null;
  const { nodes } = await page.call('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
  const node = nodes.find((n) => !n.ignored) || nodes[0];
  return node ? { role: node.role?.value, name: node.name?.value ?? '' } : null;
}

// In the page: the contrast of a colour against the ground it stands on,
// the element's opacity and translucent grounds composited over the first
// opaque background up the tree.
const CONTRAST_JS = String.raw`
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; };
  const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3])).concat(1);
  const ground = (node) => {
    const layers = [];
    for (let n = node; n && n.nodeType === 1; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] >= 1) break;
    }
    let g = rgba(getComputedStyle(document.body).backgroundColor);
    for (const layer of layers.reverse()) g = over(layer, g);
    return g;
  };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return Math.round((x + 0.05) / (y + 0.05) * 100) / 100; };
  const textContrast = (node, colour = getComputedStyle(node).color) => {
    const g = ground(node);
    let o = 1;
    for (let n = node; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    const c = rgba(colour);
    return ratio(over([c[0], c[1], c[2], c[3] * o], g), g);
  };`;

const HIT_TARGETS = ['#list .row .row-star', '#groups button.group-star', '.chip-star', '#list .row .row-more'];

/**
 * The a11y scenario's names, after the product audit: options named by
 * their row rather than the star in it, Settings' password and radio
 * group, the subtitle look button, and the playing row as aria-current.
 * Leaves a channel playing.
 */
async function a11yNames(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await page.call('Accessibility.enable');

  const row = await axNode(page, '#list .row');
  const group = await axNode(page, '#groups .group:has(button.group-star)');
  const texts = await evaluate(page, `({ row: document.querySelector('#list .row .row-name').textContent,
    group: document.querySelector('#groups .group:has(button.group-star) .group-name').textContent,
    star: document.querySelector('#list .row .row-star').title })`);
  assert(row?.role === 'option' && row.name.startsWith(texts.row) && !row.name.includes(texts.star),
    `a list row is the ${row?.role} "${row?.name}", not named by "${texts.row}" first and without "${texts.star}"`);
  assert(group?.role === 'option' && group.name.startsWith(texts.group) && !group.name.includes(texts.star),
    `a sidebar row is the ${group?.role} "${group?.name}", not named by "${texts.group}" first and without "${texts.star}"`);

  // "Aa" is no name; and the fields whose placeholder is the only word
  // they show have one of their own.
  const named = await evaluate(page, `(() => { const b = document.getElementById('btn-sublook');
    return { sublook: b.getAttribute('aria-label') || '', title: b.title,
      bare: ['search', 'category-filter', 'programme-query'].filter((id) => !(document.getElementById(id).getAttribute('aria-label') || '').trim()) }; })()`);
  assert(named.sublook && named.sublook === named.title, `the subtitle look button is named "${named.sublook}"`);
  assert(!named.bare.length, `fields named by their placeholder alone: ${named.bare.join(', ')}`);

  await evaluate(page, `document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'settings');
  await sleep(300);
  const password = await axNode(page, '#f-password');
  const radios = await axNode(page, '#setup .radios');
  const words = await evaluate(page, `({ password: document.querySelector('[data-i18n="setup.password"]').textContent, source: document.querySelector('[data-i18n="setup.source"]').textContent })`);
  await evaluate(page, `document.getElementById('f-done').click()`);
  await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
  assert(password?.name === words.password, `the password field is named "${password?.name}", not "${words.password}"`);
  assert(radios?.role === 'radiogroup' && radios.name === words.source, `the connection choice is a ${radios?.role} named "${radios?.name}"`);

  await playFirstChannel(page);
  const current = await evaluate(page, `(() => { const rows = [...document.querySelectorAll('#list .row')];
    return { current: rows.filter((r) => r.getAttribute('aria-current') === 'true').map((r) => r.classList.contains('playing')), playing: rows.filter((r) => r.classList.contains('playing')).length }; })()`);
  assert(current.playing === 1 && current.current.length === 1 && current.current[0], `aria-current: ${JSON.stringify(current)}`);
  return `rows named "${row.name}" and "${group.name}", password "${password.name}", ${radios.role} "${radios.name}", sublook "${named.sublook}", aria-current on the playing row`;
}

/**
 * The a11y scenario's looks, after the product audit: text contrast in
 * both themes, one focus ring of 3:1 on every kind of control, hit areas of
 * 24 px, and the marks forced colours keep. Expects a channel playing.
 */
async function a11yLooks(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  // A key first, so that focus() afterwards counts as the keyboard's and
  // draws the ring :focus-visible draws.
  await pressKey(page, 'Shift', 'ShiftLeft', 16);
  const measures = [];
  for (const theme of ['dark', 'light']) {
    measures.push(await evaluate(page, `(async () => { ${CONTRAST_JS}
      const root = document.documentElement; const before = root.dataset.theme; root.dataset.theme = ${JSON.stringify(theme)};
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const out = { theme: ${JSON.stringify(theme)}, text: {}, rings: {} };
      const counts = [...document.querySelectorAll('.chip .n')];
      if (counts.length) out.text.chipCount = Math.min(...counts.map((n) => textContrast(n)));
      const active = document.querySelector('#groups .group.active .group-count');
      if (active) out.text.activeGroupCount = textContrast(active);
      for (const id of ['search', 'category-filter']) {
        const f = document.getElementById(id);
        out.text['placeholder ' + id] = textContrast(f, getComputedStyle(f, '::placeholder').color);
      }
      for (const sel of ['#tab-live', '#btn-help', '#btn-settings', '#search', '#category-filter', '.chip-main', '#btn-guide', '#btn-countries']) {
        const node = document.querySelector(sel);
        if (!node || !node.getClientRects().length) continue;
        node.focus();
        const cs = getComputedStyle(node);
        // The ring stands on what lies around the control: its parent's
        // ground, or for a chip's name, around the whole chip (the ring
        // clears the chip's border).
        const around = (node.closest('.chip') || node).parentElement;
        out.rings[sel] = cs.outlineStyle === 'solid' && parseFloat(cs.outlineWidth) >= 2
          ? ratio(rgba(cs.outlineColor), ground(around)) : cs.outlineStyle + ' ' + cs.outlineWidth;
      }
      document.activeElement.blur();
      root.dataset.theme = before;
      return out; })()`));
  }
  for (const m of measures) {
    for (const [what, value] of Object.entries(m.text)) assert(value >= 4.5, `${m.theme} theme: ${what} at ${value}:1`);
    for (const [what, value] of Object.entries(m.rings)) assert(typeof value === 'number' && value >= 3, `${m.theme} theme: the focus ring of ${what} is ${value}`);
  }

  // A 24 px square around each star and the row's menu reaches the
  // button (its edges, and its corners inside the 5 px rounding hit
  // testing follows), and no topic chip is lower than that.
  const hits = await evaluate(page, `(() => {
    const out = {};
    for (const sel of ${JSON.stringify(HIT_TARGETS)}) {
      const b = document.querySelector(sel);
      if (!b) { out[sel] = 'missing'; continue; }
      b.scrollIntoView({ block: 'nearest' });
      const r = b.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const missed = [];
      for (const [dx, dy] of [[0, 0], [-11.5, 0], [11.5, 0], [0, -11.5], [0, 11.5], [-10, -10], [10, -10], [-10, 10], [10, 10]]) {
        const hit = document.elementFromPoint(cx + dx, cy + dy);
        if (!hit || !b.contains(hit)) missed.push(dx + ',' + dy + ' ' + (hit ? hit.className || hit.tagName : 'nothing'));
      }
      out[sel] = missed.length ? missed.join('; ') : 0;
    }
    out.chip = Math.min(...[...document.querySelectorAll('.chip-main')].map((c) => c.getBoundingClientRect().height));
    return out; })()`);
  for (const sel of HIT_TARGETS) assert(hits[sel] === 0, `the 24 px square around ${sel} misses at ${hits[sel]}`);
  assert(hits.chip >= 23.9, `a topic chip is ${hits.chip} px high`);

  // Forced colours drop fills and shadows: each "you are here" must be an
  // outline or a border, which they keep.
  await evaluate(page, `document.getElementById('list').focus()`);
  await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
  await sleep(200);
  await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  let forced;
  try {
    await sleep(200);
    forced = await evaluate(page, `(() => {
      const outline = (sel) => { const n = document.querySelector(sel); if (!n) return 'missing'; const cs = getComputedStyle(n); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2; };
      const edge = (sel) => { const n = document.querySelector(sel); return n ? parseFloat(getComputedStyle(n).borderLeftWidth) >= 3 : 'missing'; };
      return { tab: outline('#tabs [aria-selected="true"]'), group: outline('#groups .group.active'),
        chip: document.querySelector('.chip.active') ? outline('.chip.active') : true,
        cursor: outline('#list .row.selected:not(.playing)'), playing: edge('#list .row.playing') }; })()`);
  } finally {
    await page.call('Emulation.setEmulatedMedia', { features: [] });
  }
  const lost = Object.entries(forced).filter(([, v]) => v !== true).map(([k, v]) => `${k} ${v}`);
  assert(!lost.length, `under forced colours these marks are gone: ${lost.join(', ')}`);
  const fmt = (o) => Object.entries(o).map(([k, v]) => `${k.replace(/^#/, '')} ${v}`).join(', ');
  return measures.map((m) => `${m.theme}: text ${fmt(m.text)}; rings ${fmt(m.rings)}`).join('; ')
    + `; 24 px hit areas, chips ${hits.chip.toFixed(1)} px high; forced colours keep ${Object.keys(forced).join(', ')}`;
}

/**
 * A phone's width (390 px) and the narrow layout's widest (600 px), in
 * German, whose day names are among the longest: Settings' sections are
 * drawn above Save, as they come before it in the focus order (the top
 * bar's ordering once moved them under it); the guide's days have the bar's
 * whole width rather than a third of it, which clipped "gestern" to "ge",
 * and the programme search is one row until it is used.
 */
export async function phone(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => chrome.storage.local.set({ settings: { ...settings, lang: 'de' }, ui: { tab: 'live' } }))`);
  await page.call('Page.reload');
  await sleep(1000);
  await waitFor(page, `${CONNECTED} && document.documentElement.lang.startsWith('de')`, 'the player in German');
  const seen = [];
  for (const width of [390, 600]) {
    await page.call('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await sleep(300);
    const setup = await evaluate(page, `(() => { const top = (id) => document.getElementById(id).getBoundingClientRect();
      return { tabs: top('setup-tabs').bottom, panel: top('panel-connection').top, save: top('f-save').top }; })()`);
    await evaluate(page, `document.getElementById('f-done').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
    assert(setup.tabs <= setup.panel && setup.tabs <= setup.save, `${width} px: Settings' sections end at ${setup.tabs}, the section begins at ${setup.panel} and Save at ${setup.save}`);

    await evaluate(page, `document.getElementById('btn-guide').click()`);
    await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelector('#epg-days .epg-day.active')`, 'the guide');
    await sleep(500);
    const guide = await evaluate(page, `(() => { const box = (n) => n.getBoundingClientRect();
      // The days' line is the older days' menu and the strip beside it
      // (css/last.css): together they take the bar, and today is whole
      // in the strip.
      const bar = box(document.querySelector('.epg-bar')), line = box(document.querySelector('.epg-daybar')), days = box(document.getElementById('epg-days')), today = box(document.querySelector('#epg-days .epg-day.active'));
      return { bar: Math.round(bar.width), days: Math.round(line.width), today: today.left >= days.left - 0.5 && today.right <= days.right + 0.5,
        form: Math.round(document.getElementById('programme-form').getBoundingClientRect().height),
        page: document.documentElement.scrollWidth <= innerWidth }; })()`);
    await evaluate(page, `document.getElementById('epg-close').click()`);
    await waitFor(page, `!document.getElementById('main').classList.contains('guide')`, 'the guide closed');
    assert(guide.days >= guide.bar - 24 && guide.today && guide.page, `${width} px: the days take ${guide.days} of the bar's ${guide.bar} px, today ${guide.today ? 'shown whole' : 'clipped'}, the page ${guide.page ? 'fits' : 'overflows'}`);
    assert(guide.form <= 56, `${width} px: the programme search takes ${guide.form} px before it is used`);
    seen.push(`${width} px: sections above Save, days ${guide.days}/${guide.bar} px, search ${guide.form} px`);
  }
  // A tab or a section chosen with no focus on it, as a finger chooses on
  // an iPhone, is brought into its strip whole and clear of the strip's
  // arrow: History stayed under the arrow, and Settings' last section
  // read "Kon" at the dialog's edge.
  await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  const INSIDE = (strip, tab) => `(() => { const s = document.getElementById('${strip}'), t = document.getElementById('${tab}').getBoundingClientRect(), b = s.getBoundingClientRect();
    const arrows = [...s.parentElement.querySelectorAll(':scope > .side-scroll-arrow')].filter((a) => !a.hidden).map((a) => a.getBoundingClientRect());
    return { scrolls: s.scrollWidth > s.clientWidth + 1, whole: t.left >= b.left - 0.5 && t.right <= b.right + 0.5, clear: arrows.every((a) => t.right <= a.left || t.left >= a.right), arrows: arrows.length }; })()`;
  await evaluate(page, `(document.activeElement.blur(), document.getElementById('tab-recent').click())`);
  await sleep(500);
  const history = await evaluate(page, INSIDE('tabs', 'tab-recent'));
  assert(history.scrolls && history.whole && history.clear, `390 px, History chosen without the focus: ${JSON.stringify(history)}`);
  await evaluate(page, `document.getElementById('tab-live').click()`);
  await evaluate(page, `document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'settings');
  await sleep(300);
  const first = await evaluate(page, INSIDE('setup-tabs', 'tab-connection'));
  await evaluate(page, `(document.activeElement.blur(), document.getElementById('tab-account').click())`);
  await sleep(500);
  const section = await evaluate(page, INSIDE('setup-tabs', 'tab-account'));
  await evaluate(page, `document.getElementById('f-done').click()`);
  await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
  assert(first.arrows === 1 && section.scrolls && section.whole && section.clear, `390 px, Settings' last section chosen without the focus: ${JSON.stringify(section)}, the arrows at the start ${first.arrows}`);
  // The logo leads to the start page there too: it lives in the player's
  // pane, which one pane showed only while something played, so the logo
  // led back to the list it was pressed over.
  const LOOK = `(() => { const shown = (node) => Boolean(node) && node.getClientRects().length > 0;
    return { home: shown(document.querySelector('#overlay.idle')), list: shown(document.getElementById('list')), nav: shown(document.querySelector('.compact-nav')),
      player: document.getElementById('compact-player').getAttribute('aria-pressed') === 'true' && !document.getElementById('compact-player').disabled }; })()`;
  const before = await evaluate(page, LOOK);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(800);
  const start = await evaluate(page, LOOK);
  await evaluate(page, `document.getElementById('compact-browse').click()`);
  await sleep(300);
  const back = await evaluate(page, LOOK);
  assert(before.list && !before.home && !before.nav && start.home && !start.list && start.nav && start.player && back.list && !back.home && !back.nav,
    `390 px, the logo with nothing playing: before ${JSON.stringify(before)}, after ${JSON.stringify(start)}, Browse ${JSON.stringify(back)}`);
  // From another tab as well: the way to the channels asked for the list
  // again, and the logo showed the channels' list.
  await evaluate(page, `document.getElementById('tab-movie').click()`);
  await sleep(500);
  await evaluate(page, `document.getElementById('btn-home').click()`, { gesture: true });
  await sleep(800);
  const films = await evaluate(page, `({ look: ${LOOK}, tab: document.querySelector('#tabs .active').id })`);
  await evaluate(page, `document.getElementById('compact-browse').click()`);
  assert(films.tab === 'tab-live' && films.look.home && !films.look.list && films.look.nav && films.look.player, `390 px, the logo pressed over the films: ${JSON.stringify(films)}`);
  seen.push('History and Settings\' last section in sight when chosen without the focus; the logo shows the start page with the way back to the list, from the films too');
  return { ok: true, detail: seen.join('; ') };
}

/**
 * Everything that can outgrow a phone's screen scrolls under a finger. In
 * Orion on an iPhone the topics of Filter channels did not: the fold grew
 * past the screen and nothing scrolled it. On a short screen (390 x 470)
 * with touch, the topics scroll inside the fold with "Show only
 * favourites" still on screen and the list not moved, and Settings'
 * section scrolls too.
 */
export async function phonescroll(page) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs touch emulation, which the Marionette driver does not offer' };
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `document.getElementById('tab-live').click()`);
  await waitFor(page, `document.querySelector('#group-select option[value="Finland"]')`, 'the channels');
  // The menu is the sidebar in another shape: it says a group as the
  // sidebar does, in Finnish here so that the countries have labels of
  // their own, and keeps the choice by the provider's name. It said the
  // provider's name and chose by the label once, and stood empty.
  const menu = await evaluate(page, `Promise.all([import('./js/state.js'), import('./js/i18n.js')]).then(async ([{ state }, i18n]) => {
    const had = i18n.language();
    await i18n.setLanguage('fi'); state.lib.relabel?.(); document.getElementById('tab-live').click();
    await new Promise((r) => setTimeout(r, 500));
    const options = [...document.querySelectorAll('#group-select option')].filter((o) => o.value);
    const out = { wrong: options.filter((o) => !state.lib.group('live', o.value) || o.textContent !== state.lib.label('live', o.value)).map((o) => o.value + '=' + o.textContent),
      named: options.filter((o) => o.textContent !== o.value).length, chosen: document.getElementById('group-select').selectedIndex };
    // An adult group says its age mark in the menu as on its sidebar row.
    const groups = state.lib.groups.live;
    groups.push({ name: 'FOR ADULTS', cats: [{ id: 'adults-test', name: 'FOR ADULTS', sub: null }] });
    state.lib.labels = {};
    document.getElementById('tab-live').click();
    await new Promise((r) => setTimeout(r, 500));
    out.adult = [...document.querySelectorAll('#group-select option')].find((o) => o.value === 'FOR ADULTS')?.textContent ?? null;
    groups.pop(); state.lib.labels = {};
    await i18n.setLanguage(had); document.getElementById('tab-live').click();
    return out; })`);
  assert(!menu.wrong.length && menu.named > 3 && menu.chosen >= 0 && menu.adult === 'Aikuisviihde K18', `the menu's groups: ${JSON.stringify(menu)}`);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 470, deviceScaleFactor: 1, mobile: true });
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const swipe = async (selector) => {
    const box = await evaluate(page, `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height * 0.8) }; })()`);
    await page.call('Input.synthesizeScrollGesture', { x: box.x, y: box.y, yDistance: -120, gestureSourceType: 'touch', speed: 600 });
    await sleep(400);
  };
  try {
    await evaluate(page, `(() => { const s = document.getElementById('group-select'); s.value = 'Finland'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 0 && document.querySelectorAll('#subcats .chip').length > 3`, 'Finland\'s topics');
    await evaluate(page, `document.getElementById('channel-filters').open = true`);
    await sleep(400);
    const fold = () => evaluate(page, `(() => { const bar = document.getElementById('subcats'); const foot = document.querySelector('#channel-filters .media-filter-footer').getBoundingClientRect();
      return { overflow: getComputedStyle(bar).overflowY, more: bar.scrollHeight - bar.clientHeight, top: bar.scrollTop, foot: Math.round(foot.bottom), screen: innerHeight,
        list: document.getElementById('list').scrollTop }; })()`);
    const before = await fold();
    assert(before.overflow === 'auto' && before.more > 0 && before.foot <= before.screen, `the topics in the fold on a short screen: ${JSON.stringify(before)}`);
    await swipe('#subcats');
    let after = await fold();
    // Headless Chrome (CI) may not carry a synthesized swipe through to the
    // page: the topics are then scrolled as a finger's scroll would leave
    // them, which still says that they scroll and the list does not.
    const bySwipe = after.top > 0;
    if (!bySwipe) {
      await evaluate(page, `document.getElementById('subcats').scrollBy(0, 40)`);
      await sleep(200);
      after = await fold();
    }
    const action = await evaluate(page, `getComputedStyle(document.getElementById('subcats')).touchAction`);
    assert(after.top > 0 && after.list === before.list && action !== 'none', `the topics scrolled: ${JSON.stringify({ before, after, action, bySwipe })}`);
    await evaluate(page, `document.getElementById('channel-filters').open = false`);

    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await sleep(400);
    const panel = `[...document.querySelectorAll('#setup .setup-panel')].find((p) => p.getClientRects().length)`;
    const settings = await evaluate(page, `(() => { const p = ${panel}; p.id ||= 'shown-panel'; return { id: p.id, more: p.scrollHeight - p.clientHeight }; })()`);
    await swipe(`#${settings.id}`);
    let moved = await evaluate(page, `document.getElementById(${JSON.stringify(settings.id)}).scrollTop`);
    if (!moved && settings.more > 0) moved = await evaluate(page, `(() => { const p = document.getElementById(${JSON.stringify(settings.id)}); p.scrollBy(0, 40); return p.scrollTop; })()`);
    await evaluate(page, `document.getElementById('f-done').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
    assert(settings.more <= 0 || moved > 0, `Settings' section does not scroll by touch: ${JSON.stringify({ settings, moved })}`);
    return { ok: true, detail: `topics scrolled ${after.top} px inside the fold${bySwipe ? ' by a swipe' : ''}, "Show only favourites" on screen, the list unmoved; Settings' section ${settings.more > 0 ? `scrolled ${moved} px` : 'fits'}` };
  } finally {
    await page.call('Emulation.setTouchEmulationEnabled', { enabled: false });
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
  }
}

/**
 * A menu's button closes the menu it opened. On the iPhone a tap leaves the
 * button unfocused: the focus left the menu for nothing, the menu closed on
 * that, and the tap's click opened it again, so the button never closed it
 * (Orion). Here the tap is the focus going to nothing and then the click:
 * the player's menu and the top bar's (at a tablet's 905 px) both close,
 * and a Tab out of each still does.
 */
export async function menutap(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const seen = [];
  // The player's menu is there with nothing playing only when it has the
  // recordings to show: shown here, as nothing plays.
  const recordings = await evaluate(page, `(() => { const item = document.getElementById('btn-recordings-menu'); const was = item.hidden; item.hidden = false; return was; })()`);
  for (const [button, pop, width] of [['btn-more', 'more-pop', 1280], ['btn-topmenu', 'topmenu-pop', 905]]) {
    await page.call('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    const open = () => evaluate(page, `!document.getElementById(${JSON.stringify(pop)}).hidden`);
    await evaluate(page, `document.getElementById(${JSON.stringify(button)}).click()`);
    await sleep(200);
    assert(await open(), `${button} did not open its menu`);
    // The tap: the focus leaves the menu for nothing, then the click.
    await evaluate(page, `(() => { document.querySelector('#${pop} [role="menuitem"]:not([hidden])')?.focus(); document.activeElement?.blur(); document.getElementById(${JSON.stringify(button)}).click(); })()`);
    await sleep(200);
    const afterTap = await open();
    // A Tab out still closes it.
    await evaluate(page, `document.getElementById(${JSON.stringify(button)}).click()`);
    await sleep(200);
    await evaluate(page, `(() => { document.querySelector('#${pop} [role="menuitem"]:not([hidden])')?.focus(); document.getElementById('search').focus(); })()`);
    await sleep(200);
    const afterTab = await open();
    // What stood in the Tab's way, for a failure seen only in CI's Chrome.
    const where = afterTab ? await evaluate(page, `({ focus: document.activeElement?.id || document.activeElement?.tagName, hasFocus: document.hasFocus(), hidden: document.hidden,
      search: (() => { const s = document.getElementById('search'); return s ? { shown: s.getClientRects().length > 0, inert: Boolean(s.closest('[inert]')), disabled: s.disabled } : null; })(),
      dialogs: [...document.querySelectorAll('dialog[open]')].map((d) => d.id) })`) : null;
    if (where) where.targets = await page.call('Target.getTargets').then((r) => r.targetInfos.map((t) => `${t.type} ${t.url.replace(/^chrome-extension:\/\/[a-z]+/, 'ext:').slice(0, 80)}${t.attached ? ' (attached)' : ''}`)).catch((err) => String(err));
    assert(!afterTap && !afterTab, `${button}: open after the tap ${afterTap}, after a Tab out ${afterTab}${where ? ` ${JSON.stringify(where)}` : ''}`);
    seen.push(`${button} closed by a tap and by Tab`);
  }
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
  await evaluate(page, `(document.getElementById('btn-recordings-menu').hidden = ${recordings}, true)`);
  return { ok: true, detail: seen.join('; ') };
}

/**
 * The country menu's filter on a phone. The list closed whenever the window
 * resized or the page scrolled, and a phone's keyboard opening for the
 * filter does both: in Orion the list flashed and took the keyboard with
 * it, and nothing could be typed. Here the keyboard is the window's height
 * halved and the page scrolled with the field focused: the list stays open
 * and filters; a change of width (a turn of the phone) still closes it.
 * The page also keeps its scale: no zoom by pinch, double tap or a field.
 */
/**
 * A drop-down opened and closed by taps never hands the focus to its
 * select. The iPhone's WebKit opens its own menu whenever a select takes
 * the focus during a tap: in Orion the second tap on a select, meant to
 * close the app's list, rose the native wheel over it, and so did a choice
 * made in the list. Taps here are the browser's own (touch emulation), so
 * the pointerdown says "touch" as a finger's does.
 */
export async function pickertouch(page) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs touch emulation, which the Marionette driver does not offer' };
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `document.getElementById('tab-live').click()`);
  await waitFor(page, `document.querySelectorAll('#group-select option').length >= 7`, 'the countries');
  await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const tap = async (selector) => {
    const at = await evaluate(page, `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    await page.call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await page.call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(400);
  };
  const state = () => evaluate(page, `({ open: Boolean(document.querySelector('.picker-pop:popover-open')), onSelect: document.activeElement?.id === 'group-select' })`);
  try {
    await sleep(400);
    await tap('#group-select');
    const opened = await state();
    await tap('#group-select');
    const closed = await state();
    await tap('#group-select');
    const before = await evaluate(page, `document.getElementById('group-select').value`);
    await tap('.picker-pop:popover-open .picker-option:not([aria-selected="true"])');
    const chosen = await state();
    const after = await evaluate(page, `document.getElementById('group-select').value`);
    assert(opened.open && !opened.onSelect, `the first tap: list ${opened.open ? 'open' : 'closed'}, focus ${opened.onSelect ? 'on the select' : 'elsewhere'}`);
    assert(!closed.open && !closed.onSelect, `the second tap: list ${closed.open ? 'open' : 'closed'}, focus ${closed.onSelect ? 'on the select, where the iPhone opens its own menu' : 'elsewhere'}`);
    assert(!chosen.open && !chosen.onSelect && after !== before, `a choice tapped: list ${chosen.open ? 'open' : 'closed'}, focus ${chosen.onSelect ? 'on the select, where the iPhone opens its own menu' : 'elsewhere'}, value ${before} → ${after}`);
    return { ok: true, detail: `a tap opened the list, the next closed it and a tapped choice (${JSON.stringify(before)} → ${JSON.stringify(after)}) was made, the focus never on the select` };
  } finally {
    await evaluate(page, `document.querySelector('.picker-pop:popover-open')?.hidePopover()`).catch(() => {});
    await page.call('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {});
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
  }
}

export async function pickerkeyboard(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `document.getElementById('tab-live').click()`);
  await waitFor(page, `document.querySelectorAll('#group-select option').length >= 7`, 'the countries');
  await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const open = () => evaluate(page, `Boolean(document.querySelector('.picker-pop:popover-open'))`);
  try {
    await sleep(400);
    await evaluate(page, `document.getElementById('group-select').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }))`);
    await waitFor(page, `document.querySelector('.picker-pop:popover-open .picker-filter')`, 'the country list with its filter');
    await evaluate(page, `document.querySelector('.picker-pop .picker-filter').focus()`);
    // The keyboard: the window loses half its height, and the page scrolls.
    await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 420, deviceScaleFactor: 1, mobile: true });
    await sleep(300);
    await evaluate(page, `document.scrollingElement.dispatchEvent(new Event('scroll', { bubbles: true }))`);
    await sleep(200);
    const kept = await open();
    await evaluate(page, `(() => { const f = document.querySelector('.picker-pop .picker-filter'); f.value = 'fin'; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await sleep(200);
    const shown = await evaluate(page, `[...document.querySelectorAll('.picker-pop .picker-option')].filter((o) => !o.hidden).map((o) => o.textContent.trim())`);
    const focused = await evaluate(page, `document.activeElement?.classList.contains('picker-filter')`);
    // A turn of the phone: the width changes, and the list closes.
    await page.call('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
    await sleep(300);
    const turned = await open();
    const viewport = await evaluate(page, `document.querySelector('meta[name="viewport"]').content`);
    const touch = await evaluate(page, `getComputedStyle(document.documentElement).touchAction`);
    assert(kept && focused && shown.length === 1 && /Finland/.test(shown[0]), `with the keyboard open: list ${kept ? 'open' : 'closed'}, focus ${focused ? 'in the filter' : 'gone'}, shown ${JSON.stringify(shown)}`);
    assert(!turned, 'the list stayed open over a change of width');
    assert(/maximum-scale=1/.test(viewport) && /user-scalable=no/.test(viewport) && touch === 'manipulation', `zoom: viewport "${viewport}", touch-action ${touch}`);
    return { ok: true, detail: `the keyboard's resize and scroll left the list open, "fin" filtered it to ${shown[0]}; a change of width closed it; no zoom (${viewport}, touch-action ${touch})` };
  } finally {
    await evaluate(page, `document.querySelector('.picker-pop:popover-open')?.hidePopover()`).catch(() => {});
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
  }
}

/**
 * The empty player's page in the light theme. Made see-through for the
 * page's glow, it showed the picture's black box and the video's own
 * controls under it, with its dark words on the black. It is solid, and its
 * title reads at 4.5:1 or better on it.
 */
export async function idlelight(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const look = await evaluate(page, `(() => { ${CONTRAST_JS}
    const root = document.documentElement; const theme = root.dataset.theme; root.dataset.theme = 'light';
    const overlay = document.getElementById('overlay'); const had = overlay.classList.contains('idle'); const hidden = overlay.hidden;
    overlay.classList.add('idle'); overlay.hidden = false;
    const back = rgba(getComputedStyle(overlay).backgroundColor);
    const title = document.getElementById('overlay-title'); const before = title.textContent; title.textContent = 'Nothing playing';
    const contrast = textContrast(title);
    title.textContent = before; overlay.classList.toggle('idle', had); overlay.hidden = hidden; root.dataset.theme = theme;
    return { alpha: back[3], contrast }; })()`);
  assert(look.alpha === 1 && look.contrast >= 4.5, `the light theme's empty player: background alpha ${look.alpha}, title at ${look.contrast}:1`);
  return { ok: true, detail: `solid, the title at ${look.contrast}:1` };
}

/**
 * The ‹ and › of a sideways row stand at the middle of what it shows. They
 * stood at the middle of its box, which takes in the row's own scrollbar
 * (4 px low on the tabs and the guide's days) and, under a row of covers,
 * their names (21 px low on a film's similar titles).
 */
export async function arrowmiddle(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const off = () => evaluate(page, `[...document.querySelectorAll('.side-scroll')].filter((b) => b.getClientRects().length).map((b) => {
    const list = [...b.children].find((c) => !c.classList.contains('side-scroll-arrow'));
    const arrow = [...b.querySelectorAll('.side-scroll-arrow')].find((a) => !a.hidden);
    if (!arrow) return null;
    const part = list.querySelector('.related-cover')?.getBoundingClientRect();
    const r = list.getBoundingClientRect();
    const mid = part ? part.top + part.height / 2 : r.top + list.clientHeight / 2;
    const a = arrow.getBoundingClientRect();
    return [list.id || list.className, Math.round(Math.abs(a.top + a.height / 2 - mid) * 10) / 10]; }).filter(Boolean)`);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 1, mobile: false });
  let seen = [];
  try {
    await sleep(600);
    seen = seen.concat(await off());
  } finally {
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  }
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelector('#list .card, #list .row')`, 'the films');
  await evaluate(page, `document.querySelector('#list .card, #list .row').click()`);
  await waitFor(page, `[...document.querySelectorAll('.related-row')].some((r) => r.getClientRects().length)`, 'the similar titles', 20000);
  await sleep(800);
  seen = seen.concat(await off());
  assert(seen.length >= 2 && seen.every(([, d]) => d <= 1), `arrows off their row's middle: ${JSON.stringify(seen)}`);
  return { ok: true, detail: seen.map(([what, d]) => `${what} ${d} px`).join(', ') };
}

/**
 * The bar under the picture stays one line. With an audio track's selector
 * beside the format's and the subtitles', it broke onto a second; the
 * format's words ("Playback mode:") give way first, its mark and value
 * stay, and the words come back once the row has room again.
 */
export async function nowbarfit(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  try {
    await playEpisode(page);
    const look = () => evaluate(page, `(() => { const row = document.querySelector('.now-actions'); const shown = [...row.children].filter((c) => c.getClientRects().length);
      const tops = new Set(shown.map((c) => Math.round(c.getBoundingClientRect().top / 4)));
      return { lines: tops.size, label: document.getElementById('mode-label').getClientRects().length > 0, bar: Math.round(document.querySelector('.nowbar').getBoundingClientRect().height), cls: document.querySelector('.nowbar').className, kids: shown.map((c) => (c.id || c.className).slice(0, 20) + '@' + c.offsetTop + '/' + Math.round(c.getBoundingClientRect().top)), sw: row.scrollWidth, cw: row.clientWidth, roomy: (() => { const bar = document.querySelector('.nowbar'); const was = bar.classList.contains('tight'); bar.classList.remove('tight'); bar.classList.add('measuring'); const fits = row.scrollWidth <= row.clientWidth + 1; bar.classList.remove('measuring'); bar.classList.toggle('tight', was); return fits; })() }; })()`);
    const before = await look();
    // An audio track's selector, as a film with two tracks shows it, with
    // a long name.
    await evaluate(page, `(() => { const a = document.getElementById('audio'); a.replaceChildren(new Option('Finnish (AC-3 5.1, with the commentary)', '0'), new Option('English', '1')); a.hidden = false; a.closest('.select-mark, .trackpick-mark')?.removeAttribute('hidden'); })()`);
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1180, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(1200);
    const crowded = await look();
    await evaluate(page, `document.getElementById('audio').hidden = true`);
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(1200);
    const after = await look();
    assert(before.lines === 1 && before.label, `before: ${JSON.stringify(before)}`);
    // Whether the label must go depends on the fonts: Linux's (CI) are
    // narrower, and there the whole row still fitted with it. What is
    // asserted is that it shows only where the row holds it at full width.
    assert(crowded.lines === 1 && (!crowded.label || crowded.roomy), `with an audio track's selector: ${JSON.stringify(crowded)}`);
    assert(after.lines === 1 && after.label, `with room again: ${JSON.stringify(after)}`);
    return { ok: true, detail: `one line throughout (${crowded.bar} px); "Playback mode:" ${crowded.label ? 'kept, as the row held it,' : 'left out'} beside an audio track's selector and back with room` };
  } finally {
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
  }
}

/**
 * One row, whatever the width. Settings' sections broke a long name onto a
 * second line (Russian at 600 px), and the bar under the picture broke
 * onto a second line below 1180 px. In Russian and German, from a phone's
 * width to a desktop's, the sections stay one row (scrolling sideways when
 * they must) and the bar's controls stay one line; on a phone the chosen
 * one of Browse and Player stands out from its row.
 */
export async function onerow(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const lines = (selector) => `(() => { const row = document.querySelector(${JSON.stringify(selector)}); const shown = [...row.children].filter((c) => c.getClientRects().length && getComputedStyle(c).position !== 'absolute');
    return new Set(shown.map((c) => Math.round(c.getBoundingClientRect().top / 6))).size; })()`;
  const seen = [];
  await playEpisode(page);
  try {
    for (const lang of ['ru', 'de']) {
      await evaluate(page, `import('./js/i18n.js').then(async (m) => { await m.loadLanguage('${lang}'); m.setLanguage('${lang}'); m.applyStatic(); })`);
      for (const width of [390, 600, 900, 1100, 1280]) {
        await page.call('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
        await sleep(700);
        await evaluate(page, `document.getElementById('btn-settings').click()`);
        await waitFor(page, `document.getElementById('setup').open`, 'settings');
        await sleep(300);
        const tabs = await evaluate(page, lines('#setup-tabs'));
        const tall = await evaluate(page, `Math.max(...[...document.querySelectorAll('#setup-tabs button')].map((b) => Math.round(b.getBoundingClientRect().height)))`);
        await evaluate(page, `document.getElementById('f-done').click()`);
        await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
        const bar = width > 600 ? await evaluate(page, lines('.now-actions')) : null;
        assert(tabs === 1 && tall <= 44, `${lang} ${width} px: Settings' sections on ${tabs} rows, the tallest ${tall} px`);
        assert(bar === null || bar === 1, `${lang} ${width} px: the player's bar on ${bar} lines`);
        seen.push(`${lang} ${width}`);
      }
    }
  } finally {
    await evaluate(page, `import('./js/i18n.js').then((m) => { m.setLanguage('en'); m.applyStatic(); })`).catch(() => {});
    await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 1, mobile: false });
  }
  await sleep(600);
  const nav = await evaluate(page, `(() => { ${CONTRAST_JS}
    const on = document.querySelector('.compact-nav button[aria-pressed="true"]'), off = document.querySelector('.compact-nav button[aria-pressed="false"]');
    return on && off ? ratio(ground(on), ground(off)) : null; })()`);
  await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  assert(nav !== null && nav >= 3, `Browse and Player: the chosen one at ${nav}:1 against the other`);
  return { ok: true, detail: `one row at ${seen.join(', ')} px; the chosen view ${nav}:1 against the other on a phone` };
}

/**
 * A country starred on a phone. Below 760 px the sidebar is a menu, whose
 * options cannot carry a star, and there was no way to make a country a
 * favourite at all (found in Orion on an iPhone): the star beside the menu
 * is the chosen country's, it says which, the sidebar agrees with it, and
 * the menu lists the favourites first under their own heading.
 */
export async function phonestar(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => chrome.storage.local.set({ settings: { ...settings, lang: 'en' }, ui: { tab: 'live' } }))`);
  await page.call('Page.reload');
  await sleep(1000);
  await waitFor(page, CONNECTED, 'the player');
  // The address may bring back another tab than the one stored.
  await evaluate(page, `document.getElementById('tab-live').click()`);
  await waitFor(page, `document.getElementById('tab-live').getAttribute('aria-selected') === 'true' && document.querySelector('#group-select option[value="Finland"]')`, 'the channels');
  await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  try {
    await sleep(300);
    await evaluate(page, `(() => { const s = document.getElementById('group-select'); s.value = 'Finland'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await waitFor(page, `document.querySelectorAll('#list .row').length > 0 && document.getElementById('list-progress').hidden`, 'Finland\'s channels');
    const look = () => evaluate(page, `(() => { const b = document.getElementById('group-picker-star'), s = document.getElementById('group-select');
      const first = s.querySelector('optgroup');
      const row = [...document.querySelectorAll('#groups .group')].find((g) => g.querySelector('.group-name')?.textContent.trim() === 'Finland');
      return { shown: b.getClientRects().length > 0, on: b.classList.contains('on'), label: b.getAttribute('aria-label'), height: Math.round(b.getBoundingClientRect().height),
        tabbable: b.tabIndex >= 0, value: s.value, heading: first?.label ?? null, favourites: first ? [...first.children].map((o) => o.value) : [],
        sidebar: row?.querySelector('.group-star')?.classList.contains('on') ?? null }; })()`);
    const before = await look();
    assert(before.shown && !before.on && before.tabbable && before.label === 'Add to favourites: Finland' && before.height >= 32 && before.value === 'Finland' && before.heading === null,
      `before: ${JSON.stringify(before)}`);
    await evaluate(page, `window.__toastSeen = []; new MutationObserver(() => { for (const n of document.querySelectorAll('.toast')) window.__toastSeen.push(n.textContent); }).observe(document.body, { childList: true, subtree: true, characterData: true }); document.getElementById('group-picker-star').click()`);
    await sleep(400);
    const starred = await look();
    const toasts = await evaluate(page, `window.__toastSeen.join(' | ')`);
    assert(starred.on && starred.label === 'Remove from favourites: Finland' && starred.sidebar === true && starred.heading === 'Favourites'
      && starred.favourites.join() === 'Finland' && starred.value === 'Finland', `starred: ${JSON.stringify(starred)}`);
    assert(/Finland added to favourites/.test(toasts), `no toast said so: ${toasts}`);
    await evaluate(page, `document.getElementById('group-picker-star').click()`);
    await sleep(400);
    const unstarred = await look();
    assert(!unstarred.on && unstarred.sidebar === false && unstarred.heading === null && unstarred.value === 'Finland', `unstarred: ${JSON.stringify(unstarred)}`);
    await evaluate(page, `(() => { const s = document.getElementById('group-select'); s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await sleep(300);
    const all = await look();
    assert(!all.shown, `with All chosen the star is still there: ${JSON.stringify(all)}`);
    // Favourites with none in them: the menu goes, rather than offering the
    // countries of the tab before (Orion); with one, it offers the types.
    const menu = () => evaluate(page, `(() => { const s = document.getElementById('group-select');
      return { tab: document.querySelector('#tabs [aria-selected="true"]')?.dataset.tab, rows: document.querySelectorAll('#list .row').length, shown: document.getElementById('group-picker').getClientRects().length > 0, options: [...s.options].map((o) => o.text), star: document.getElementById('group-picker-star').getClientRects().length > 0 }; })()`);
    await evaluate(page, `chrome.storage.local.get(null).then((all) => chrome.storage.local.remove(Object.keys(all).filter((k) => k.startsWith('favorites'))))`);
    await page.call('Page.reload');
    await waitFor(page, CONNECTED, 'the player again');
    await sleep(1500);   // the restore of the view has had its turn
    await evaluate(page, `document.querySelector('#tabs [data-tab="fav"]').click()`);
    await waitFor(page, `document.getElementById('tab-fav').getAttribute('aria-selected') === 'true'`, 'Favourites');
    await sleep(800);
    const empty = await menu();
    assert(!empty.shown && !empty.star, `empty favourites on a phone: ${JSON.stringify(empty)}`);
    await evaluate(page, `document.getElementById('tab-live').click()`);
    await sleep(800);
    await evaluate(page, `document.querySelector('#list .row .row-star')?.click()`);
    await evaluate(page, `document.querySelector('#tabs [data-tab="fav"]').click()`);
    await waitFor(page, `document.getElementById('tab-fav').getAttribute('aria-selected') === 'true'`, 'Favourites');
    await sleep(800);
    const one = await menu();
    assert(one.shown && !one.options.includes('Finland') && one.options.length <= 5, `favourites with a channel on a phone: ${JSON.stringify(one)}`);
    await evaluate(page, `document.querySelector('#list .row .row-star')?.click()`);
    return { ok: true, detail: `star beside the menu (${before.height} px, in the tab order), Finland starred and unstarred with the sidebar in step, favourites first under "${starred.heading}", hidden under All; empty favourites without the menu, with a channel the menu of types ${JSON.stringify(one.options)}` };
  } finally {
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
  }
}

/**
 * The top bar on one row where it does not fit with all its buttons: at a
 * tablet's upright 905 px, in English and in German (the longest tab
 * names), Refresh, Help, the theme, full screen and Settings go behind the
 * hamburger, the bar keeps one row, and the menu's items act as the
 * buttons do; at 1280 px the buttons are back and the hamburger gone.
 * KEPULI_TOPMENU_SHOT=<file> keeps a picture of the open menu.
 */
export async function topmenu(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const bar = `(() => { const box = (n) => n.getBoundingClientRect(); const shown = (id) => getComputedStyle(document.getElementById(id)).display !== 'none';
    const parts = ['.brand', '#tabs', '.search', '.topbar-end'].map((s) => { const r = box(document.querySelector(s)); return r.top + r.height / 2; });
    return { compact: document.querySelector('.topbar').classList.contains('compact'), rows: Math.max(...parts) - Math.min(...parts) > 8 ? 2 : 1,
      menu: shown('btn-topmenu'), settings: shown('btn-settings'), screen: shown('btn-screen'), search: Math.round(box(document.querySelector('.search')).width),
      fits: Math.round(box(document.querySelector('.topbar-end')).right) <= innerWidth }; })()`;
  const width = async (w) => { await page.call('Emulation.setDeviceMetricsOverride', { width: w, height: 1000, deviceScaleFactor: 1, mobile: false }); await sleep(400);
    // Read until two looks agree: as a run's first scenario on the CI's
    // runner the bar had not yet folded 400 ms after the width changed.
    let said = await evaluate(page, bar);
    for (let i = 0; i < 8; i++) { await sleep(300); const again = await evaluate(page, bar); if (JSON.stringify(again) === JSON.stringify(said)) break; said = again; }
    return said; };
  const seen = [];
  try {
    // Over the channels, where the bar has the guide's button too: over
    // the films the bar is a button shorter and fits at this width.
    await evaluate(page, `(document.querySelector('#tabs [data-tab="live"]').click(), true)`);
    await sleep(800);
    const wide = await width(1280);
    assert(!wide.compact && wide.rows === 1 && !wide.menu && wide.settings, `1280 px: ${JSON.stringify(wide)}`);
    const upright = await width(905);
    assert(upright.compact && upright.rows === 1 && upright.menu && !upright.settings && !upright.screen && upright.fits, `905 px: ${JSON.stringify(upright)}`);
    seen.push(`905 px: one row with the menu, the search ${upright.search} px`);

    await mouseClick(page, '#btn-topmenu');
    await sleep(300);
    const menu = await evaluate(page, `(() => { const pop = document.getElementById('topmenu-pop'), r = pop.getBoundingClientRect();
      return { open: !pop.hidden, tall: r.height > 90, items: [...pop.querySelectorAll('.popitem')].map((i) => i.textContent.trim()), inside: r.right <= innerWidth && r.left >= 0,
        focus: document.activeElement === pop.querySelector('.popitem'), expanded: document.getElementById('btn-topmenu').getAttribute('aria-expanded') }; })()`);
    assert(menu.open && menu.tall && menu.items.length === 3 && menu.items.at(-1) === 'Settings' && menu.items.includes('Full screen') && menu.inside && menu.focus && menu.expanded === 'true', `the menu: ${JSON.stringify(menu)}`);
    if (process.env.KEPULI_TOPMENU_SHOT) {
      const fs = await import('node:fs');
      const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(process.env.KEPULI_TOPMENU_SHOT, Buffer.from(data, 'base64'));
    }
    // The arrows step, Esc closes and gives the focus back to the button.
    await pressKey(page, 'ArrowDown', 'ArrowDown', 40);
    const second = await evaluate(page, `document.activeElement.textContent.trim()`);
    await pressKey(page, 'Escape', 'Escape', 27);
    await sleep(150);
    const closed = await evaluate(page, `({ hidden: document.getElementById('topmenu-pop').hidden, focus: document.activeElement.id })`);
    assert(second === menu.items[1] && closed.hidden && closed.focus === 'btn-topmenu', `the keys: second ${second}, after Esc ${JSON.stringify(closed)}`);
    // The guide's button and the Cast mark stay on the bar beside the menu.
    const kept = await evaluate(page, `['btn-guide', 'btn-topmenu'].map((id) => document.getElementById(id).getClientRects().length > 0)`);
    assert(kept.every(Boolean), `on the bar beside the menu: the guide ${kept[0]}, the menu ${kept[1]}`);
    // The guide is the channels' view: over the films its button is gone.
    const tabs = await evaluate(page, `(async () => { const shown = () => document.getElementById('btn-guide').getClientRects().length > 0, out = {};
      for (const tab of ['movie', 'live']) { document.querySelector('#tabs [data-tab="' + tab + '"]').click(); await new Promise((r) => setTimeout(r, 700)); out[tab] = shown(); }
      return out; })()`);
    assert(tabs.live && !tabs.movie, `the guide's button by tab: ${JSON.stringify(tabs)}`);
    // Settings from the menu opens the dialog.
    await mouseClick(page, '#btn-topmenu');
    await sleep(200);
    await evaluate(page, `[...document.querySelectorAll('#topmenu-pop .popitem')].at(-1).click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'Settings from the menu');
    await evaluate(page, `document.getElementById('f-done').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
    seen.push(`the menu's ${menu.items.length} items, the arrows and Esc and Settings work, the guide's button beside it`);

    // German has the longest tab names.
    await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => chrome.storage.local.set({ settings: { ...settings, lang: 'de' } }))`);
    await page.call('Page.reload');
    await sleep(1000);
    await waitFor(page, `${CONNECTED} && document.documentElement.lang.startsWith('de')`, 'the player in German');
    const german = await width(905);
    assert(german.compact && german.rows === 1 && german.fits, `905 px in German: ${JSON.stringify(german)}`);
    seen.push(`905 px in German: one row, the search ${german.search} px`);
  } finally {
    await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => chrome.storage.local.set({ settings: { ...settings, lang: 'en' } }))`).catch(() => {});
    await page.call('Emulation.clearDeviceMetricsOverride');
  }
  return { ok: true, detail: seen.join('; ') };
}

/**
 * Wherever a box holds more than it shows, a bar says so and stays in
 * sight (js/scrollhint.js): Firefox's overlay bars fade after a scroll, and
 * on a tablet a long plot looked finished. Chrome's own bars are classic,
 * so the overlay kind is made here by giving them no width. In the
 * channels, a series' page, Settings and Help, every box that scrolls must
 * be one SCROLLERS names and carry a bar at its right edge, the bar must
 * move when the box scrolls, and with Chrome's own bars back none is drawn
 * beside them.
 */
export async function scrollbars(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const STYLE = `(() => { const s = document.createElement('style'); s.id = 'overlay-bars'; s.textContent = '::-webkit-scrollbar { width: 0 !important; height: 0 !important; }'; document.head.append(s); return true; })()`;
  // The bars drawn now, each with the box it lies over (by its right edge).
  const BARS = `new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(
    [...document.querySelectorAll('.scrollhint:not([hidden])')].map((b) => { const r = b.getBoundingClientRect();
      const over = [...document.querySelectorAll('#list, #infostrip, .help-content')].find((n) => { const o = n.getBoundingClientRect();
        return n.getClientRects().length && r.left >= o.right - 12 && r.right <= o.right + 1 && r.top >= o.top - 1 && r.bottom <= o.bottom + 1; });
      return { top: Math.round(r.top), over: over ? over.id || over.className : null }; })))))`;
  await page.call('Emulation.setDeviceMetricsOverride', { width: 905, height: 700, deviceScaleFactor: 1, mobile: false });
  try {
    await evaluate(page, STYLE);
    await sleep(300);
    await playFirstChannel(page);
    // A list goes on past its edge with rows cut in half; it keeps the
    // browser's own bar, which shows while it scrolls.
    const listBars = (await evaluate(page, BARS)).filter((b) => b.over === 'list');
    assert(!listBars.length && await evaluate(page, `document.getElementById('list').scrollHeight > document.getElementById('list').clientHeight + 1`), `the channel list: ${JSON.stringify(listBars)}`);
    // The details under the picture, longer than their box as a film's
    // plot often is, end on a line of text: a bar says there is more.
    await evaluate(page, `(() => { const p = document.createElement('p'); p.id = 'long-plot'; p.textContent = 'A long plot that goes on. '.repeat(80); document.getElementById('infostrip').append(p); return true; })()`);
    const strip = (await evaluate(page, BARS)).filter((b) => b.over === 'infostrip');
    assert(strip.length === 1, `the details under the picture: ${JSON.stringify(await evaluate(page, BARS))}`);
    await evaluate(page, `document.getElementById('infostrip').scrollTop = 99999`);
    await sleep(300);
    const moved = (await evaluate(page, BARS)).filter((b) => b.over === 'infostrip');
    assert(moved.length === 1 && moved[0].top > strip[0].top + 5, `the details' bar did not follow the scroll: ${strip[0].top} → ${JSON.stringify(moved)}`);
    // Firefox's own overlay bar showed over ours while the box scrolled:
    // with ours drawn, the box has none of the browser's.
    if (!(await evaluate(page, `CSS.supports('selector(::-webkit-scrollbar)')`))) {
      const own = await evaluate(page, `getComputedStyle(document.getElementById('infostrip')).scrollbarWidth`);
      assert(own === 'none', `the browser's bar under ours in Firefox: scrollbar-width ${own}`);
    }
    // Nor does a dialog get one: the help, longer than its box in a window
    // of 700 px.
    await evaluate(page, `document.getElementById('btn-help').click()`);
    await waitFor(page, `document.getElementById('help').open`, 'the help');
    const dialog = (await evaluate(page, BARS)).filter((b) => b.over !== 'infostrip');
    assert(!dialog.length, `the help: ${JSON.stringify(dialog)}`);
    await evaluate(page, `document.getElementById('help').close()`);
    // With Chrome's own bars, which stay, nothing is drawn beside them.
    // Firefox has no ::-webkit-scrollbar to keep them, so its overlay bars
    // still get ours.
    if (await evaluate(page, `CSS.supports('selector(::-webkit-scrollbar)')`)) {
      await evaluate(page, `document.getElementById('overlay-bars').remove()`);
      await evaluate(page, `document.getElementById('infostrip').scrollTop = 1`);
      const doubled = (await evaluate(page, BARS)).length;
      assert(doubled === 0, `${doubled} bars drawn beside Chrome's own`);
    }
  } finally {
    await evaluate(page, `(() => { document.getElementById('overlay-bars')?.remove(); document.getElementById('long-plot')?.remove(); return true; })()`).catch(() => {});
    await page.call('Emulation.clearDeviceMetricsOverride');
  }
  return { ok: true, detail: 'a bar over the details under the picture that follows their scroll; none over the list or the help; none beside Chrome\'s own bars' };
}

/**
 * The ways around the page for a keyboard and a screen reader: the skip
 * link is the first Tab stop and lands in the list, the topic chips are one
 * stop with the arrows inside, the overlay says its title with its text,
 * and the page, the list and the player have headings and the player a name.
 */
async function a11yWays(page) {
  const focused = () => evaluate(page, `document.activeElement.id || document.activeElement.className`);
  // From the top of the page.
  // The body focused for a moment is where a fresh page starts: the next
  // Tab goes to the page's first stop.
  await evaluate(page, `(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex'); })()`);
  await pressKey(page, 'Tab', 'Tab', 9);
  await sleep(150);
  const skip = await evaluate(page, `(() => { const b = document.getElementById('skip-list'), r = b.getBoundingClientRect();
    return { first: document.activeElement === b, seen: r.top >= 0 && r.bottom <= innerHeight && r.width > 0, text: b.textContent }; })()`);
  // Enter with its text, as a keyboard sends it: a button acts on that.
  await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await sleep(150);
  const landed = await focused();
  // A group with topics: the chips are one stop, held by the chosen chip.
  await click(page, '#groups', 'Sweden');
  await waitFor(page, `document.querySelectorAll('#subcats .chip-main').length > 2`, 'the topic chips');
  const chips = await evaluate(page, `(() => { const all = [...document.querySelectorAll('#subcats .chip-main')];
    return { stops: all.filter((b) => b.tabIndex === 0).map((b) => all.indexOf(b)), role: document.getElementById('subcats').getAttribute('role'),
      name: document.getElementById('subcats').getAttribute('aria-label'), activeIsStop: document.querySelector('#subcats .chip.active .chip-main').tabIndex === 0, count: all.length }; })()`);
  await evaluate(page, `document.querySelector('#subcats .chip.active .chip-main').focus()`);
  await pressKey(page, 'ArrowRight', 'ArrowRight', 39);
  await sleep(150);
  const moved = await evaluate(page, `(() => { const all = [...document.querySelectorAll('#subcats .chip-main')];
    return { at: all.indexOf(document.activeElement), stops: all.filter((b) => b.tabIndex === 0).map((b) => all.indexOf(b)), chosen: all.indexOf(document.querySelector('#subcats .chip.active .chip-main')) }; })()`);
  await pressKey(page, 'End', 'End', 35);
  await sleep(100);
  const end = await evaluate(page, `[...document.querySelectorAll('#subcats .chip-main')].indexOf(document.activeElement)`);
  const marks = await evaluate(page, `(() => { const said = document.getElementById('overlay-said');
    const stage = document.getElementById('player-stage');
    return { live: said?.getAttribute('aria-live'), atomic: said?.getAttribute('aria-atomic'), holdsTitle: Boolean(said?.contains(document.getElementById('overlay-title'))),
      textLive: document.getElementById('overlay-text').getAttribute('aria-live'), elapsedHidden: document.getElementById('overlay-elapsed').getAttribute('aria-hidden'),
      h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()),
      list: document.getElementById('list-heading').textContent,
      player: document.getElementById(stage.getAttribute('aria-labelledby') || '')?.textContent }; })()`);
  // With nothing playing the stage's header is hidden: the player's
  // heading must still be one to jump to, and no heading may be empty.
  const idle = await evaluate(page, `!document.querySelector('main').classList.contains('has-playback')`);
  const heard = await axHeadings(page);
  const headingsOk = !heard || (heard.some((h) => h.level === 2 && h.name === 'Player') && heard.every((h) => h.name));
  const ok = idle && headingsOk && skip.first && skip.seen && landed === 'list'
    && chips.role === 'toolbar' && Boolean(chips.name) && chips.stops.length === 1 && chips.activeIsStop
    && moved.at === moved.chosen + 1 && moved.stops.join() === String(moved.at) && end === chips.count - 1
    && marks.live === 'polite' && marks.atomic === 'true' && marks.holdsTitle && !marks.textLive && marks.elapsedHidden === 'true'
    && marks.h1.join() === 'Kepuli-TV' && /^Channels: Sweden/.test(marks.list) && marks.player === 'Player';
  return { ok, detail: `skip link ${JSON.stringify(skip)} → ${landed}; chips ${JSON.stringify(chips)}, → ${JSON.stringify(moved)}, End ${end}; ${JSON.stringify(marks)}; nothing playing ${idle}, headings heard ${JSON.stringify(heard)}` };
}

/** The control stays with the video and preserves the subtitle overlay. */
/**
 * A click on the picture pauses a film or an episode and plays it on, the
 * first click of a double click does not pause on its way to full screen,
 * a click on the control bar is left to the browser, and on a live channel
 * a click changes nothing — in Firefox too, whose own controls would
 * toggle playback on any click.
 */
/**
 * The drop-downs (js/picker.js): a press on a select opens the app's list
 * rather than the browser's, in a dialog as well, and what is chosen there
 * is what the select's own listeners hear.
 */
export async function pickers(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const pop = () => evaluate(page, `(() => { const p = document.querySelector('.picker-pop');
    return p ? { open: p.matches(':popover-open'), filter: !!p.querySelector('.picker-filter'), shown: [...p.querySelectorAll('.picker-option:not([hidden])')].map((li) => li.textContent),
      focus: document.activeElement === p.querySelector('.picker-filter') } : null; })()`);
  await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row').length > 0`, 'the channel rows');
  await evaluate(page, `document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'settings');
  await evaluate(page, `document.getElementById('tab-general').click()`);
  await sleep(300);
  const before = await evaluate(page, `document.getElementById('f-lang').value`);
  await mouseClick(page, '#f-lang');
  await sleep(300);
  const long = await pop();
  assert(long?.open && long.filter && long.focus && long.shown.length >= 13, `the language list: ${JSON.stringify(long)}`);
  await evaluate(page, `(() => { const f = document.querySelector('.picker-filter'); f.value = 'deut'; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(150);
  const narrowed = await pop();
  assert(narrowed.shown.length === 1 && narrowed.shown[0] === 'Deutsch', `the filter: ${JSON.stringify(narrowed.shown)}`);
  await pressKey(page, 'Escape', 'Escape', 27);
  await sleep(300);
  assert(!(await pop()) && await evaluate(page, `document.getElementById('setup').open && document.getElementById('f-lang').value === ${JSON.stringify(before)}`),
    'Escape closed more than the list, or changed the choice');
  await evaluate(page, `window.__picked = []; document.getElementById('f-theme').addEventListener('change', (e) => __picked.push(e.target.value), { once: true })`);
  await mouseClick(page, '#f-theme');
  await sleep(300);
  const short = await pop();
  assert(short?.open && !short.filter && short.shown.length === 3, `the appearance list: ${JSON.stringify(short)}`);
  await mouseClick(page, '.picker-option:nth-child(3)');
  await sleep(300);
  const picked = await evaluate(page, `({ value: document.getElementById('f-theme').value, heard: __picked, open: !!document.querySelector('.picker-pop') })`);
  assert(picked.value === 'light' && picked.heard[0] === 'light' && !picked.open, `the choice: ${JSON.stringify(picked)}`);
  // The options rebuilt while the list is open, as the media filters do
  // when a film's details arrive: the choice is made by its value, not
  // lost on an <option> that is no longer in the select.
  await evaluate(page, `window.__picked = []; document.getElementById('f-theme').addEventListener('change', (e) => __picked.push(e.target.value), { once: true })`);
  await mouseClick(page, '#f-theme');
  await sleep(300);
  await evaluate(page, `(() => { const s = document.getElementById('f-theme');
    s.replaceChildren(...[...s.options].map((o) => new Option(o.textContent, o.value, false, o.selected))); })()`);
  await mouseClick(page, '.picker-option:nth-child(2)');
  await sleep(300);
  const rebuilt = await evaluate(page, `({ value: document.getElementById('f-theme').value, heard: __picked, open: !!document.querySelector('.picker-pop') })`);
  assert(rebuilt.value === 'dark' && rebuilt.heard[0] === 'dark' && !rebuilt.open, `the choice after a rebuild: ${JSON.stringify(rebuilt)}`);
  // Cancel discards the draft: the choice above was never saved.
  await evaluate(page, `document.getElementById('f-done').click()`);
  await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
  return { ok: true, detail: `long list filtered to ${narrowed.shown[0]}; Escape kept the dialog; short list without a filter chose ${picked.value}, and ${rebuilt.value} with its options rebuilt under it` };
}

/**
 * On a touch screen nothing puts the caret in a text field unasked: a
 * focused field opens the on-screen keyboard, which on a tablet covered
 * half the screen every time the settings were opened. The settings, the
 * country choice and a long drop-down with its filter open with the focus
 * elsewhere; with a mouse (the pickers scenario) the caret still waits in
 * the filter.
 */
export async function touchcaret(page) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs touch emulation, which the Marionette driver does not offer' };
  await page.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'coarse' }, { name: 'hover', value: 'none' }] });
  try {
    const coarse = await evaluate(page, `matchMedia('(pointer: coarse)').matches`);
    if (!coarse) return { ok: false, detail: 'the emulation did not make the pointer coarse' };
    const typing = `(() => { const a = document.activeElement; return a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit)$/.test(a.type))) ? a.id || a.className : null; })()`;
    await evaluate(page, `document.getElementById('btn-settings').click()`);
    await waitFor(page, `document.getElementById('setup').open`, 'settings');
    await sleep(500);
    const settings = await evaluate(page, typing);
    await evaluate(page, `document.getElementById('tab-general').click()`);
    await sleep(300);
    await evaluate(page, `document.getElementById('f-lang').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }))`);
    await sleep(400);
    const picker = await evaluate(page, `(() => { const p = document.querySelector('.picker-pop'); return p ? { filter: !!p.querySelector('.picker-filter'), focus: ${typing} } : null; })()`);
    await pressKey(page, 'Escape', 'Escape', 27);
    await sleep(200);
    // A finger on the selector's label, on its word and not on the
    // selector: the app's list opens and the selector does not take the
    // focus, for which the iPad's WebKit raised its own menu, without the
    // filter. A second tap there closes it.
    const word = await evaluate(page, `(() => { const r = document.querySelector('label:has(> #f-lang) > span').getBoundingClientRect(); return { x: Math.round(r.left + 6), y: Math.round(r.top + r.height / 2) }; })()`);
    const tap = async () => {
      await page.call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [word] });
      await page.call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sleep(400);
      return evaluate(page, `({ open: !!document.querySelector('.picker-pop')?.matches(':popover-open'), focus: document.activeElement.id })`);
    };
    const labelled = await tap(), again = await tap();
    await evaluate(page, `document.getElementById('f-done').click()`);
    await waitFor(page, `!document.getElementById('setup').open`, 'settings closed');
    const byLabel = labelled.open && labelled.focus !== 'f-lang' && !again.open && again.focus !== 'f-lang';
    const ok = settings === null && picker && picker.filter && picker.focus === null && byLabel;
    return { ok, detail: `settings opened with the caret in ${settings ?? 'no field'}; the language list ${picker ? `with its filter ${picker.filter ? 'shown' : 'missing'}, the caret in ${picker.focus ?? 'no field'}` : 'did not open'}; a tap on its label ${byLabel ? 'opened the list and another closed it, the selector never focused' : `left ${JSON.stringify({ labelled, again })}`}` };
  } finally {
    await page.call('Emulation.setEmulatedMedia', { features: [] });
    await page.call('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
}

/**
 * What a finger presses is a finger high on a touch screen (css/AGENTS.md,
 * Touch screens): every rule under `@media (hover: none)` that sizes a
 * control is held here by measuring the control, in a tablet's window and
 * in a phone's lying down, where some keep less. Each of them had been a
 * finding (tabs of 28 px, a menu's rows of 30, a cast session's two
 * buttons of 33, the help's links of 18), and with every one of the rules
 * taken out no check failed. A control that is not in sight where it is
 * expected fails too, so that nothing passes by not being measured.
 */
export async function touchsizes(page, { target }) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs touch emulation, which the Marionette driver does not offer' };
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const touch = async (width, height, on = true) => {
    await page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: on });
    await page.call('Emulation.setTouchEmulationEnabled', on ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await page.call('Emulation.setEmulatedMedia', { features: on ? [{ name: 'pointer', value: 'coarse' }, { name: 'hover', value: 'none' }] : [] });
    await sleep(600);
  };
  let measured = 0, barsSeen = '';
  // Everything in sight that takes a press: 40 px high and wide at the
  // least (css/last.css), the marks of the list's foot 36 px wide with
  // the gap between them. A choice and a switch are pressed by their row.
  const SMALL = `(() => { const small = new Map(); let count = 0;
    for (const node of document.querySelectorAll('button, a[href], select, input:not([type="hidden"]), summary, [role="tab"], [role="option"], [role="menuitem"], label.toggle, label.radio, label.choice-mode')) {
      const r = node.getBoundingClientRect(), style = getComputedStyle(node);
      if (r.width < 1 || r.height < 1 || style.visibility === 'hidden' || Number(style.opacity) === 0 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      if (node.matches('input[type="radio"], input[type="checkbox"]') && node.closest('label')) continue;
      count += 1;
      if (r.width >= (node.closest('.listinfo .view-toggle') ? 35.5 : 39.5) && r.height >= 39.5) continue;
      const kind = (node.id ? '#' + node.id : node.tagName.toLowerCase() + (typeof node.className === 'string' && node.className ? '.' + node.className.trim().split(/\\s+/).join('.') : '')).replace(/\\d+$/, '');
      if (!small.has(kind)) small.set(kind, kind + ' ' + Math.round(r.width) + ' × ' + Math.round(r.height));
    }
    return { count, small: [...small.values()] }; })()`;
  const hold = async (where) => {
    const found = await evaluate(page, SMALL);
    assert(found.count > 0 && found.small.length === 0, `under a finger, ${where}: ${found.count ? `smaller than 40 × 40: ${found.small.join('; ')}` : 'nothing to press in sight'}`);
    measured += found.count;
  };
  const run = (code) => evaluate(page, `(async () => { const $ = (id) => document.getElementById(id), pause = (ms) => new Promise((r) => setTimeout(r, ms)); ${code}; return true; })()`, { gesture: true });
  const guide = async () => {
    await run(`$('btn-guide').click()`);
    await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelectorAll('.epg-prog').length > 0`, 'the guide');
    await run(`await pause(400); [...document.querySelectorAll('.epg-prog[data-start]')].find((n) => Number(n.dataset.start) > Date.now() + 5 * 60000).click(); await pause(400)`);
    await waitFor(page, `document.querySelectorAll('#epgv-actions button').length > 0`, 'a programme\'s two buttons');
  };
  const series = async () => {
    await run(`document.querySelector('#tabs [data-tab="series"]').click()`);
    // In the sidebar, or in the menu that stands for it in two columns and one.
    await run(`await pause(500); const row = [...document.querySelectorAll('#groups .group-name')].find((n) => n.textContent.trim() === 'Nordic Noir' && n.getClientRects().length);
      if (row) row.click(); else { const s = $('group-select'); s.value = [...s.options].find((o) => o.textContent.trim().startsWith('Nordic Noir')).value; s.dispatchEvent(new Event('change', { bubbles: true })); }
      await pause(500)`);
    await click(page, '#list', 'Silent Fjord');
    await waitFor(page, `!document.getElementById('detail').hidden && document.querySelectorAll('#list .row').length > 0`, 'the series page');
  };
  // The views of one window, each measured.
  const views = async (where, { panes }) => {
    const pane = (name) => (panes === 1 ? run(`const b = $('compact-${name}'); if (b.getClientRects().length) b.click(); await pause(300)`) : null);
    await run(`document.querySelector('#tabs [data-tab="live"]').click(); await pause(500)`);
    await hold(`${where}, the channels`);
    await run(`document.querySelector('#list .row .row-more').click(); await pause(300)`);
    await hold(`${where}, a row's menu`);
    await run(`document.querySelector('.row-menu')?.hidePopover(); await pause(200)`);
    await playFirstChannel(page);
    await hold(`${where}, a channel playing`);
    await run(`$('btn-more').click(); await pause(300)`);
    await hold(`${where}, the player's menu`);
    await run(`$('btn-more').click()`);
    // A note over the picture with its buttons: the question before VLC.
    await run(`(await import('./js/externalui.js')).askExternal(); await pause(200)`);
    await hold(`${where}, a note over the picture`);
    await run(`document.querySelectorAll('#overlay-actions button')[1].click()`);
    await pane('browse');
    await guide();
    await hold(`${where}, the guide`);
    // The guide's bar under a finger: no row of steps and zoom (a swipe
    // and a pinch are theirs), and the days' strip has the row to its
    // end. An iPad lying down had the strip's arrow and then 59 px of
    // nothing, and a second row under it. (A phone lying down keeps its
    // two short rows: its bar is the corner player's width.)
    const bar = await evaluate(page, `(() => { const shown = (id) => document.getElementById(id).getClientRects().length > 0, box = (n) => n.getBoundingClientRect();
      const bar = box(document.querySelector('.epg-bar')), days = box(document.querySelector('.epg-daybar')), first = box(document.getElementById('epg-group'));
      return { steps: ['epg-prev', 'epg-next', 'epg-in', 'epg-out'].filter(shown), gap: Math.round(bar.right - days.right), rows: Math.round(bar.height / first.height * 10) / 10, wide: innerWidth > 600 && innerHeight > 440 }; })()`);
    assert(!bar.wide || (!bar.steps.length && bar.gap <= 20 && bar.rows < 2), `${where}, the guide's bar: ${JSON.stringify(bar)}`);
    // The days' left arrow shows only for a scroll longer than itself: for
    // less it hides more of the strip than it leads back to. A scroll of
    // 34 px showed the 40 px arrow of an iPad lying down.
    const arrow = await evaluate(page, `(async () => { const strip = document.getElementById('epg-days'), back = strip.parentElement.querySelector(':scope > .side-scroll-arrow.prev'), out = [];
      const was = strip.scrollLeft;
      for (const left of [34, 30, 60, 10]) { strip.scrollLeft = left; await new Promise((r) => setTimeout(r, 120)); out.push([Math.round(strip.scrollLeft), back.hidden ? 0 : Math.round(back.getBoundingClientRect().width)]); }
      strip.scrollLeft = was; return out; })()`);
    assert(arrow.every(([left, width]) => !width || left > width), `${where}: the days' left arrow over a scroll shorter than itself: ${JSON.stringify(arrow)}`);
    // A television's bar keeps the zoom: its remote control has no pinch.
    const tv = await evaluate(page, `(() => { const html = document.documentElement, shown = () => document.getElementById('epg-in').getClientRects().length > 0;
      html.classList.add('tv'); const on = shown(); html.classList.remove('tv'); return on; })()`);
    assert(!bar.wide || tv, `${where}: a television's guide has no zoom buttons`);
    // A pinch steps the zoom: fingers drawn apart make an hour wider, and
    // together narrower again.
    const pinch = await evaluate(page, `(async () => { const scroll = document.getElementById('epg-scroll'), r = scroll.getBoundingClientRect(), y = r.top + 80, mid = r.left + r.width / 2;
      const hour = () => parseFloat(getComputedStyle(document.getElementById('epg-canvas')).getPropertyValue('--hour'));
      const fire = (type, gap) => { const touches = gap ? [-1, 1].map((side, i) => new Touch({ identifier: i, target: scroll, clientX: mid + side * gap / 2, clientY: y })) : [];
        scroll.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches, targetTouches: touches, changedTouches: touches })); };
      const out = { before: hour() };
      fire('touchstart', 100); fire('touchmove', 110); out.still = hour(); fire('touchmove', 140); out.wider = hour(); fire('touchend', 0);
      fire('touchstart', 200); fire('touchmove', 140); out.back = hour(); fire('touchend', 0);
      return out; })()`);
    assert(pinch.still === pinch.before && pinch.wider > pinch.before && pinch.back === pinch.before, `${where}, a pinch on the guide: ${JSON.stringify(pinch)}`);
    await run(`$('epg-close').click(); await pause(300)`);
    await series();
    await hold(`${where}, a series' page`);
    await run(`document.querySelector('#tabs [data-tab="recent"]').click(); await pause(600)`);
    await hold(`${where}, the history`);
    await run(`$('btn-settings').click(); await pause(400)`);
    // Opened by a finger, the dialog has the focus (or the box in it that
    // scrolls, in a low window) and not its cross, which stood ringed.
    assert(await evaluate(page, `document.getElementById('setup').contains(document.activeElement) && !document.activeElement.matches('button, input, select, a')`), `${where}: Settings opened with the focus on ${await evaluate(page, `document.activeElement.id || document.activeElement.className`)}`);
    for (const tab of ['connection', 'general', 'playback', 'subs', 'account']) {
      await run(`document.querySelector('#setup [data-panel="${tab}"]').click(); await pause(300)`);
      await hold(`${where}, Settings (${tab})`);
    }
    await run(`document.querySelector('#setup [data-panel="general"]').click(); await pause(200); $('f-countries').click(); await pause(400)`);
    await hold(`${where}, Filter countries`);
    await run(`$('countries').close(); $('setup').close(); $('btn-help').click(); await pause(300)`);
    await hold(`${where}, the help`);
    await run(`$('help').close()`);
    // A film's facts and credits under its picture, and the start page after it.
    await run(`document.querySelector('#tabs [data-tab="movie"]').click(); await pause(600)`);
    await hold(`${where}, the films`);
    // No ring round the cover the list's cursor stands on: back from a
    // film's page it read as a choice. The keys' ring comes with the keys.
    const ring = await evaluate(page, `(() => { const card = document.querySelector('#list .row.card'); if (!card) return null;
      const other = document.querySelector('#list .row.card.selected'); if (other) other.classList.remove('selected');
      const look = () => getComputedStyle(card.querySelector('.card-poster')).boxShadow, plain = look(); card.classList.add('selected');
      const marked = look(); card.classList.remove('selected'); if (other) other.classList.add('selected'); return { plain, marked }; })()`);
    assert(ring === null || ring.plain === ring.marked, `${where}: the cursor's ring round a cover under a finger: ${JSON.stringify(ring)}`);
    await run(`document.querySelector('#list .row, #list .card').click()`);
    await waitFor(page, PLAYING, 'the film');
    await waitFor(page, `document.querySelector('.title-credits a.person')`, 'the film\'s credits', 15000);
    // The three columns' bars, where all three stand side by side: the
    // feet end on one line at one height, and the heads (the categories'
    // search, the films' fold, the film's name) are one height too. On an
    // iPad they were 44, 53 and 51 px, and the fold 41 beside 57.
    const bars = await evaluate(page, `(() => { const h = (node) => { const r = node && node.getBoundingClientRect(); return r && r.height ? Math.round(r.height) : null; };
      const q = (s) => document.querySelector(s);
      return { feet: [h(q('#btn-countries')), h(q('#listinfo')), h(q('.nowbar'))], heads: [h(q('#groups-filter')), h(q('#media-filters > summary')) + 1 /* the fold's own line under it */, h(q('.stagehead'))], high: innerHeight > 440 }; })()`);
    if (bars.high && [...bars.feet, ...bars.heads].every(Boolean)) {
      assert(new Set(bars.feet).size === 1 && new Set(bars.heads).size === 1, `${where}, the columns' bars are not one height: ${JSON.stringify(bars)}`);
      barsSeen = `, the columns' feet ${bars.feet[0]} px and heads ${bars.heads[0]} px`;
    }
    await hold(`${where}, a film's details`);
    await sleep(5500);
    await run(`$('btn-home').click(); await pause(800)`);
    await hold(`${where}, the start page`);
    await pane('browse');
  };
  try {
    for (const [where, width, height, panes] of [['a tablet\'s window', 1024, 768, 2], ['an upright phone', 402, 778, 1], ['a phone lying down', 750, 380, 2]]) {
      await touch(width, height);
      // Loaded under the finger: what a dialog does at its opening is decided then (js/modal.js).
      await page.call('Page.navigate', { url: bare(target.url) });
      await sleep(1000);
      await waitFor(page, CONNECTED, `the connection in ${where}`);
      assert(await evaluate(page, `matchMedia('(hover: none)').matches`), 'the emulation left a pointer that hovers');
      // Nothing is styled as hovered here: a tap leaves the hover on what
      // it touched, and a star stayed white, a cross red and a fold grey.
      const brand = await evaluate(page, `(() => { const r = document.querySelector('.brand').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: brand.x, y: brand.y });
      await sleep(300);
      const hovered = await evaluate(page, `(() => { const b = document.querySelector('.brand'); return { hover: b.matches(':hover'), colour: getComputedStyle(b).backgroundColor }; })()`);
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 300 });
      assert(hovered.hover && hovered.colour === 'rgba(0, 0, 0, 0)', `${where}: the logo under the hover a finger leaves: ${JSON.stringify(hovered)}`);
      await views(where, { panes });
    }
    return { ok: true, detail: `${measured} controls measured where nothing hovers, in a tablet's window, an upright phone's and a phone's lying down, over the channels, a row's menu, the player and its menu, a note, the guide, a series, the history, every section of Settings, Filter countries, the help, the films, a film's details and the start page: none under 40 × 40 px${barsSeen}; a dialog opened by a finger has the focus itself` };
  } finally {
    await touch(1280, 800, false);
    await page.call('Page.navigate', { url: bare(target.url) }).catch(() => {});
    await sleep(800);
  }
}

/**
 * Small things a hands-on round found, each of which was seen wrong: where
 * Settings opens in a low window and with its last section chosen, a port
 * that cannot be one, the same account added twice, the menu's link with
 * one mark, a guide with no channel to show, the older days' menu beside
 * the days' strip, a channel's name on two lines in the guide's narrower
 * column, the picture's box in a narrow pane, and the bar under the
 * picture giving way in two steps.
 */
export async function polish(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const size = async (width, height) => { await page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await sleep(500); };
  const run = (code) => evaluate(page, `(async () => { const $ = (id) => document.getElementById(id), pause = (ms) => new Promise((r) => setTimeout(r, ms)); const { t } = await import('./js/i18n.js'); ${code} })()`, { gesture: true });
  try {
    /* Settings in a low window, with a mouse: its title and sections in
       sight, though a field has the caret; and a section left scrolled
       opens at its top again. */
    await size(1000, 400);
    const low = await run(`$('btn-settings').click(); await pause(400);
      const form = document.querySelector('#setup .setup'), title = $('setup-title').getBoundingClientRect();
      const seen = { scrolled: form.scrollTop, title: Math.round(title.top), focus: document.activeElement.id };
      $('setup').close(); return seen;`);
    assert(low.scrolled === 0 && low.title >= 0 && low.focus, `Settings opened in a window 400 px high: ${JSON.stringify(low)}`);
    // Opened on its last section in a phone's width: the section's name is in the rail's sight.
    await size(402, 778);
    const rail = await run(`(await import('./js/setupui.js')).openSetup({ section: 'account' }); await pause(500);
      const tab = $('tab-account').getBoundingClientRect(), box = $('tab-account').parentElement.getBoundingClientRect();
      return { tab: [Math.round(tab.left), Math.round(tab.right)], rail: [Math.round(box.left), Math.round(box.right)] };`);
    assert(rail.tab[0] >= rail.rail[0] && rail.tab[1] <= rail.rail[1] + 1, `Settings opened on its last section in a phone's width: the section's name at ${rail.tab.join('–')}, the rail ${rail.rail.join('–')}`);
    await size(1280, 800);
    await run(`document.querySelector('#setup [data-panel="connection"]').click(); await pause(200); return true;`);
    /* A port that cannot be one is said, with the caret in its field, and
       nothing is saved; the same account a second time is said too. */
    const port = await run(`const type = (id, value) => { $(id).value = value; $(id).dispatchEvent(new Event('input', { bubbles: true })); };
      const kept = $('f-port').value, said = [];
      for (const value of ['abc', '99999', '0']) { type('f-port', value); $('f-save').click(); await pause(200); said.push($('setup-error').hidden ? null : $('setup-error').textContent); }
      const out = { said, expected: t('setup.port.bad'), focus: document.activeElement.id, open: $('setup').open, stored: (await chrome.storage.local.get('config')).config.port };
      type('f-port', kept);
      $('f-add-account').click(); await pause(300);
      document.querySelector('input[name="source"][value="xtream"]').click();
      // The kind of connection is a ring beside its words, not a field's width.
      out.rings = [...document.querySelectorAll('input[name="source"]')].map((ring) => Math.round(ring.getBoundingClientRect().width));
      const { state } = await import('./js/state.js');
      for (const f of ['host', 'port', 'username', 'password']) type('f-' + f, state.config[f]);
      $('f-save').click(); await pause(300);
      out.twice = $('setup-error').hidden ? null : $('setup-error').textContent; out.exists = t('accounts.exists');
      out.accounts = ((await chrome.storage.local.get('accounts')).accounts || []).length;
      $('f-done').click(); await pause(200); $('f-discard')?.click(); await pause(200); if ($('setup').open) $('setup').close();
      return out;`);
    assert(port.said.every((text) => text === port.expected) && port.focus === 'f-port' && port.open && port.stored === String(MOCK_PORT), `ports that cannot be: ${JSON.stringify(port)}`);
    assert(port.twice === port.exists && port.accounts <= 1, `the same account added a second time: ${JSON.stringify({ said: port.twice, accounts: port.accounts })}`);
    assert(port.rings.length === 3 && port.rings.every((width) => width === 16), `the rings of the connection's kind are ${port.rings.join(', ')} px wide`);
    /* A portal's address typed into the playlist's field, and Save pressed
       with the field still in the focus, as the iPhone and iPad app makes
       that press: the form goes to the portal's fields and saves nothing. */
    const portal = await run(`$('btn-settings').click(); await pause(300); document.querySelector('#setup [data-panel="connection"]').click(); await pause(200);
      $('f-add-account').click(); await pause(300);
      document.querySelector('input[name="source"][value="m3u"]').click(); await pause(100);
      const before = ((await chrome.storage.local.get('accounts')).accounts || []).length;
      $('f-paste').focus(); $('f-paste').value = 'http://portal.example.test/stalker_portal/c/'; $('f-paste').dispatchEvent(new Event('input', { bubbles: true })); await pause(100);
      $('f-save').click(); await pause(400);
      const out = { mode: document.querySelector('input[name="source"]:checked').value, portal: $('f-portal').value, paste: $('f-paste').value, focus: document.activeElement.id,
        accounts: ((await chrome.storage.local.get('accounts')).accounts || []).length - before, open: $('setup').open };
      $('f-done').click(); await pause(200); $('f-discard')?.click(); await pause(200); if ($('setup').open) $('setup').close();
      return out;`);
    assert(portal.mode === 'stalker' && /stalker_portal/.test(portal.portal) && portal.paste === '' && portal.accounts === 0 && portal.open, `a portal's address in the playlist's field, saved without leaving it: ${JSON.stringify(portal)}`);
    /* The guide: the older days' menu beside the strip and not in it; a
       search that leaves no channel says so in the grid's place, with the
       way out; a name on two lines in the narrower column. */
    await openLiveList(page, 3);
    await run(`$('btn-guide').click(); return true;`);
    await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelectorAll('.epg-prog').length > 0`, 'the guide');
    await size(750, 380);
    const older = await run(`const menu = document.querySelector('select.epg-earlier'), strip = $('epg-days'), r = menu.getBoundingClientRect(), today = document.querySelector('.epg-day.active').getBoundingClientRect(), box = strip.getBoundingClientRect();
      return { inStrip: strip.contains(menu), width: Math.round(r.width), text: menu.options[0].textContent, today: today.left >= box.left - 1 && today.right <= box.right + 1, name: getComputedStyle(document.querySelector('.epg-chan-name')).whiteSpace };`);
    assert(!older.inStrip && older.width >= 70 && older.today && older.name === 'normal', `the guide's days in a window 750 px wide: ${JSON.stringify(older)}`);
    await size(1280, 800);
    const empty = await run(`const type = (value) => { $('search').value = value; $('search').dispatchEvent(new Event('input', { bubbles: true })); };
      type('zzqx'); await pause(900);
      const hint = $('epg-hint'), button = hint.querySelector('button');
      const seen = { shown: hint.getClientRects().length > 0, title: hint.querySelector('strong')?.textContent, expected: t('empty.nohits'), button: button?.textContent, clear: t('search.clear'), grid: $('epg-body').getClientRects().length > 0 };
      button?.click(); await pause(900);
      seen.back = { hint: hint.hidden, rows: document.querySelectorAll('.epg-chan-name').length, query: $('search').value };
      $('epg-close').click(); await pause(300);
      return seen;`);
    assert(empty.shown && empty.title === empty.expected && empty.button === empty.clear && !empty.grid && empty.back.hint && empty.back.rows > 0 && empty.back.query === '',
      `the guide with a search that leaves no channel: ${JSON.stringify(empty)}`);
    /* A window of one pane narrower than 427 px: the picture's box is the
       picture's shape, with no black band over and under it. */
    await playFirstChannel(page);
    await size(320, 700);
    const narrow = await run(`await pause(400); const r = $('videowrap').getBoundingClientRect(); return { width: Math.round(r.width), height: Math.round(r.height) };`);
    assert(narrow.width === 320 && Math.abs(narrow.height - 180) <= 1, `the picture's box in a pane 320 px wide: ${JSON.stringify(narrow)}`);
    await size(1280, 800);
    /* The bar under the picture: the format's words go first, the values
       stay whole while they fit; in a phone's width a sound track's
       selector names the language alone, and its list reads in full. */
    await playEpisodeRow(page, 2);
    await waitFor(page, `${PLAYING} && !document.getElementById('audio').hidden && document.getElementById('audio').options.length > 1`, 'the episode with two sound tracks', 40000);
    const BAR = `(() => { const bar = document.querySelector('.nowbar'), audio = document.getElementById('audio'), option = audio.selectedOptions[0];
      return { width: innerWidth, nolabel: bar.classList.contains('nolabel'), tight: bar.classList.contains('tight'), label: option.label, text: option.textContent, mode: document.getElementById('mode').getBoundingClientRect().width }; })()`;
    const bars = [];
    for (const width of [1280, 1240, 1200, 1160, 1120]) { await size(width, 800); await sleep(300); bars.push(await evaluate(page, BAR)); }
    const step = bars.find((bar) => bar.nolabel && !bar.tight);
    await size(402, 778);
    await sleep(400);
    const phone = await evaluate(page, BAR);
    assert(step && step.label === step.text && step.mode > 90, `the bar under the picture between 1120 and 1280 px never dropped the format's words alone: ${JSON.stringify(bars.map((bar) => [bar.width, bar.nolabel, bar.tight]))}`);
    assert(phone.tight && phone.text.includes('(') && !phone.label.includes('(') && phone.text.startsWith(phone.label), `the sound's selector in a phone's width: ${JSON.stringify(phone)}`);
    await size(1280, 800);
    /* The menu's link out carries one mark, the item's own. */
    const link = await run(`const { playItem } = await import('./js/playing.js'); const { state } = await import('./js/state.js');
      playItem((await state.lib.ensureFull('movie'))[0]); await pause(2500);
      const item = ['imdb', 'tmdb', 'trailer'].map((name) => $('more-' + name)).find((node) => !node.hidden);
      return item ? item.querySelector('span').textContent : null;`);
    assert(link && !link.includes('↗'), `the menu's link out reads "${link}"`);
    await run(`$('btn-home').click(); return true;`);
    /* A finger held on a film opens its menu, as a right click does: WebKit
       sends no contextmenu for a finger, and a cover has no ⋯ of its own.
       A press that moves is a scroll, a short one is a tap, and the lift
       of the one that opened the menu plays nothing. */
    const hold = await run(`document.querySelector('[data-tab="movie"]').click(); await pause(1500);
      const { closeRowMenu } = await import('./js/rowmenu.js'); const { state } = await import('./js/state.js');
      const card = document.querySelector('#list .row'), r = card.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const fire = (type, dx = 0) => card.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 11, pointerType: 'touch', clientX: x + dx, clientY: y, button: 0 }));
      const menu = () => Boolean(document.querySelector('.row-menu')), was = state.playingSpec;
      const seen = { cover: card.classList.contains('card') };
      fire('pointerdown'); fire('pointermove', 30); await pause(800); seen.moved = menu(); fire('pointerup');
      fire('pointerdown'); await pause(200); fire('pointerup'); await pause(600); seen.short = menu();
      fire('pointerdown'); await pause(800); seen.held = menu(); fire('pointerup'); card.click(); await pause(400);
      seen.kept = menu(); seen.played = state.playingSpec !== was || !$('detail').hidden;
      closeRowMenu(); $('btn-home').click(); return seen;`);
    assert(!hold.moved && !hold.short && hold.held && hold.kept && !hold.played, `a finger held on a film: ${JSON.stringify(hold)}`);
    /* A favourite's star is gold under the pointer too. A finger leaves
       the hover on what it tapped: a film starred on an iPad kept a white
       star, and so did a category's in the sidebar. */
    for (const [what, pick] of [['a film', '#list .row .card-star'], ['a category', '#groups button.group-star']]) {
      const at = await run(`document.querySelector('[data-tab="movie"]').click(); await pause(1200);
        const star = document.querySelector(${JSON.stringify(pick)}); star.scrollIntoView({ block: 'center' }); if (!star.classList.contains('on')) star.click(); await pause(400);
        const now = document.querySelector(${JSON.stringify(pick + '.on')}), r = now.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, colour: getComputedStyle(now).color };`);
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y });
      await sleep(300);
      const star = await run(`const now = document.querySelector(${JSON.stringify(pick + '.on')}); const out = { hover: now.matches(':hover'), colour: getComputedStyle(now).color }; now.click(); await pause(300); return out;`);
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 });
      // The colour it has at rest, whichever theme the browser's system gives (gold is another in the light one).
      assert(star.hover && star.colour === at.colour && !/^rgb\((\d+), \1, \1\)$/.test(star.colour), `the star of ${what} in the favourites, under the pointer: ${JSON.stringify(star)}, at rest ${at.colour}`);
    }
    await run(`$('btn-home').click(); return true;`);
    /* The message strip is swiped away, and its button keeps its press. A
       reminder's lay over the bar under the picture for a minute, with its
       button the only way of being rid of it. */
    const strip = await run(`const { toast } = await import('./js/toast.js'); const bar = $('toast');
      const fire = (type, x, y, target = bar) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, button: 0 }));
      const drag = (dx, dy, target) => { const r = bar.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        fire('pointerdown', x, y, target); fire('pointermove', x + dx / 2, y + dy / 2, target); const moved = bar.style.translate; fire('pointerup', x + dx, y + dy, target); return moved; };
      let pressed = 0; const show = () => toast('A reminder', { action: { label: 'Watch', onClick: () => { pressed += 1; } }, duration: 60000 });
      const seen = {};
      show(); drag(8, 0); seen.slip = !bar.hidden;
      seen.followed = drag(90, 0); seen.sideways = bar.hidden;
      show(); drag(0, -80); seen.upwards = !bar.hidden; drag(0, 40); seen.downwards = bar.hidden;
      show(); const button = bar.querySelector('.toast-action'); drag(-90, 0, button); button.click(); seen.swipedOnButton = bar.hidden && pressed === 0;
      show(); bar.querySelector('.toast-action').click(); seen.press = bar.hidden && pressed === 1;
      seen.left = bar.style.translate === '' && bar.style.opacity === '';
      return seen;`);
    assert(strip.slip && strip.sideways && strip.downwards && strip.upwards, `the strip under a swipe: ${JSON.stringify(strip)}`);
    assert(strip.followed && strip.followed !== '0px' && strip.left, `the strip follows the finger and is left as it was: ${JSON.stringify(strip)}`);
    assert(strip.swipedOnButton && strip.press, `the strip's button under a swipe and a press: ${JSON.stringify(strip)}`);
    /* Where nothing hovers, a strip that was touched goes by itself all
       the same: WebKit keeps :hover on what was touched last, and the
       strip waited for a pointer to leave it that was never there. */
    await page.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    try {
      const where = await run(`const { toast } = await import('./js/toast.js'); toast('Touched and left', { duration: 400 }); await pause(50);
        const r = $('toast').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: where.x, y: where.y });
      await sleep(1900);
      const touched = await run(`const bar = $('toast'); const seen = { hovered: bar.matches(':hover'), coarse: matchMedia('(hover: none)').matches, gone: bar.hidden }; bar.hidden = true; return seen;`);
      assert(touched.coarse && touched.gone, `a strip that was touched, where nothing hovers: ${JSON.stringify(touched)}`);
    } finally {
      await page.call('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {});
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 }).catch(() => {});
    }
    return { ok: true, detail: `Settings opens at its beginning in a low window, and on its last section with that section's name in sight; "${port.expected}" for abc, 99999 and 0, "${port.exists}" for an account added twice; the message strip is swiped away sideways and downwards and its button keeps its press; the older days' menu ${older.width} px wide beside the strip, today whole in it; a search with no channel says "${empty.title}" in the guide with ${empty.button}; a picture ${narrow.width} × ${narrow.height} in a pane 320 px wide; the bar under the picture drops the format's words alone at ${step.width} px, and a phone's reads "${phone.label}" for "${phone.text}"; the menu's link reads "${link}"` };
  } finally {
    await page.call('Emulation.setEmulatedMedia', { features: [] }).catch(() => {});
    await size(1280, 800);
  }
}

/**
 * "Filter channels", "Filter movies" and "Filter series" are open the first time and say
 * their state the same way: the name, a dot while they narrow the list,
 * and "shown / total".
 */
/**
 * Every focus ring in sight. A ring is drawn outside its element, and a
 * scroller cuts what passes its padding, a neighbour laid over it hides
 * it, a page that overflows the window by a few pixels scrolls it away:
 * the account's Add, Settings' fields at the panel's edges, the folds'
 * headings, the guide's days under the strip's arrows, a cover at the top
 * of the details lost a side or all of it. Each element Tab reaches is
 * focused, its ring painted a colour nothing else on the page has, and a
 * screenshot of it read: on each side, most of the ring's middle 60 % must
 * show. A link that wraps onto two lines is left out: its ring follows
 * each line, not one box.
 */
export async function focusrings(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const js = (expression) => evaluate(page, expression, { gesture: true }).catch((err) => { throw new Error(`${err.message} in ${expression.slice(0, 90)}`); });
  const COLLECT = `(() => {
    if (!document.getElementById('ring-probe')) { const s = document.createElement('style'); s.id = 'ring-probe'; s.textContent = ':focus-visible { outline-color: #ff00ff !important; }'; document.head.append(s); }
    const scope = document.querySelector('dialog[open]') || document;
    window.__rings = [...scope.querySelectorAll('button, select, summary, a[href], input, textarea, [tabindex]')].filter((n) => {
      if (n.disabled || n.closest('[hidden], [inert]') || n.tabIndex < 0 || n.getClientRects().length !== 1) return false;
      const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
      return r.width >= 1 && r.height >= 1 && cs.visibility !== 'hidden'; });
    return window.__rings.length; })()`;
  // After the browser's own scroll and the one js/sidescroll.js adds.
  const focus = (i) => `(async () => { const n = window.__rings[${i}]; n.focus(); await new Promise((r) => setTimeout(r, 120));
    if (document.activeElement !== n || !n.matches(':focus-visible')) return null;
    const cs = getComputedStyle(n); if (cs.outlineStyle === 'none' || parseFloat(cs.outlineWidth) < 1) return null;
    const r = n.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
    const name = (x) => x.tagName.toLowerCase() + (x.id ? '#' + x.id : x.classList.length ? '.' + [...x.classList].slice(0, 2).join('.') : '');
    const p = []; for (let x = n; x && p.length < 3; x = x.parentElement) p.unshift(name(x));
    return { name: p.join(' > '), l: r.left, t: r.top, r: r.right, b: r.bottom, w: parseFloat(cs.outlineWidth), o: parseFloat(cs.outlineOffset), vw: innerWidth, vh: innerHeight }; })()`;
  const lost = new Map();
  let looked = 0;
  const look = async (label) => {
    // A key first: the focus that follows shows its ring (:focus-visible).
    for (const type of ['keyDown', 'keyUp']) await page.call('Input.dispatchKeyEvent', { type, key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
    const count = await js(COLLECT);
    for (let i = 0; i < count; i++) {
      const g = await js(focus(i));
      if (!g) continue;
      looked++;
      const out = g.o + g.w;
      const box = { x: Math.max(0, Math.floor(g.l - out - 1)), y: Math.max(0, Math.floor(g.t - out - 1)) };
      box.width = Math.min(g.vw, Math.ceil(g.r + out + 1)) - box.x;
      box.height = Math.min(g.vh, Math.ceil(g.b + out + 1)) - box.y;
      if (box.width < 2 || box.height < 2) continue;
      const { data } = await page.call('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } });
      const img = decodePng(Buffer.from(data, 'base64'));
      const ring = (x, y) => {
        x = Math.round(x - box.x); y = Math.round(y - box.y);
        if (x < 0 || y < 0 || x >= img.width || y >= img.height) return false;
        const at = (y * img.width + x) * 3;
        return img.rgb[at] > 180 && img.rgb[at + 1] < 110 && img.rgb[at + 2] > 180;
      };
      const missing = (side) => {
        let miss = 0, n = 0;
        for (let f = 0.2; f <= 0.8; f += 0.05) {
          n++;
          let hit = false;
          for (let d = -0.5; d <= g.w + 0.5 && !hit; d += 0.5) {
            const point = { top: [g.l + (g.r - g.l) * f, g.t - out + d], bottom: [g.l + (g.r - g.l) * f, g.b + out - d - 1],
              left: [g.l - out + d, g.t + (g.b - g.t) * f], right: [g.r + out - d - 1, g.t + (g.b - g.t) * f] }[side];
            hit = ring(...point);
          }
          if (!hit) miss++;
        }
        return miss / n;
      };
      const sides = ['top', 'right', 'bottom', 'left'].filter((side) => missing(side) > 0.3);
      if (sides.length) {
        const key = `${g.name} (${sides.join(', ')})`;
        if (!lost.has(key)) lost.set(key, []);
        lost.get(key).push(label);
      }
    }
    await js(`document.activeElement?.blur(), true`);
  };
  const closeDialogs = async () => { await js(`(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); return true; })()`); await sleep(200); };
  try {
    for (const width of [1280, 760, 400]) {
      await page.call('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
      await sleep(400);
      await openLiveList(page, 2);
      await sleep(500);
      await look(`${width} channels`);
      await js(`document.querySelector('#list .row').click(), true`);
      await sleep(1500);
      await look(`${width} a channel playing`);
      await js(`document.getElementById('btn-guide').click(), true`);
      await waitFor(page, `document.querySelector('main.guide')`, 'the guide');
      await sleep(800);
      await look(`${width} the guide`);
      await js(`document.getElementById('epg-close').click(), true`);
      await sleep(500);
      for (const tab of ['movie', 'series', 'fav', 'recent']) {
        await js(`document.querySelector('#tabs [data-tab="${tab}"]').click(), true`);
        await sleep(1200);
        await look(`${width} ${tab}`);
        if (tab === 'movie' || tab === 'series') {
          await waitFor(page, `document.querySelector('#list .row')`, `the ${tab} rows`);
          await js(`document.querySelector('#list .row').click(), true`);
          await sleep(1500);
          await look(`${width} ${tab} details`);
        }
      }
      await openLiveList(page, 2);
      await js(`document.getElementById('btn-settings').click(), true`);
      await waitFor(page, `document.getElementById('setup').open`, 'Settings');
      for (const panel of ['connection', 'general', 'playback', 'subs', 'account']) {
        await js(`document.getElementById('tab-${panel}').click(), true`);
        await sleep(400);
        await look(`${width} Settings ${panel}`);
      }
      await closeDialogs();
      await js(`document.getElementById('btn-countries').click(), true`);
      await waitFor(page, `document.getElementById('countries').open`, 'Filter countries');
      await look(`${width} Filter countries`);
      await closeDialogs();
      await js(`document.getElementById('btn-help').click(), true`);
      await sleep(600);
      await look(`${width} Help`);
      await closeDialogs();
    }
  } finally {
    await closeDialogs().catch(() => {});
    await js(`document.getElementById('ring-probe')?.remove(), true`).catch(() => {});
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }).catch(() => {});
  }
  assert(looked > 200, `only ${looked} focus rings looked at`);
  assert(!lost.size, `rings not wholly in sight:\n${[...lost].map(([what, where]) => `  ${what}: ${where.join(', ')}`).join('\n')}`);
  return { ok: true, detail: `${looked} focus rings in the lists, the guide, the details, Settings and the dialogs at 1280, 760 and 400 px, each in sight on all four sides` };
}

/**
 * The credentials never show: not on screen, not in a message, not in the
 * tab's title, not in a tooltip, not in the console — through playback and
 * through the failures whose messages name what went wrong. Xtream puts the
 * user name and password into every stream address, so an error that quotes
 * the address it tried would hand them to anyone looking at the screen.
 */
export async function noleak(page) {
  const LEAKS = [`/${USER}/${PASS}/`, `password=${PASS}`, `${USER}:${PASS}@`];
  const seen = [];
  await evaluate(page, `(() => {
    window.__said = [];
    for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
      const real = console[level].bind(console);
      console[level] = (...args) => { try { window.__said.push(args.map((a) => a instanceof Error ? a.stack : typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')); } catch {} real(...args); };
    }
    addEventListener('error', (e) => window.__said.push(String(e.message)));
    addEventListener('unhandledrejection', (e) => window.__said.push(String(e.reason?.stack || e.reason)));
  })()`);
  const look = async (step) => {
    const text = await evaluate(page, `[document.title, document.body.innerText,
      ...[...document.querySelectorAll('[title],[aria-label]')].map((e) => (e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || '')),
      location.href].join('\\n')`);
    seen.push({ step, text });
  };
  const failing = async (variable, clickRow, step) => {
    process.env[variable] = '1';
    try { await failureAfterClick(page, clickRow, 30000); await sleep(1500); await look(step); }
    finally { process.env[variable] = ''; }
  };
  await playFirstChannel(page);
  await look('a channel playing');
  await failing('KEPULI_MOCK_CHANNEL_REFUSED', clickFirstChannel(page), 'a channel refused');
  await failing('KEPULI_MOCK_BAD_GATEWAY', clickFirstChannel(page), 'a bad gateway');
  await failing('KEPULI_MOCK_REFUSED_FILE', clickFirstEpisode(page), 'an episode refused');
  await evaluate(page, `document.getElementById('btn-settings').click()`);
  await waitFor(page, `document.getElementById('setup').open`, 'settings');
  await evaluate(page, `document.getElementById('tab-account').click()`);
  await sleep(800);
  await look('Settings › Account & data');
  await evaluate(page, `document.getElementById('setup').close()`);
  const said = await evaluate(page, `window.__said.join('\\n')`);
  seen.push({ step: 'the console', text: said });
  const found = seen.flatMap(({ step, text }) => LEAKS.filter((l) => text.includes(l)).map((l) => `${step}: "${l}"`));
  if (found.length) throw new Error(`the credentials showed: ${found.join('; ')}`);
  return { ok: true, detail: `${seen.length} places looked at (screen, title, tooltips, address, console) through playback, three failures and Account & data: no user name and password` };
}

/**
 * A provider-sized catalogue: 50,000 films more in one category. The list
 * of them is fetched and drawn, scrolled from top to bottom, searched, and
 * the page's memory read — each against a bound well above what this
 * machine takes, so that the scenario fails on a regression (a list that
 * stops being virtual, a search that walks the DOM, a leak) rather than on
 * a slow day. The numbers are reported every run.
 */
export async function perf(page) {
  const N = 50000;
  const BOUNDS = { listMs: 20000, frameP95Ms: FRAME_BOUND, searchMs: 4000, heapMb: 400 };
  const count = `Number((document.getElementById('listinfo').textContent.match(/[\\d,.\\s ]+/) || ['0'])[0].replace(/[^\\d]/g, ''))`;
  process.env.KEPULI_MOCK_BULK = String(N);
  try {
    await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
    await click(page, '#groups', 'Nordic');
    const t0 = Date.now();
    await evaluate(page, `document.getElementById('btn-refresh').click()`);
    await waitFor(page, `${count} >= ${N}`, `the ${N} films in the list`, 60000);
    const listMs = Date.now() - t0;
    await evaluate(page, `document.querySelector('button[aria-label="Show as a list"]')?.click()`);
    await sleep(500);
    // Scrolled through in sixty steps, a frame each; the frames' lengths measured.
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
    const frameP95Ms = sorted[Math.floor(sorted.length * 0.95)];
    const rowsInDom = await evaluate(page, `document.querySelectorAll('#list .row').length`);
    // A search over the whole catalogue, for a film from its middle, which
    // the list at its top does not show.
    await evaluate(page, `document.getElementById('list').scrollTop = 0`);
    await sleep(300);
    const s0 = Date.now();
    await evaluate(page, `(() => { const s = document.getElementById('search'); s.focus(); s.value = 'Archive Film 25017'; s.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await waitFor(page, `[...document.querySelectorAll('#list .row')].some((r) => r.textContent.includes('Archive Film 25017')) && ${count} < 100`, 'the search result', 30000);
    const searchMs = Date.now() - s0;
    await evaluate(page, `document.getElementById('search-clear')?.click()`);
    const heapMb = await evaluate(page, `performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0`);
    const got = { listMs, frameP95Ms: Math.round(frameP95Ms), searchMs, heapMb, rowsInDom };
    const over = Object.entries(BOUNDS).filter(([k, bound]) => got[k] > bound).map(([k, bound]) => `${k} ${got[k]} > ${bound}`);
    if (rowsInDom > 400) over.push(`${rowsInDom} rows in the DOM: the list is not virtual any more`);
    if (over.length) throw new Error(`over the bounds: ${over.join('; ')}`);
    return { ok: true, detail: `${N} films more: list ${listMs} ms, scroll p95 frame ${got.frameP95Ms} ms (${frames.length} frames, ${rowsInDom} rows in the DOM), search ${searchMs} ms, heap ${heapMb} MB` };
  } finally {
    process.env.KEPULI_MOCK_BULK = '';
    await evaluate(page, `document.getElementById('btn-refresh').click()`).catch(() => {});
  }
}

const MEASURE_OVERFLOW = `(() => {
  const canvas = document.createElement('canvas').getContext('2d');
  const textWidth = (el, text) => { const s = getComputedStyle(el); canvas.font = s.font; return canvas.measureText(text).width; };
  const place = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.body && parts.length < 3; n = n.parentElement) {
      parts.unshift(n.id ? '#' + n.id : n.tagName.toLowerCase() + (n.classList.length ? '.' + [...n.classList].join('.') : ''));
      if (n.id) break;
    }
    return parts.join(' > ');
  };
  const visible = (el) => {
    if (!el.getClientRects().length) return false;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'contents') return false;
    // Behind a modal dialog nothing can be read; only the dialog counts.
    const modal = [...document.querySelectorAll('dialog[open]')].pop();
    return !modal || modal.contains(el);
  };
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const meantToCut = (el) => {
    const s = getComputedStyle(el);
    return s.textOverflow === 'ellipsis' || /auto|scroll/.test(s.overflowX) || s.webkitLineClamp !== 'none';
  };
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|SVG|svg|PATH|path|VIDEO|CANVAS|OPTION|BR)$/.test(el.tagName) || !visible(el)) continue;
    const s = getComputedStyle(el);
    if (s.display === 'inline') continue;
    let need = 0, have = el.clientWidth, text = '';
    if (el.tagName === 'SELECT') {
      const o = el.selectedOptions[0]; if (!o) continue;
      // A select that is its mark alone (the list's order) draws its name
      // in no colour: there is no text to be cut.
      if (s.webkitTextFillColor === 'rgba(0, 0, 0, 0)') continue;
      text = o.textContent;
      // The app's selects draw their arrow in their right padding; a native
      // one takes about 20 px of the box for it.
      need = textWidth(el, text);
      have = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - (s.appearance === 'none' ? 0 : 20);
    } else if (el.tagName === 'INPUT' && el.placeholder && !el.value && /^(text|search|url|password|)$/.test(el.type)) {
      // A field's hint may end in an ellipsis where it is longer than the
      // field (css/last.css sets text-overflow on inputs); the hint is a hint.
      if (meantToCut(el)) continue;
      text = el.placeholder;
      need = textWidth(el, text);
      have = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    } else if (ownText(el) || el.matches('button, [role=tab], .row, .chip')) {
      if (meantToCut(el)) continue;
      text = el.textContent.trim();
      if (!text) continue;
      need = el.scrollWidth; have = el.clientWidth;
    } else continue;
    // Visually hidden live regions (1 px, clipped) are for screen readers.
    if (el.offsetWidth <= 2 || el.offsetHeight <= 2) continue;
    if (have > 0 && need > have + 1) out.push({ place: place(el), text: text.replace(/\\s+/g, ' ').slice(0, 60), need: Math.round(need), have: Math.round(have) });
  }
  return out;
})()`;

export async function pseudo(page, { target }) {
  // The test Chrome lives on between runs, and its tab with whatever
  // address the last scenario left: the parameter is set on the bare page and
  // taken off again at the end, so that no later scenario runs pseudo.
  const plain = bare(target.url).split('?')[0];
  try {
    return await pseudoViews(page, plain);
  } finally {
    await page.call('Page.navigate', { url: plain }).catch(() => {});
    await sleep(500);
  }
}

async function pseudoViews(page, plain) {
  // KEPULI_OVERFLOW_LANG=fi (or de, hu…): the same walk in a real language
  // instead of the pseudo text, to see whether what the pseudo text finds
  // happens there too. ?pseudo=0 is inert; it only tells the new page from
  // the old one.
  const lang = process.env.KEPULI_OVERFLOW_LANG;
  const query = lang ? '?pseudo=0' : '?pseudo=1';
  if (lang) await evaluate(page, `chrome.storage.local.get('settings').then(({ settings }) => chrome.storage.local.set({ settings: { ...settings, lang: ${JSON.stringify(lang)} } }))`);
  await page.call('Page.navigate', { url: `${plain}${query}` });
  await sleep(1000);
  // The old page is connected too until the new one has replaced it.
  await waitFor(page, `location.search === '${query}' && ${CONNECTED}`, 'the connection');
  await evaluate(page, `document.querySelector('dialog[open]')?.close()`);
  if (lang) await waitFor(page, `document.documentElement.lang.startsWith(${JSON.stringify(lang)})`, `the language ${lang}`, 5000);
  else await waitFor(page, `document.getElementById('tab-live').textContent.trim().startsWith('[')`, 'pseudo-localised tabs', 5000);
  const seen = [], views = [];
  const look = async (view) => {
    views.push(view);
    await sleep(600);
    for (const o of await evaluate(page, MEASURE_OVERFLOW)) seen.push({ view, ...o });
    // KEPULI_PSEUDO_SHOTS=<dir>: a picture of every view, to look at what the
    // measuring cannot judge (text wrapped onto a line too many, cut at the top).
    if (process.env.KEPULI_PSEUDO_SHOTS) {
      const fs = await import('node:fs');
      fs.mkdirSync(process.env.KEPULI_PSEUDO_SHOTS, { recursive: true });
      const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(`${process.env.KEPULI_PSEUDO_SHOTS}/${view.replace(/[^\w]+/g, '-')}.png`, Buffer.from(data, 'base64'));
    }
  };
  await look('start page');
  await openLiveList(page, 3);
  await look('channels');
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await waitFor(page, `document.querySelectorAll('#list .row, #list .cover, #list [role=option]').length > 0`, 'the films');
  await look('films');
  await evaluate(page, `document.querySelector('#tabs [data-tab="series"]').click()`);
  await click(page, '#groups', 'Nordic Noir');
  await click(page, '#list', 'Silent Fjord');
  await look('a series');
  await openLiveList(page, 3);
  await evaluate(page, `document.getElementById('btn-guide').click()`);
  await waitFor(page, `document.getElementById('main').classList.contains('guide') && document.querySelectorAll('#epg-chans-inner .epg-chan').length > 3`, 'the guide');
  await look('programme guide');
  await evaluate(page, `document.getElementById('epg-close').click()`);
  await evaluate(page, `document.getElementById('btn-settings').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('setup').open`, 'the settings dialog', 5000);
  for (const panel of await evaluate(page, `[...document.querySelectorAll('#setup-tabs [data-panel]')].map((b) => b.dataset.panel)`)) {
    await evaluate(page, `document.querySelector('#setup-tabs [data-panel="${panel}"]').click()`);
    await look(`Settings › ${panel}`);
  }
  await evaluate(page, `document.getElementById('setup').close()`);
  await evaluate(page, `document.getElementById('btn-countries').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('countries').open`, 'Filter countries', 5000);
  await look('Filter countries');
  await evaluate(page, `document.getElementById('countries').close()`);
  await evaluate(page, `document.getElementById('btn-help').click()`, { gesture: true });
  await waitFor(page, `document.getElementById('help').open`, 'Help', 5000);
  await look('Help');
  await evaluate(page, `document.getElementById('help').close()`);
  const list = (items) => items.map((o) => `${o.view}: ${o.place} "${o.text}" ${o.need}>${o.have} px`).join('; ');
  const text = lang ? `the ${lang} text` : 'text 40 % longer';
  if (seen.length) throw new Error(`${seen.length} boxes overflow with ${text}: ${list(seen)}`);
  return { ok: true, detail: `${views.length} views at 1280×800 (${views.join(', ')}) with ${text}: nothing overflows` };
}

/**
 * The time from opening the player to its first channel rows, with the
 * catalogue cache empty (a new install, or a cache dropped by Refresh) and
 * with it full (every later start). The moment is taken in the page itself:
 * a script set before the page loads watches for the first row and notes
 * the frame after it, so that the numbers are not the driver's polling.
 * Three starts each, the median kept; the bounds are well above this
 * machine's numbers, for a start-up that has begun to wait on something.
 */
export async function startup(page, { target, requests }) {
  if (!DEVTOOLS_PORT) return { ok: true, detail: 'skipped in Firefox: needs a script set before the page loads, which the Marionette driver does not offer' };
  const BOUNDS = { coldMs: 5000, warmMs: 3000 };
  const origin = target.url.match(/^chrome-extension:\/\/[^/]+/)[0];
  // Without the Page domain enabled, the script is never run.
  await page.call('Page.enable');
  const { identifier } = await page.call('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const seen = () => { const row = document.querySelector('#list .row .row-name'); if (!row) return false;
      requestAnimationFrame(() => { window.__firstRows = { ms: Math.round(performance.now()), name: row.textContent.trim() }; }); return true; };
    const watch = new MutationObserver(() => { if (seen()) watch.disconnect(); });
    watch.observe(document, { childList: true, subtree: true });
  })()` });
  const start = async (cold) => {
    if (cold) {
      // The databases can only be deleted from a page that does not hold
      // them, as freshPlayer does.
      await page.call('Page.navigate', { url: `${origin}/css/player.css` });
      await sleep(500);
      await evaluate(page, `indexedDB.databases().then((dbs) => Promise.all(dbs.map((d) => new Promise((resolve) => {
        const req = indexedDB.deleteDatabase(d.name); req.onsuccess = req.onerror = req.onblocked = () => resolve(d.name); }))))`);
    }
    await evaluate(page, `chrome.storage.local.set({ ui: { tab: 'live' } })`);
    const asked = requests.length;
    await page.call('Page.navigate', { url: bare(target.url) });
    await sleep(300);
    const { ms, name } = await waitFor(page, `window.__firstRows`, `the first channel rows (${cold ? 'cold' : 'warm'})`, 30000);
    // A cold start must have fetched the channels from the server, or it
    // measured a cache that was not dropped.
    const fetched = requests.slice(asked).some((url) => /action=get_live_streams/.test(url));
    if (cold && !fetched) throw new Error('a cold start drew its rows without asking the server for the channels');
    names.add(name);
    return ms;
  };
  const names = new Set();
  const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  try {
    const cold = [], warm = [];
    for (let i = 0; i < 3; i++) cold.push(await start(true));
    for (let i = 0; i < 3; i++) warm.push(await start(false));
    const rows = await evaluate(page, `document.querySelectorAll('#list .row').length`);
    const got = { coldMs: median(cold), warmMs: median(warm) };
    const over = Object.entries(BOUNDS).filter(([k, bound]) => got[k] > bound).map(([k, bound]) => `${k} ${got[k]} > ${bound}`);
    if (over.length) throw new Error(`over the bounds: ${over.join('; ')} (cold ${cold.join(', ')} ms; warm ${warm.join(', ')} ms)`);
    return { ok: true, detail: `first channel rows drawn: cold cache ${got.coldMs} ms (${cold.join(', ')}), warm ${got.warmMs} ms (${warm.join(', ')}); ${rows} rows, the first ${[...names].join(' / ')}` };
  } finally {
    await page.call('Page.removeScriptToEvaluateOnNewDocument', { identifier }).catch(() => {});
  }
}

/**
 * The page's memory over a long session: about three minutes of live
 * channels with a zap every 20 seconds, then a film played with seeks
 * back and forth, then the first channel again. The JavaScript heap is
 * read after a garbage collection at the start and at the end, both with
 * the same channel playing, and the scenario fails when it has grown by
 * more than a generous bound: a player, a stream reader, a demuxer or a
 * listener that each zap or seek leaves behind adds up over an evening.
 * The DOM's nodes and listeners are reported beside it, and bounded too.
 */
export async function soak(page) {
  const ZAPS = Number(process.env.KEPULI_SOAK_ZAPS || 9), ZAP_EVERY_MS = 20000;
  const BOUNDS = { heapGrowthMb: 20, listenerGrowth: 300, nodeGrowth: 3000, zapP50Ms: 8000 };
  // A heap read after a full collection: what the page still holds, not
  // what it has not got round to freeing. Chrome's performance.memory is
  // rounded and lags, so the DevTools figure is used where there is one.
  const measure = async () => {
    try {
      await page.call('HeapProfiler.collectGarbage');
      await sleep(300);
      await page.call('HeapProfiler.collectGarbage');
      const heap = await page.call('Runtime.getHeapUsage');
      const dom = await page.call('Memory.getDOMCounters');
      return { heapMb: +(heap.usedSize / 1048576).toFixed(1), nodes: dom.nodes, listeners: dom.jsEventListeners };
    } catch {
      return { heapMb: await evaluate(page, `performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0`), nodes: 0, listeners: 0 };
    }
  };
  const playChannel = async (index) => {
    const name = await evaluate(page, `document.querySelectorAll('#list .row')[${index}].querySelector('.row-name').textContent.trim()`);
    const t0 = Date.now();
    await evaluate(page, `document.querySelectorAll('#list .row')[${index}].click()`, { gesture: true });
    await sleep(100);
    await waitFor(page, `${PLAYING} && document.getElementById('now-title').textContent.trim() === ${JSON.stringify(name)}`, `${name} playing`, 40000);
    return Date.now() - t0;
  };
  const liveFinland = async () => {
    await evaluate(page, `document.querySelector('#tabs [data-tab="live"]').click()`);
    await click(page, '#groups', 'Finland');
    await waitFor(page, `document.querySelectorAll('#list .row').length > 5`, 'the channels');
  };
  const steps = [];
  await watchErrors(page);
  await liveFinland();
  const channels = await evaluate(page, `document.querySelectorAll('#list .row').length`);
  await playChannel(0);
  await sleep(5000);
  const first = await measure();
  steps.push(`start ${first.heapMb}`);

  // The live part: a zap every twenty seconds, round the group's channels.
  const zaps = [];
  for (let i = 1; i <= ZAPS; i++) {
    const t0 = Date.now();
    zaps.push(await playChannel(i % Math.min(channels, 8)));
    await sleep(Math.max(0, ZAP_EVERY_MS - (Date.now() - t0)));
  }
  const afterLive = await measure();
  steps.push(`${ZAPS} zaps ${afterLive.heapMb}`);

  // A film with seeks: each one a jump outside what is buffered, waited
  // for until the picture moves again from there.
  await evaluate(page, `document.querySelector('#tabs [data-tab="movie"]').click()`);
  await click(page, '#groups', 'Nordic');
  await click(page, '#list', 'Northern Lights', { gesture: true });
  await waitFor(page, PLAYING, 'the film', 40000);
  const duration = await waitFor(page, `(() => { const d = document.getElementById('video').duration; return isFinite(d) && d > 0 ? d : 0; })()`, 'the film\'s duration');
  const SEEKS = [0.5, 0.15, 0.8, 0.35, 0.65, 0.05, 0.9, 0.25];
  for (const share of SEEKS) {
    const to = +(duration * share).toFixed(1);
    await evaluate(page, `document.getElementById('video').currentTime = ${to}`);
    await sleep(500);
    await waitFor(page, `(() => { const v = document.getElementById('video'); return ${PLAYING} && v.currentTime >= ${to} && v.currentTime < ${to} + 30; })()`, `the film from ${to} s`, 30000);
    await sleep(4000);
  }
  const afterFilm = await measure();
  steps.push(`film with ${SEEKS.length} seeks ${afterFilm.heapMb}`);

  // Back where it began, so that start and end are the same state.
  await liveFinland();
  await playChannel(0);
  await sleep(5000);
  const last = await measure();
  steps.push(`end ${last.heapMb}`);

  const thrown = await errorsSeen(page);
  const sorted = [...zaps].sort((a, b) => a - b);
  const got = { heapGrowthMb: +(last.heapMb - first.heapMb).toFixed(1), listenerGrowth: last.listeners - first.listeners,
    nodeGrowth: last.nodes - first.nodes, zapP50Ms: sorted[Math.floor(sorted.length / 2)] };
  const over = Object.entries(BOUNDS).filter(([k, bound]) => got[k] > bound).map(([k, bound]) => `${k} ${got[k]} > ${bound}`);
  if (thrown.length) over.push(`errors thrown: ${thrown.slice(0, 3).join(' | ')}`);
  const detail = `heap MB ${steps.join(', ')} (growth ${got.heapGrowthMb}); DOM nodes ${first.nodes} → ${last.nodes}, listeners ${first.listeners} → ${last.listeners}; zap to picture p50 ${got.zapP50Ms} ms, max ${sorted.at(-1)} ms; film ${Math.round(duration)} s`;
  if (over.length) throw new Error(`over the bounds: ${over.join('; ')}: ${detail}`);
  return { ok: true, detail };
}

/**
 * The hand-off to an external player, both ways. On a computer a one-item
 * playlist is downloaded; on Android (the user agent says so) an intent:
 * link hands the stream to VLC with the title and the position, and no file
 * is written. The anchor's click is caught, so nothing is downloaded or
 * left for another app here; that VLC plays what it is given was measured
 * on an Android emulator (Firefox 159, VLC 3.7.1).
 */
export async function handoff(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  await openLiveList(page, 3);
  const handOver = (android, iphone = false) => evaluate(page, `(async () => {
    const { state } = await import('./js/state.js');
    const { playItem } = await import('./js/playing.js');
    const { askExternal, playExternal } = await import('./js/externalui.js');
    const { t } = await import('./js/i18n.js');
    // On the prototype: Chrome ignores an own property on navigator.
    const agent = Object.getOwnPropertyDescriptor(Navigator.prototype, 'userAgent');
    if (${android}) Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => 'Mozilla/5.0 (Android 16; Mobile; rv:159.0) Gecko/159.0 Firefox/159.0', configurable: true });
    const clicks = [];
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { clicks.push({ href: this.href, download: this.download }); };
    try {
      const film = (await state.lib.ensureFull('movie')).find((f) => String(f.id) === '5000');
      playItem(film, { startAt: 42 });
      for (let i = 0; i < 100 && !state.playingSpec; i++) await new Promise((r) => setTimeout(r, 100));
      // The iPhone's WebKit as external.js tells it: ManagedMediaSource and
      // no MediaSource, once the film plays (its engines need the latter).
      // On window, the page's own global: Firefox runs this script in a
      // sandbox whose globalThis is another object, and what was taken
      // from that the page still had, so it handed the film over as a
      // computer does.
      const mediaSource = window.MediaSource;
      if (${iphone}) { delete window.MediaSource; window.ManagedMediaSource ??= class {}; }
      try {
        askExternal();
        const asked = document.getElementById('overlay-text').textContent;
        const button = [...document.querySelectorAll('#overlay-actions button')].map((b) => b.textContent)[0];
        playExternal();
        const told = document.getElementById('overlay-text').textContent;
        const title = document.getElementById('overlay-title').textContent;
        // Nothing on the page goes away here: VLC is taken for absent, and the App Store follows.
        if (${iphone}) await new Promise((r) => setTimeout(r, 2800));
        return { clicks, asked, told, title, button,
          texts: { confirm: t('ext.confirm.text'), confirmVlc: t('ext.confirm.vlc'), confirmIos: t('ext.confirm.vlc.ios'), handed: t('ext.handed.text'), handedVlc: t('ext.handed.vlc'), openVlc: t('ext.title.vlc'), handedTitleVlc: t('ext.handed.title.vlc') } };
      } finally {
        if (${iphone}) { window.MediaSource = mediaSource; delete window.ManagedMediaSource; }
      }
    } finally {
      HTMLAnchorElement.prototype.click = click;
      Object.defineProperty(Navigator.prototype, 'userAgent', agent);
    }
  })()`);
  const desktop = await handOver(false);
  assert(desktop.clicks.length === 1 && /^blob:/.test(desktop.clicks[0].href) && /\.m3u$/.test(desktop.clicks[0].download),
    `on a computer: ${JSON.stringify(desktop.clicks)}`);
  assert(desktop.asked === desktop.texts.confirm && desktop.told === desktop.texts.handed, `on a computer the overlay said "${desktop.asked}", then "${desktop.told}"`);
  const android = await handOver(true);
  const [intent] = android.clicks;
  assert(android.clicks.length === 1 && !intent.download
    && /^intent:\/\/[^#]+\/movie\/demo\/demo\/5000\.mp4#Intent;scheme=http;type=video\/\*;package=org\.videolan\.vlc;S\.title=[^;]+;l\.position=\d+000;S\.browser_fallback_url=[^;]+;end$/.test(intent.href),
    `on Android: ${JSON.stringify(android.clicks)}`);
  assert(android.asked === android.texts.confirmVlc && android.told === android.texts.handedVlc, `on Android the overlay said "${android.asked}", then "${android.told}"`);
  assert(android.button === android.texts.openVlc && android.title === android.texts.handedTitleVlc, `on Android the button said "${android.button}" and the title "${android.title}"`);
  const position = Number(/l\.position=(\d+)/.exec(intent.href)[1]) / 1000;
  // The iPhone: VLC's x-callback-url, no file, and VLC's App Store page
  // when nothing took the link (Orion offered "player.html, 127 bytes").
  const iphone = await handOver(false, true);
  const [vlc, store] = iphone.clicks;
  assert(iphone.clicks.length === 2 && !vlc.download && /^vlc-x-callback:\/\/x-callback-url\/stream\?url=http%3A%2F%2F[^&]+%2Fmovie%2Fdemo%2Fdemo%2F5000\.mp4$/.test(vlc.href)
    && /^https:\/\/apps\.apple\.com\/app\/vlc-media-player\/id650377962$/.test(store.href), `on the iPhone: ${JSON.stringify(iphone.clicks)}`);
  assert(iphone.asked === iphone.texts.confirmIos && iphone.told === iphone.texts.handedVlc && iphone.button === iphone.texts.openVlc,
    `on the iPhone the overlay said "${iphone.asked}", then "${iphone.told}", its button "${iphone.button}"`);
  return { ok: true, detail: `a computer downloads ${desktop.clicks[0].download}; Android hands VLC the film at ${position} s with no file, and the overlay names VLC; the iPhone hands VLC the address and, with no VLC, opens its App Store page` };
}

/**
 * The card about the Android app on the empty player's page
 * (js/appnotice.js): not before the third day, then until it is answered.
 * Opening the guide is no answer; No thanks and the cross are, for good.
 */
export async function appnotice(page) {
  const assert = (ok, detail) => { if (!ok) throw new Error(detail); };
  const stored = () => evaluate(page, `chrome.storage.local.get('ui').then((all) => all.ui.appNotice)`);
  const opened = async (/** @type {any} */ state) => {
    if (state) await evaluate(page, `chrome.storage.local.get('ui').then(({ ui }) => chrome.storage.local.set({ ui: { ...ui, tab: 'live', appNotice: ${JSON.stringify(state)} } }))`);
    await evaluate(page, `location.reload()`);
    await sleep(1000);
    await waitFor(page, CONNECTED, 'the player opened again');
    await waitFor(page, `!document.getElementById('idle-home').hidden || document.getElementById('overlay').classList.contains('idle')`, 'the start page');
    await sleep(700);
    return evaluate(page, `Boolean(document.querySelector('.app-notice'))`);
  };
  assert(!await opened({ days: 1, last: 'a day before' }), 'the card was there on the second day');
  assert((await stored()).days === 2, `the day was not counted: ${JSON.stringify(await stored())}`);
  for (const [name, button] of [['No thanks', '.app-notice .ghost'], ['the cross', '.app-notice .modal-close']]) {
    assert(await opened({ days: 2, last: 'a day before' }), 'no card on the third day');
    const guide = await evaluate(page, `(() => {
      const link = document.querySelector('.app-notice a');
      link.addEventListener('click', (event) => event.preventDefault());
      link.click();
      return { href: link.href, first: document.getElementById('idle-home').firstElementChild.className };
    })()`);
    assert(guide.href.startsWith('https://kepuli.tv/iptv-app-android/') && guide.first === 'app-notice', `the card: ${JSON.stringify(guide)}`);
    assert(await opened(null), 'the card went when only the guide had been opened');
    await evaluate(page, `document.querySelector('${button}').click()`);
    await waitFor(page, `!document.querySelector('.app-notice')`, `the card gone after ${name}`);
    await waitFor(page, `chrome.storage.local.get('ui').then((all) => all.ui.appNotice.answered === true)`, 'the answer kept');
    assert(!await opened(null), `the card came back after ${name}`);
  }
  return { ok: true, detail: 'from the third day, through the guide and a reload, gone for good after No thanks and after the cross' };
}
