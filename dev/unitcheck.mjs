#!/usr/bin/env node
// The pure functions, checked in Node without a browser: what goes in and
// what must come out. Fast, and a place for a case that once went wrong.
//
//   node dev/unitcheck.mjs
//
// Exit code 0 when every case holds, 1 otherwise.

// audio.js asks MediaSource what the browser takes, and Node has none.
// The stub says what Chrome and Firefox both say: AAC in an mp4 goes
// through as it is, nothing else does.
globalThis.MediaSource = { isTypeSupported: (type) => /mp4a\.40/.test(type) };

import { parseServer, parsePlaylistUrl, pastedKind, directSource, serverStamp, timeshiftUrl, streamUrl, playlistOf } from '../js/xtream.js';
import { safeUrl, decodeField, XtreamApi, ApiError } from '../js/api.js';
import { syncOffset, afterTail, isFile, ReconnectingLiveLoader, FILE_ANSWER } from '../js/liveloader.js';
import { spaced, nameCleaner, labelCodes, countryCodes, searchKey, searchTerms, matchesTerms, homeCountryCodes, homeGroup, viewerTags, episodeTitle, genericEpisode } from '../js/name.js';
import { Library, buildGroups, cacheTtl } from '../js/library.js';
import { channelKey, internationalChannels, isNationalTopic } from '../js/international.js';
import { present, presentGroup, presentTopic, nameParts, splitTags } from '../js/display.js';
import { ageMark, isAdultGroup, codeLabel, codeTopics, groupLabels, tagCode, tagTopics, topicCode, topicName, topicTag } from '../js/grouplabel.js';
import { unwrap, repeats, check as checkListings, readListings, CHROME_UNSUPPORTED } from './listings.mjs';
import { edgeDescription, otherBrowsers, certificationNotes, operationId, outcome, LANGUAGE_NAMES } from './edge-publish.mjs';
import { holds } from './glossarycheck.mjs';
import { channelLogo, slugify } from '../js/logos.js';
import { cueText, label as subtitleLabel } from '../js/subs.js';
import { undirected, subtitleLook, stepScale, pictureHeight, STYLES, MIN_SCALE, MAX_SCALE, DEFAULT_SCALE, SCALE_STEP, SIZE_SHARE, MIN_PX, MIN_LIFT, MAX_LIFT, DEFAULT_LIFT } from '../js/subdisplay.js';
import { describe, describeAll, label, preferred, route } from '../js/audio.js';
import { languageSummary, orderedLanguageNames, trackLanguage } from '../js/lang.js';
import { GENRE_TABLE, genreName, genreNames } from '../js/genres.js';
import { groupStartBefore, noteKeyTime } from '../js/remux.js';
import { LANGUAGES, LOCALES, keysOf, setLanguage, setRegion, regionalTag, localeTag, loadLanguage, supportedLanguage, t, pseudoText } from '../js/i18n.js';
import { setLocale, calendarDate, episodeCode, megabytes, amount, wholePercent, fileSize } from '../js/format.js';
import { pictureSize } from '../js/titleinfo.js';
import { ratingText } from '../js/rating.js';
import { channelPreferences, visibilityFilter, sortChannels, CHANNEL_SORTS } from '../js/channelprefs.js';
import { catchupAvailable, archiveDays, hourZoom, pinchStep, reminderDelay, sameChannels } from '../js/epggrid.js';
import { searchProgrammes, mergeSorted, searchableChannels, groupResults } from '../js/programmesearch.js';
import { Epg } from '../js/epg.js';
import { probeCacheTtl } from '../js/probe.js';
import { formatRoute, parseRoute } from '../js/route.js';
import { neighbourTile, scrubStep, towards } from '../js/listnavigation.js';
import { LIST_ORDERS, ORDER_SETTINGS, listOrder, orderTitles } from '../js/listorder.js';
import { titleWithoutYear, nameHasYear, nameTags, qualityMark, versionChoices, versionLabels, franchiseKey, relatedTitles, isNew, oneCopyEach } from '../js/titlemeta.js';
import { audioSpecificConfig, boxHeader, parseMoov } from '../js/mp4file.js';
import { parseM3u, parseExtinf, classify, dividerTitle, episodeOf, isDivider, nameCode, shortHash, xtreamPanel, fillCatchup, catchupAddress, playlistAddress, fullerList } from '../js/m3u.js';
import { parseXmltv, parseXmltvTime, decodeXml, settle, channelMatchKey } from '../js/xmltv.js';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let failed = 0;
let count = 0;
/** The player's stylesheets, as player.html links them, one after another. */
function stylesheets() {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
  return [...read('player.html').matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => read(m[1])).join('\n');
}

function check(what, actual, expected) {
  count++;
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) return;
  failed++;
  console.log(`FAIL  ${what}\n      got      ${a}\n      expected ${e}`);
}

/* ------------------------------------------------ xtream.js: parseServer */

const preferences = channelPreferences({ hiddenChannels: [1, '1'], hiddenCategories: ['sport'], pinned: ['3'], countries: ['Finland'], movieCategories: ['Drama', 'Drama'], channelOrder: ['9'] });
check('preferences keep ids as strings, once, and drop what is no longer kept',
  preferences, { hiddenChannels: ['1'], hiddenCategories: ['sport'], countries: ['Finland'], movieCategories: ['Drama'], seriesCategories: [],
    countriesMode: null, movieCategoriesMode: null, seriesCategoriesMode: null });
check('a filter mode is one of three, anything else none',
  [channelPreferences({ countriesMode: 'favorites' }).countriesMode, channelPreferences({ movieCategoriesMode: 'chosen' }).movieCategoriesMode, channelPreferences({ seriesCategoriesMode: 'some' }).seriesCategoriesMode],
  ['favorites', 'chosen', null]);
const channelRows = [{ k: 0, id: '1', cats: ['news'] }, { k: 0, id: '2', cats: ['sport', 'news'] },
  { k: 0, id: '3', cats: ['news'] }, { k: 1, id: '1' }, { k: 0, id: '4', cats: ['new'] }];
check('hidden channels and categories also filter overlapping categories, without hiding movies',
  channelRows.filter(visibilityFilter(preferences)).map((i) => `${i.k}:${i.id}`), ['0:3', '1:1', '0:4']);

// The list comes in alphabetically, so A–Z is what came in and Z–A its mirror.
const sortable = [{ id: '30', n: 'Alfa', num: 3 }, { id: '10', n: 'Beta', num: 1 }, { id: '20', n: 'Gamma', num: 2 }];
check('A–Z leaves the library order alone', sortChannels(sortable, 'az').map((c) => c.n), ['Alfa', 'Beta', 'Gamma']);
check('Z–A mirrors it', sortChannels(sortable, 'za').map((c) => c.n), ['Gamma', 'Beta', 'Alfa']);
check('the channel number is the provider’s own order', sortChannels(sortable, 'num').map((c) => c.n), ['Beta', 'Gamma', 'Alfa']);
check('a provider that sends no number leaves the stream id to stand for it',
  sortChannels([{ id: '30', n: 'Alfa' }, { id: '10', n: 'Beta' }], 'num').map((c) => c.n), ['Beta', 'Alfa']);
check('equal numbers keep the alphabetical order',
  sortChannels([{ id: 'x', n: 'Alfa' }, { id: 'y', n: 'Beta' }], 'num').map((c) => c.n), ['Alfa', 'Beta']);
check('an unknown sort is the library order', sortChannels(sortable, undefined).map((c) => c.n), ['Alfa', 'Beta', 'Gamma']);
{
  // The visible name decides: "FI: Yle" is Yle once the tag is off, and
  // goes after an untagged Alfa rather than before it.
  const tagged = [{ id: '1', n: 'FI: Yle TV1', num: 1 }, { id: '2', n: 'Alfa TV', num: 2 }, { id: '3', n: 'FI: MTV3', num: 3 }];
  const visible = (name) => name.replace(/^FI: /, '');
  check('the visible name puts the list in order', sortChannels(tagged, 'az', visible).map((c) => c.id), ['2', '3', '1']);
  check('and in reverse', sortChannels(tagged, 'za', visible).map((c) => c.id), ['1', '3', '2']);
  check('the channel number is not the name', sortChannels(tagged, 'num', visible).map((c) => c.id), ['1', '2', '3']);
  check('a label is handed the item as well', sortChannels(tagged, 'az', (name, item) => String(9 - Number(item.id))).map((c) => c.id), ['3', '2', '1']);
}

const now = Date.UTC(2026, 8, 6, 12);
check('archive duration extends the guide', archiveDays([{ archive: 3 }, { archive: 7 }, { archive: Infinity }]), 7);
check('channels without archives keep two days of guide history', archiveDays([]), 2);
check('current archived programme can start over', catchupAvailable({ archive: 7 }, { start: now - 3600e3, stop: now + 3600e3 }, now), true);
check('future programme cannot start over', catchupAvailable({ archive: 7 }, { start: now + 1, stop: now + 3600e3 }, now), false);
check('exact archive boundary is included', catchupAvailable({ archive: 7 }, { start: now - 7 * 86400e3, stop: now - 6 * 86400e3 }, now), true);
check('expired archive cannot play', catchupAvailable({ archive: 3 }, { start: now - 4 * 86400e3, stop: now - 3 * 86400e3 }, now), false);
check('no archive never offers start over', catchupAvailable({ archive: 0 }, { start: now - 1, stop: now + 1 }, now), false);
check('invalid programme has no archive action', catchupAvailable({ archive: 7 }, { start: now - 1, stop: NaN }, now), false);

{
  let active = 0, peak = 0, calls = 0;
  const fakeEpg = { cache: new Map(), isStale(id) { return !this.cache.has(String(id)); }, markUpdated() {},
    remember(id, entry) { this.cache.set(id, entry); }, api: {
    async fullEpg(id, { signal }) {
      calls++; active++; peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active--;
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      if (id === 'bad') throw new Error('Provider failed');
      const p = { start: now, stop: now + 1000, title: 'Aurora Cup', description: 'Live ICE hockey' };
      return [p, p, { ...p, start: now - 2000, stop: now - 1000 }];
    },
  } };
  const channels = [...Array.from({ length: 8 }, (_, i) => ({ id: String(i), epgId: 'epg', n: `Channel ${i}` })),
    { id: 'bad', epgId: 'epg', n: 'Bad channel' }, { id: 'none', n: 'No EPG' }];
  let report;
  await searchProgrammes(fakeEpg, channels, 'ice AURORA', { from: now, to: now + 2000, onProgress: (r) => { report = r; } });
  check('programme search caps parallel requests at four', peak, 4);
  check('programme search matches title and description, removes duplicates and old programmes', report.results.length, 8);
  check('programme search explicitly counts failed channels and skips channels without EPG', [report.done, report.total, report.failed], [9, 9, 1]);
  await searchProgrammes(fakeEpg, channels.slice(0, 8), 'cup', { from: now, to: now + 2000 });
  check('repeated programme search reuses full EPG tables', calls, 9);
  await searchProgrammes(fakeEpg, channels, 'channel 3', { from: now, to: now + 2000, onProgress: (r) => { report = r; } });
  check('programme search finds a channel by its name', report.results.map((r) => r.channel.id), ['3']);
  await searchProgrammes(fakeEpg, channels, 'channel 3 hockey', { from: now, to: now + 2000, onProgress: (r) => { report = r; } });
  check('programme search takes words from the channel and the programme together', report.results.map((r) => r.channel.id), ['3']);
  await searchProgrammes(fakeEpg, channels, 'channel 3 football', { from: now, to: now + 2000, onProgress: (r) => { report = r; } });
  check('programme search still needs every word somewhere', report.results.length, 0);
  {
    const a = { id: 1, n: 'A' }, b = { id: 2, n: 'B' };
    const at = (channel, start) => ({ channel, programme: { start } });
    check('programme results are grouped by channel, the earliest channel first, each in time order',
      groupResults([at(b, 1), at(a, 2), at(b, 3), at(a, 4)]).map((x) => (x.programme ? x.programme.start : `${x.channel.n}${x.count}`)),
      ['B2', 1, 3, 'A2', 2, 4]);
    const many = [1, 2, 3, 4, 5].map((n) => at(a, n));
    const shape = (items) => items.map((x) => (x.programme ? x.programme.start : x.more ? `more${x.more}` : `${x.channel.n}${x.count}${x.open ? '+' : '-'}`));
    check('a channel with many results shows its first three and offers the rest', shape(groupResults(many)), ['A5-', 1, 2, 3, 'more5']);
    check('a channel opened in full shows every result', shape(groupResults(many, new Set(['1']))), ['A5+', 1, 2, 3, 4, 5]);
  }
  const abort = new AbortController();
  fakeEpg.cache.clear(); calls = 0;
  const running = searchProgrammes(fakeEpg, channels, 'cup', { signal: abort.signal, from: now, to: now + 2000 });
  abort.abort(); await running;
  check('cancelled programme search stops queued requests and does not cache late responses', [calls, fakeEpg.cache.size], [4, 0]);
}

const server = (text, expected) => check(`parseServer(${JSON.stringify(text)})`, parseServer(text), expected);

server('', null);
server('   ', null);
server('example.tv', { host: 'example.tv' });
server(' example.tv ', { host: 'example.tv' });
server('example.tv/', { host: 'example.tv' });
server('example.tv:8080', { host: 'example.tv', port: '8080' });
server('192.168.1.10:8080', { host: '192.168.1.10', port: '8080' });
server('http://example.tv:8080', { host: 'example.tv', scheme: 'http', port: '8080' });
server('http://example.tv', { host: 'example.tv', scheme: 'http', port: '80' });
server('https://example.tv', { host: 'example.tv', scheme: 'https', port: '443' });
server('https://Example.TV:8443/', { host: 'example.tv', scheme: 'https', port: '8443' });
server('http://[::1]:8080', { host: '[::1]', scheme: 'http', port: '8080' });
server('http://example.tv:8080/player_api.php?username=u&password=p',
       { host: 'example.tv', scheme: 'http', port: '8080', username: 'u', password: 'p' });
server('http://example.tv:8080/get.php?username=u&password=p&type=m3u_plus&output=ts',
       { host: 'example.tv', scheme: 'http', port: '8080', username: 'u', password: 'p' });
server('http://example.tv:8080/get.php?username=u', { host: 'example.tv', scheme: 'http', port: '8080' });
server('ftp://example.tv', null);
server('http://', null);

check('subscription URL decodes credential components and preserves the port',
  parsePlaylistUrl('http://example.test:8080/get.php?username=demo%2Buser&password=p%26%3D%2B&type=m3u_plus&output=ts'),
  { scheme: 'http', host: 'example.test', port: '8080', username: 'demo+user', password: 'p&=+' });
const entered = parsePlaylistUrl('http://example.test:8080/get.php?username=u&password=p%26q&type=m3u&output=hls');
check('an Xtream account\'s playlist is the address that was pasted', playlistOf(entered, ' http://example.test:8080/get.php?username=u&password=p%26q&type=m3u&output=hls '), 'http://example.test:8080/get.php?username=u&password=p%26q&type=m3u&output=hls');
check('and the usual one when nothing was, or another account was', [playlistOf(entered), playlistOf(entered, 'http://example.test:8080/get.php?username=other&password=p'), playlistOf(entered, 'http://example.test:8080/player_api.php?username=u&password=p%26q')],
  Array(3).fill('http://example.test:8080/get.php?username=u&password=p%26q&type=m3u_plus&output=ts'));
check('subscription URL uses the HTTPS default port', parsePlaylistUrl('https://example.test/get.php?username=u&password=p')?.port, '443');
check('subscription URL requires both credentials', parsePlaylistUrl('https://example.test/get.php?username=u'), null);
// Providers send the guide's address too, and some viewers paste that one:
// the server and credentials are the same whatever script it names.
check('the guide\'s xmltv.php address is a subscription too', [pastedKind('http://example.test:8080/xmltv.php?username=u&password=p'), parsePlaylistUrl('http://example.test:8080/xmltv.php?username=u&password=p')?.host], ['xtream', 'example.test']);
check('subscription URL rejects unsupported protocols', parsePlaylistUrl('ftp://example.test/get.php?username=u&password=p'), null);

// The first field in Settings sends a pasted address to the form it
// belongs to.
check('a pasted address finds its way of connecting', [
  'http://example.test:8080/get.php?username=u&password=p&type=m3u_plus',
  ' https://example.test/player_api.php?username=u&password=p ',
  'http://example.test:8080/c/',
  'http://example.test/stalker_portal/c/index.html',
  'http://example.test/portal.php',
  'http://example.test/list.m3u8',
  'https://example.test/get.php?username=u',
  'example test',
  'ftp://example.test/list.m3u',
  '',
].map(pastedKind), ['xtream', 'xtream', 'stalker', 'stalker', 'stalker', 'm3u', 'm3u', null, null, null]);

/* ------------------------------------------------------- api.js: safeUrl */

const TMDB = 'https://image.tmdb.org/t/p/w600_and_h900_bestv2';
check('a poster address that stops at the folder is not requested', safeUrl(TMDB), null);
check('the same address with the file on the end', safeUrl(`${TMDB}/cuFPxoFopAjFUz4oIMUzpzeTA8I.jpg`),
  `${TMDB}/cuFPxoFopAjFUz4oIMUzpzeTA8I.jpg`);
check('a bare host', safeUrl('https://cdn.example.test'), null);
check('a trailing slash', safeUrl('https://cdn.example.test/logos/'), null);
check('a file name', safeUrl('https://cdn.example.test/logos/mtv3.png'), 'https://cdn.example.test/logos/mtv3.png');
check('a query is left to the server', safeUrl('https://cdn.example.test/logo?ch=5'), 'https://cdn.example.test/logo?ch=5');
check('a GitHub page rewritten to the raw file',
  safeUrl('https://github.com/tv-logo/tv-logos/blob/main/countries/nordic/finland/mtv3-fi.png?raw=true'),
  'https://raw.githubusercontent.com/tv-logo/tv-logos/main/countries/nordic/finland/mtv3-fi.png');
check('a GitHub page that names no file', safeUrl('https://github.com/tv-logo/tv-logos/blob/main/countries'), null);
check('the junk the server sends', [safeUrl('['), safeUrl('[""]'), safeUrl(''), safeUrl(null), safeUrl(42)],
  [null, null, null, null, null]);
check('a scheme that is not the web', safeUrl('ftp://example.test/logo.png'), null);

/* -------------------------------------------------- name.js: searchKey */

check('searchKey folds a letter with a mark', searchKey('Eläinkanava'), 'elainkanava');
check('searchKey folds the Nordic vowels', [searchKey('Södergran'), searchKey('Åland'), searchKey('NRK Sápmi')],
  ['sodergran', 'aland', 'nrk sapmi']);
check('searchKey folds the letters NFD leaves whole', [searchKey('Øresund'), searchKey('Æther'), searchKey('Straße')],
  ['oresund', 'aether', 'strasse']);
check('searchKey leaves a plain name alone', searchKey('CNN News HD'), 'cnn news hd');
check('searchKey takes nothing for nothing', [searchKey(''), searchKey(null), searchKey(undefined)], ['', '', '']);
check('searchTerms splits on any run of space', searchTerms('  CNN \t  News '), ['cnn', 'news']);
check('searchTerms of an empty query is empty', searchTerms('   '), []);
check('matchesTerms ignores the order the words were typed',
  [matchesTerms(searchKey('News CNN'), searchTerms('cnn news')), matchesTerms(searchKey('CNN'), searchTerms('cnn news'))],
  [true, false]);
check('matchesTerms with no terms matches anything', matchesTerms(searchKey('whatever'), searchTerms('')), true);

/* ------------------------------------------------ library.js: search */

// The search index is built by setFull, so the list goes in through it.
const searchable = (...names) => {
  const lib = new Library({});
  lib.setFull('live', names.map((n, i) => ({ id: String(i + 1), k: 0, n, cats: [] })));
  return (query) => lib.search('live', query).map((item) => item.n);
};
const found = searchable('Eläinkanava', 'Yle TV1 HD', 'News CNN', 'CNN News HD', 'Pink Style', 'Øresund Sport');
check('a search without the marks finds the name that has them', found('elain'), ['Eläinkanava']);
check('a search with the marks finds it too', found('eläin'), ['Eläinkanava']);
check('a folded name is found by its folded query', found('oresund'), ['Øresund Sport']);
check('a word at the start of a name beats one inside another word', found('yle'), ['Yle TV1 HD', 'Pink Style']);
check('the words may come in either order', found('news cnn'), ['News CNN', 'CNN News HD']);
check('a name that reads as typed comes first all the same', found('cnn news'), ['CNN News HD', 'News CNN']);
check('every word has to be there', found('cnn eurosport'), []);
check('a query of nothing matches nothing found', found('zzz'), []);

/* ------------------------------------------------- name.js: nameCleaner */

const items = (...names) => names.map((n) => ({ n }));
function cleaned(labels, names) {
  const clean = nameCleaner(labels, items(...names));
  return names.map((n) => (clean ? clean(n) : n));
}
const tidy = (what, labels, names, expected) => check(`nameCleaner ${what}`, cleaned(labels, names), expected);

// The chosen country's codes go whatever their share, in every spelling
// and behind every separator.
tidy('mixed tags under Finland', ['Finland'],
     ['FI: Yle TV1', 'FIN | MTV3', 'FI - MTV', 'Yle Teema', '|FI| Sub HD', 'Finland: Ava'],
     ['Yle TV1', 'MTV3', 'MTV', 'Yle Teema', 'Sub HD', 'Ava']);
tidy('a lone tag among untagged rows', ['Finland'],
     ['FI: MTV', 'Yle TV1', 'Yle TV2', 'Yle Teema', 'Yle Areena'],
     ['MTV', 'Yle TV1', 'Yle TV2', 'Yle Teema', 'Yle Areena']);
tidy('the Finnish spelling of the country', ['Suomi'], ['FI: Yle TV1', 'Yle TV2'], ['Yle TV1', 'Yle TV2']);
tidy('a topic under the country', ['Finland', 'Sport'], ['FI: Sport 1', 'FIN: Viasat Sport'], ['Sport 1', 'Viasat Sport']);
tidy('the topic as a tag', ['Finland', 'Sport'], ['FI: Sport | Liiga 1', 'FI: Sport - Liiga 2', 'FI: Sportti'], ['Liiga 1', 'Liiga 2', 'Sportti']);
tidy('the country in the label with more words', ['Finland HD'], ['FI: Yle TV1 HD'], ['Yle TV1 HD']);
tidy('United Kingdom', ['United Kingdom'], ['UK: BBC One', 'GB | ITV', 'ENG: Sky News'], ['BBC One', 'ITV', 'Sky News']);
tidy('a column named with the code', ['FI'], ['FI: Yle TV1', 'Yle TV2'], ['Yle TV1', 'Yle TV2']);
tidy('EX-YU', ['EX-YU'], ['EX-YU | RTS 1', 'YU: HRT 1'], ['RTS 1', 'HRT 1']);

// Another country's code is not the chosen one's: it stays, unless it is
// the majority as before.
tidy('a foreign tag under Finland', ['Finland'], ['SE: SVT1', 'FI: Yle TV1', 'FI: Yle TV2'], ['SE: SVT1', 'Yle TV1', 'Yle TV2']);
tidy('a majority code under a topic', ['NHL'], ['US: NHL Ice Center 1', 'US: NHL Ice Center 2', 'CA: NHL Ice Center 3'],
     ['Ice Center 1', 'Ice Center 2', 'CA: NHL Ice Center 3']);
tidy('the label as a tag versus the label as a name', ['USA'], ['USA: NBC', 'USA Network HD'], ['NBC', 'USA Network HD']);
tidy('the label with a dash under its own topic', ['NHL'], ['NHL - Game 1', 'NHL - Game 2'], ['Game 1', 'Game 2']);

// What must not be touched.
tidy('a name that starts like the country', ['USA'], ['US: NBC', 'US: CBS', 'US: ABC', 'USA Network HD'],
     ['NBC', 'CBS', 'ABC', 'USA Network HD']);
tidy('a word, not a code', ['USA'], ['US Open Tennis', 'US: NBC'], ['US Open Tennis', 'NBC']);
tidy('a dash without spaces', ['Finland'], ['FI-Yle TV1'], ['FI-Yle TV1']);
tidy('F1 under Sport', ['Sport'], ['F1 - Qualifying', 'F1 - Race', 'NHL - Game 1'], ['F1 - Qualifying', 'F1 - Race', 'NHL - Game 1']);
tidy('nothing but the tag', ['Finland'], ['FI:', 'FI: Yle'], ['FI:', 'Yle']);
tidy('no labels: the majority rule alone', [], ['FI: A', 'FI: B', 'C'], ['A', 'B', 'C']);
tidy('no labels, no majority', [], ['FI: A', 'SE: B', 'C', 'D'], ['FI: A', 'SE: B', 'C', 'D']);
check('nameCleaner with nothing to strip is null', nameCleaner(['Sport'], items('Eurosport 1', 'Eurosport 2')), null);
check('nameCleaner with no items is null', nameCleaner(['Finland'], []), null);

// The country a label names, for the logo lookup rather than for the list.
check('a label names its country', labelCodes('Finland'), ['fi', 'fin']);
check('a label that is the code the provider writes', labelCodes('FI'), ['fi', 'fin']);
check('a code further along a label is a word', labelCodes('Movies in English'), []);
{
  // An episode's row on its series' page: neither the series' name nor the
  // code the row shows beside it.
  const long = ['Tämä on pitkä sarjan nimi'];
  check('episode title: series name and code only, nothing left', episodeTitle('Tämä on pitkä sarjan nimi – S01E01', { series: long }), null);
  check('episode title: series name and code before the title', episodeTitle('Tämä on pitkä sarjan nimi S01E02 - Paluu', { series: long }), 'Paluu');
  check('episode title: folded case and a spaced code', episodeTitle('tämä on PITKÄ sarjan nimi - s1 e3', { series: long }), null);
  check('episode title: country prefix, year and code', episodeTitle('FI: Silent Fjord (2015) S01E03 Crossing', { series: ['FI: Silent Fjord (2015)', 'Silent Fjord'] }), 'Crossing');
  // A name that is only "Episode 2" in some language is said again in the
  // interface language over the picture; a title of its own is kept.
  check('episode title: the code further in, behind a series name spelt otherwise', episodeTitle('1670 (GE) - S03E01 - Sarmatian Exam', { series: ['1670'] }), 'Sarmatian Exam');
  check('episode title: the code further in and nothing after it', episodeTitle('Some Show DE - S02E05', { series: ['Other'] }), null);
  check('generic episode: English', genericEpisode('Episode 2', 2), true);
  check('generic episode: Finnish', genericEpisode('Jakso 2', 2), true);
  check('generic episode: number first (Turkish, Latvian)', [genericEpisode('2. bölüm', 2), genericEpisode('2. sērija', 2), genericEpisode('2 serija', 2)], [true, true, true]);
  check('generic episode: Greek and Russian', [genericEpisode('Επεισόδιο 12', 12), genericEpisode('Серия 3', 3)], [true, true]);
  check('generic episode: another number is a title', genericEpisode('Part 2', 5), false);
  check('generic episode: a title of words', [genericEpisode('Paluu', 2), genericEpisode('The Return 2', 2)], [false, false]);
  check('episode title: 1x04 and dashes', episodeTitle('Silent Fjord - 1x04 - Static', { series: ['Silent Fjord'] }), 'Static');
  check('episode title: a colon after the series', episodeTitle('Silent Fjord: Low Tide', { series: ['Silent Fjord'] }), 'Low Tide');
  check('episode title: a title that only begins like the series stays whole', episodeTitle('Lost Souls', { series: ['Lost'] }), 'Lost Souls');
  check('episode title: an own title is left alone', episodeTitle('Northbound', { series: ['Silent Fjord'] }), 'Northbound');
  check('episode title: a bare code is nothing', episodeTitle('S01E05', { series: ['Silent Fjord'] }), null);
}
{
  // The first country a new account's channels open at.
  const groups = ['Canada', 'United Kingdom', 'Finland', 'FI| Finland VIP', 'Sverige', 'Österreich', 'USA'].map((name) => ({ name }));
  check('home country: the browser\'s language', homeGroup(groups, ['fi']), 'Finland');
  check('home country: a region before its language, English included', [homeGroup(groups, ['de-AT', 'de']), homeGroup(groups, ['en-FI', 'fi-FI']), homeGroup(groups, ['en-SE'])], ['Österreich', 'Finland', 'Sverige']);
  check('home country: US and British English say nothing, the next language does', [homeGroup(groups, ['en-US', 'sv']), homeGroup(groups, ['en-GB', 'en-US', 'en', 'fi'])], ['Sverige', 'Finland']);
  check('home country: British English is not the United Kingdom', homeGroup(groups, ['en-GB', 'en']), 'Canada');
  check('home country: none of the browser\'s countries, the first group', [homeGroup(groups, ['en-US', 'en']), homeGroup(groups, ['ja-JP']), homeGroup(groups, [])], ['Canada', 'Canada', 'Canada']);
  check('home country: no groups', homeGroup([], ['fi']), null);
  // What the app hands homeGroup: with the interface language on "auto" the
  // browser's region must still win over its language's country.
  const fromSettings = (lang, langs) => homeGroup(groups, viewerTags(lang, langs));
  check('home country: an automatic interface language does not hide the region', [fromSettings('auto', ['de-AT', 'de']), fromSettings(undefined, ['sv-FI', 'sv']), fromSettings('auto', ['en-SE', 'en'])], ['Österreich', 'Finland', 'Sverige']);
  check('home country: a language chosen in Settings leads', [fromSettings('sv', ['de-AT', 'de']), fromSettings('fi', ['en-US', 'en'])], ['Sverige', 'Finland']);
  check('home country: the tags handed on', [viewerTags('auto', ['de-AT', 'de']), viewerTags('fi', ['en-GB']), viewerTags(undefined, undefined)], [['de-AT', 'de'], ['fi', 'en-GB'], []]);
  check('home country: the codes in order, a script skipped, a number no region', homeCountryCodes(['sr-Latn-RS', 'pt-PT', 'nb', 'es-419', 'en-US', 'en']), ['rs', 'pt', 'br', 'no', 'es']);
}
check('a whole country name only, for a folder', countryCodes('world latin america'), []);
check('a folder that is a country', countryCodes('finland'), ['fi', 'fin']);
check('a code is not a name', countryCodes('fi'), []);

/* ------------------------------------------------- logos.js: channelLogo */

check('slugify drops the quality tag and the punctuation', slugify('Yle TV1 HD'), 'yle-tv1');
check('slugify folds the accents away', slugify('TRT Genç'), 'trt-genc');
check('slugify keeps a name that is nothing but a tag', slugify('HD'), 'hd');
check('slugify on nothing', slugify(''), '');

// The address is checked whole once; after that the file name is enough to
// say which logo was chosen.
check('the whole address', channelLogo('FI: MTV3 HD', ['fi']),
  'https://raw.githubusercontent.com/tv-logo/tv-logos/main/countries/nordic/finland/mtv3-fi.png');

const logo = (name, ...codes) => {
  const url = channelLogo(name, codes);
  return url ? url.slice(url.lastIndexOf('/') + 1) : null;
};
const picks = (what, name, codes, expected) => check(`channelLogo ${what}`, logo(name, ...codes), expected);

// The name's own tag is a country hint as good as the category's, and the
// quality tag on the end belongs to neither.
picks('the tag in front of the name', 'FI: MTV3 HD', [], 'mtv3-fi.png');
picks('the category behind the row', 'MTV3', ['fi'], 'mtv3-fi.png');
picks('a name unique in the whole collection', 'MTV3', [], 'mtv3-fi.png');
picks('the tag in bars', '|FIN| Yle TV1', [], 'yle-tv1-fi.png');
picks('a tag that is no country code', 'MTV3 | HD', [], 'mtv3-fi.png');

// The same name in several countries: the channel's own decides, and
// without one there is no answer to give.
picks('TV3 under Sweden', 'TV3', ['se'], 'tv3-se.png');
picks('TV3 under Denmark', 'TV3', ['dk'], 'tv3-dk.png');
picks('TV3 under nothing at all', 'TV3', [], null);
picks('a brand every country has, from the neutral folder', 'Cartoon Network', [], 'cartoon-network-int.png');
picks('the name’s own tag outranks the shelf it stands on', 'SE: TV3', ['dk'], 'tv3-se.png');

// Where the words of a name end, and what the channel is filed under.
picks('the word breaks ignored', 'FI: SkyShowtime 1', [], 'sky-showtime-1-fi.png');
picks('a space inside the name', 'DK: TV 2 News', [], 'tv2-news-dk.png');
picks('the channel filed under its owner', 'FI: Sub HD', [], 'mtv-sub-fi.png');
picks('a tail two files share resolves to neither', 'DK: Hits', [], null);
picks('a tail is looked for in the country only', 'Sub', [], null);

// The provider's notes about the row: dropped whatever they say, and read
// for a country before they go.
picks('a note on the end', 'Liiga 1 FHD [Live During Events Only]', ['fi'], 'mtv-liiga-1-fi.png');
picks('a note in parentheses', 'Sub (Backup)', ['fi'], 'mtv-sub-fi.png');
picks('a note in front of the name', '(VIP) MTV3', ['fi'], 'mtv3-fi.png');
picks('the country a note names outranks the shelf', 'TV3 (Norway)', ['dk'], 'tv3-no.png');
picks('a note that is the country’s code', 'TV3 (NO)', ['dk'], 'tv3-no.png');
picks('a note opened and never closed', 'Sub [Backup', ['fi'], null);

// What must not be answered at all.
picks('a name the collection does not have', 'FI: Yle Areena', [], null);
picks('a note does not make an ambiguous name answerable', 'DK: Hits [Backup]', [], null);
picks('an empty name', '', ['fi'], null);

/* ------------------------------------------- config.js: per-account lists */

// The extension API, faked: storage.local as a plain object. Installed
// before config.js is imported, which is why the import is dynamic.
const stored = {};
const clone = (v) => JSON.parse(JSON.stringify(v));
globalThis.chrome = { storage: { local: {
  async get(keys) { const out = {}; for (const k of keys == null ? Object.keys(stored) : [].concat(keys)) if (k in stored) out[k] = clone(stored[k]); return out; },
  async set(obj) { for (const [k, v] of Object.entries(obj)) stored[k] = clone(v); },
  async remove(keys) { for (const k of [].concat(keys)) delete stored[k]; },
  async clear() { for (const k of Object.keys(stored)) delete stored[k]; },
} } };
const store = await import('../js/config.js');
// external.js reaches the extension API as well, through js/host.js.
const { playlist, vlcIntent, vlcIosLink } = await import('../js/external.js');
const accountA = { scheme: 'http', host: 'a.example', port: '8080', username: 'ann', password: 'x' };
const accountB = { scheme: 'http', host: 'b.example', port: '8080', username: 'bob', password: 'y' };
const item = (k, id, n) => ({ k, id, n });
const favs = async () => [...(await store.loadFavorites()).values()].map((i) => i.n);
// The tab's account is the one it connects with, as js/app.js does it.
const connectTab = async () => store.useAccount(await store.loadConfig());

// Before this version there was one set of lists, whoever the account was;
// the account in use adopts it and the old key is retired.
stored.config = accountA;
stored.favorites = [item(0, '1', 'Yle TV1')];
stored.resume = { '1:5': { position: 60, duration: 120, at: 1 } };
await connectTab();
check('the old favourites are adopted by the account in use', await favs(), ['Yle TV1']);
check('the old key is retired', 'favorites' in stored, false);
check('the account key holds them', Object.keys(stored).filter((k) => k.startsWith('favorites:')), ['favorites:http://a.example:8080/ann']);
check('the old resume points are adopted too', [...(await store.loadResume()).keys()], ['1:5']);

// Another account sees nothing of the first, and its own lists go under its own key.
stored.config = accountB;
await connectTab();
check('another account starts with no favourites', await favs(), []);
check('another account starts with no resume points', (await store.loadResume()).size, 0);
check('another account starts with no history', await store.loadRecents(), []);
await store.setFavorite('0:9', item(0, '9', 'SVT1'));
await store.pushRecent(item(1, '7', 'Film'));
check('its favourites are its own', await favs(), ['SVT1']);
check('its history is its own', (await store.loadRecents()).map((r) => r.n), ['Film']);

// Back to the first account: everything is where it was left.
stored.config = accountA;
await connectTab();
check('switching back finds the favourites again', await favs(), ['Yle TV1']);
check('and the resume points', [...(await store.loadResume()).keys()], ['1:5']);
check('and no history from the other account', await store.loadRecents(), []);
// A change that keeps the account keeps the lists.
await store.saveConfig({ streamMode: 'hls' });
check('a playback-mode change keeps the lists', await favs(), ['Yle TV1']);
await store.saveChannelPreferences(preferences);
stored.config = accountB;
await connectTab();
check('channel presentation belongs to its account', await store.loadChannelPreferences(), channelPreferences());
stored.config = accountA;
await connectTab();
check('switching back restores hidden channels and their order', await store.loadChannelPreferences(), preferences);

// Another tab switching the stored account does not move this one: its
// next resume point and favourite still go to the account it shows.
{
  stored.config = accountA;
  await connectTab();
  stored.config = { ...accountB };                    // saved by another tab
  await store.saveConfig({ streamMode: 'auto' });
  await store.setResume('1:6', { position: 30, duration: 90, at: 2 });
  check('a resume point saved after another tab switched stays with this tab\'s account', Object.keys(stored['resume:http://a.example:8080/ann']).sort(), ['1:5', '1:6']);
  check('and the other account\'s resume points are untouched', stored['resume:http://b.example:8080/bob'], undefined);
  const settingsOnly = await store.saveSetup(null, { theme: 'light' });
  check('a settings-only save hands back no configuration to take over', settingsOnly.config, null);
  check('and leaves the stored one alone', stored.config.host, 'b.example');
  stored.config = accountA;
}

// One change at a time, from the stored list: what another tab added in the
// meantime is kept.
{
  await connectTab();
  await store.setFavorite('0:2', item(0, '2', 'Yle TV2'));       // "another tab"
  const memory = new Map([['0:3', item(0, '3', 'MTV3')]]);    // this tab never saw TV2
  await store.setFavorite('0:3', memory.get('0:3'));
  check('a favourite added in one tab survives another\'s', await favs(), ['Yle TV1', 'Yle TV2', 'MTV3']);
  await store.setFavorite('0:2', null);
  check('a favourite taken away takes only itself', await favs(), ['Yle TV1', 'MTV3']);
  const [first, second] = await Promise.all([store.pushRecent(item(0, '1', 'Yle TV1')), store.pushRecent(item(0, '3', 'MTV3'))]);
  check('two history entries at once both land', (await store.loadRecents()).map((r) => r.n).slice(0, 2), ['MTV3', 'Yle TV1']);
  check('each change resolves to the list it wrote', [first.length, second.length], [1, 2]);
  const now = Date.now();
  const reminder = (id, start) => ({ channel: item(0, id, 'C' + id), title: 'P' + id, start, stop: start + 3600e3 });
  await store.setReminder('5:' + (now + 1000), reminder('5', now + 1000));
  await store.setReminder('6:' + (now + 9e6), reminder('6', now + 9e6));
  check('the reminders due are taken once', (await store.takeDueReminders(now + 60e3)).map((r) => r.title), ['P5']);
  check('and a second tab finds them gone', (await store.takeDueReminders(now + 60e3)).length, 0);
  check('the rest stay', (await store.loadReminders()).map((r) => r.title), ['P6']);
}

// The account key: one spelling for one address.
check('accountKey: the host in any case, a blank port as the scheme\'s own', [
  store.accountKey({ scheme: 'http', host: 'Example.TV', port: '', username: 'Ann' }),
  store.accountKey({ scheme: 'HTTPS', host: 'example.tv ', port: '443', username: 'Ann' }),
  store.accountKey({ scheme: 'http', host: 'example.tv', port: '080', username: 'Ann' }),
  store.accountKey({ scheme: 'http', host: 'example.tv', port: '8080', username: 'Ann' }),
], ['http://example.tv:80/Ann', 'https://example.tv:443/Ann', 'http://example.tv:80/Ann', 'http://example.tv:8080/Ann']);
{
  const data = {
    'favorites:http://Example.tv:/ann': ['blank port'],
    'favorites:http://example.tv:80/ann': ['already normal'],
    'recents:http://Example.tv:/ann': ['typed'],
    'recents:http://example.tv:80/ann': ['pasted'],
    'resume:https://Other.tv:/bob': { '1:1': {} },
    'channels:http://example.tv:8080/ann': {},
    'favorites': ['bare, adopted elsewhere'],
    'settings': {},
  };
  const moved = store.accountKeyMigration(data, 'http://Example.tv:/ann');
  check('migration: old spellings are removed', moved.remove.sort(), ['favorites:http://Example.tv:/ann', 'recents:http://Example.tv:/ann', 'resume:https://Other.tv:/bob']);
  check('migration: the spelling in use wins over one already normal', moved.set['favorites:http://example.tv:80/ann'], ['blank port']);
  check('migration: and over another', moved.set['recents:http://example.tv:80/ann'], ['typed']);
  check('migration: another account moves on its own', moved.set['resume:https://other.tv:443/bob'], { '1:1': {} });
  check('migration: a key already normal is not rewritten', 'channels:http://example.tv:8080/ann' in moved.set, false);
  const other = store.accountKeyMigration(data, 'http://example.tv:80/ann');
  check('migration: with the normal one in use, it stays', 'favorites:http://example.tv:80/ann' in other.set, false);
  check('migration: and the other spelling keeps its lists rather than losing them', other.remove.includes('favorites:http://Example.tv:/ann'), false);
  for (const key of Object.keys(stored)) delete stored[key];
  Object.assign(stored, clone(data), { config: { scheme: 'http', host: 'Example.tv', port: '', username: 'ann', password: 'p' } });
  await store.migrateAccountKeys(stored.config);
  await connectTab();
  check('migrated: a tab connecting with the old spelling finds its lists', stored['favorites:http://example.tv:80/ann'], ['blank port']);
  check('migrated: the history under the normal key', await store.loadRecents(), ['typed']);
  check('migrated: no old spelling left', Object.keys(stored).filter((k) => k.includes('Example') || k.includes('Other')), []);
  // The same user at a provider's new address: the lists are offered and copied.
  const moving = { scheme: 'https', host: 'new.example.tv', port: '', username: 'ann', password: 'p' };
  check('a new address starts without lists', await store.accountHasLists(moving), false);
  check('the old one has them', await store.accountHasLists(stored.config), true);
  await store.copyAccountLists(stored.config, moving);
  check('copied to the new address', stored['recents:https://new.example.tv:443/ann'], ['typed']);
  check('and kept under the old one', stored['recents:http://example.tv:80/ann'], ['typed']);
}

/* ---------------------------------------------------- subs.js: cueText */

const bytes = (text) => new TextEncoder().encode(text);
check('a subtitle line of left-to-right words loses a right-to-left embedding, which put its last mark first',
  [undirected('\u202bOnko sinulla ongelma?'), undirected('\u202b- Hei.\u202c'), undirected('Plain line')], ['Onko sinulla ongelma?', '- Hei.', 'Plain line']);
check('a line with Arabic or Hebrew letters keeps its marks, and so does each part of such a cue',
  [undirected('\u202bمرحبا؟'), undirected('\u202b', '\u202bשלום')], ['\u202bمرحبا؟', '\u202b']);
const srt = (what, text, expected) => check(`cueText SRT ${what}`, cueText('S_TEXT/UTF8', bytes(text)), expected);
const ass = (what, text, expected) => check(`cueText ASS ${what}`, cueText('S_TEXT/ASS', bytes(text)), expected);

srt('keeps italics', '<i>Hello</i>\r\nthere', '<i>Hello</i>\nthere');
srt('drops font tags but keeps their text', '<font color="#ffff00">Hello</font>', 'Hello');
srt('escapes a bare < that would open a tag', 'a < b and c<d', 'a &lt; b and c&lt;d');
srt('leaves a kept tag alone beside a bare <', '<b>x</b> < y', '<b>x</b> &lt; y');
srt('strips stray ASS codes', '{\\an8}Up here', 'Up here');
ass('takes the text after eight commas', '0,0,Default,,0,0,0,,One, two\\Nthree', 'One, two\nthree');
ass('drops style codes and escapes <', '0,0,Default,,0,0,0,,{\\i1}a < b', 'a &lt; b');
ass('drops a drawing', '0,0,Default,,0,0,0,,{\\p1}m 0 0 l 100 0', '');

/* ---------------------------------------------- subdisplay.js: the look */

check('subtitleLook defaults', subtitleLook({}), { style: 'shadow', scale: DEFAULT_SCALE, lift: DEFAULT_LIFT });
check('the defaults are 100 % (of 4.25 %) and 6 %', [DEFAULT_SCALE, DEFAULT_LIFT, SIZE_SHARE], [100, 6, 0.0425]);
check('the old defaults, as a saved form wrote them, become the new ones', subtitleLook({ subtitleScale: 100, subtitleLift: 12 }), { style: 'shadow', scale: 100, lift: 6 });
check('a size of the viewer\'s own on the old scale keeps its size on screen', [subtitleLook({ subtitleScale: 100, subtitleLift: 10 }), subtitleLook({ subtitleScale: 120, subtitleLift: 12 })].map((l) => [l.scale, l.lift]), [[120, 10], [140, 12]]);
check('a size saved on the present scale is read as it is', subtitleLook({ subtitleScale: 120, subtitleLift: 12, subtitleScaleBase: 2 }).scale, 120);
check('subtitleLook defaults on nothing', subtitleLook(null), { style: 'shadow', scale: DEFAULT_SCALE, lift: DEFAULT_LIFT });
check('subtitleLook keeps a known choice', subtitleLook({ subtitleStyle: 'yellow', subtitleScale: 135, subtitleLift: 12, subtitleScaleBase: 2 }), { style: 'yellow', scale: 135, lift: 12 });
check('the height keeps 0, rounds, and holds to the bounds', [0, 7.6, -4, 99, 'x'].map((lift) => subtitleLook({ subtitleLift: lift }).lift), [0, 8, MIN_LIFT, MAX_LIFT, DEFAULT_LIFT]);
check('subtitleLook takes a size written as text', subtitleLook({ subtitleScale: '140', subtitleScaleBase: 2 }).scale, 140);
check('subtitleLook rounds a size to the slider\'s step', subtitleLook({ subtitleScale: 121, subtitleScaleBase: 2 }).scale, 120);
check('subtitleLook holds a size to the bounds', [subtitleLook({ subtitleScale: 1 }).scale, subtitleLook({ subtitleScale: 900 }).scale], [MIN_SCALE, MAX_SCALE]);
check('subtitleLook replaces an unknown choice', subtitleLook({ subtitleStyle: 'neon', subtitleScale: 'huge' }), { style: 'shadow', scale: DEFAULT_SCALE, lift: DEFAULT_LIFT });
// The pixels of the older versions become the same share of their default:
// whoever had made the text larger still has it larger.
check('subtitleLook reads the older pixels as the same size on the present scale', [24, 36, 18, 72].map((px) => subtitleLook({ subtitleSize: px }).scale), [120, 175, 90, 250]);
check('subtitleLook reads the oldest names as the same size on the present scale', ['small', 'medium', 'large'].map((s) => subtitleLook({ subtitleSize: s }).scale), [90, 120, 165]);
check('a size of its own outranks the older pixels', subtitleLook({ subtitleScale: 90, subtitleSize: 40, subtitleScaleBase: 2 }).scale, 90);
check('+ and − step by ten, within the bounds', [stepScale(100, 1), stepScale(100, -1), stepScale(MAX_SCALE, 1), stepScale(MIN_SCALE, -1)], [110, 90, MAX_SCALE, MIN_SCALE]);
check('the picture without its bars: a film on a 16:10 screen', Math.round(pictureHeight(1512, 982, 1920, 1080)), 851);
check('the picture fills a box of its own shape', pictureHeight(1280, 720, 1280, 720), 720);
check('a box narrower than the picture: the height is the box\'s', pictureHeight(800, 1000, 1920, 1080), 450);
check('no picture yet: taken as 16:9', pictureHeight(1920, 1200, 0, 0), 1080);
// The watched picture goes from the buffer by whole groups of pictures
// (js/remux.js): a removal reaches no further than a group's start.
{
  const keys = [];
  for (const time of [0, 10.385, 20.812, 31.24, 5.2, 10.385]) noteKeyTime(keys, time);
  check('group starts are kept in order, each once', keys, [0, 5.2, 10.385, 20.812, 31.24]);
  check('a removal ends at the group begun before it', [groupStartBefore([0, 10.385, 20.812], 3.3), groupStartBefore([0, 10.385, 20.812], 15), groupStartBefore([0, 10.385, 20.812], 20.812)], [0, 10.385, 20.812]);
  check('with no group begun yet nothing is removed', [groupStartBefore([], 12), groupStartBefore([10.385], 3)], [null, null]);
}

// A title's genres in the viewer's language (js/genres.js): every
// language of the interface names every genre, a name is known in
// whichever language it was written, and an unknown one stays as it is.
{
  const count = GENRE_TABLE.keys.length;
  for (const lang of Object.keys(LANGUAGES)) {
    const names = (GENRE_TABLE.names[lang] || '').split('|');
    check(`genres: ${lang} names all ${count}`, names.length === count && names.every((name) => name.trim() === name && name.length > 0), true);
  }
  check('genres: no language of the table is outside the interface', Object.keys(GENRE_TABLE.names).every((lang) => lang in LANGUAGES), true);
  check('genres: Kids in Finnish', genreName('Kids', 'fi'), 'Lapset');
  check('genres: a list, each once', genreNames('Drama, Sci-Fi & Fantasy / drama', 'fi'), 'Draama, Scifi ja fantasia');
  check('genres: French in, Finnish out', genreNames('Comédie, Science-Fiction & Fantastique', 'fi'), 'Komedia, Scifi ja fantasia');
  check('genres: Danish and Arabic in, English out', genreNames('Virkelighed, دراما', 'en'), 'Reality, Drama');
  check('genres: an unknown one as written', genreNames('Turks Action, Anime', 'fi'), 'Turks Action, Anime');
  check('genres: nothing from nothing', genreNames('', 'fi'), '');
}

// Every look has a rule in the stylesheet and an option in the menu, in the
// same order; the slider's bounds are the module's.
{
  const html = (await import('node:fs')).readFileSync(new URL('../player.html', import.meta.url), 'utf8');
  const sheet = stylesheets();
  check('playback.css sizes the layer with the module\'s share', sheet.includes(`* var(--sub-scale, 1) * ${SIZE_SHARE})`), true);
  check('playback.css keeps the module\'s floor under the subtitles', sheet.includes(`font-size: max(calc(${MIN_PX}px * min(1, var(--sub-scale, 1))),`), true);
  for (const style of STYLES) {
    check(`playback.css draws the look "${style}"`, sheet.includes(`body[data-substyle="${style}"] .videowrap .subdisplay .cue`), true);
  }
  // The controls exist twice — f in the settings, p over the picture (see
  // LOOK_FORMS in app.js) — and each copy is checked on its own: a look
  // offered by only one of them is exactly the drift that writing both on
  // every change is meant to prevent.
  for (const form of ['f', 'p']) {
    const menu = html.match(new RegExp(`<select id="${form}-substyle">([^]*?)</select>`));
    const offered = menu && [...menu[1].matchAll(/<option value="(\w+)" data-i18n="subs\.style\.\w+">/g)].map((m) => m[1]);
    check(`player.html offers the looks in the module's order (${form})`, offered, STYLES);
    const slider = html.match(new RegExp(`<input id="${form}-subsize" type="range" min="(\\d+)" max="(\\d+)" step="(\\d+)" value="(\\d+)"`));
    check(`player.html's slider has the module's bounds, step and default (${form})`, slider && slider.slice(1).map(Number), [MIN_SCALE, MAX_SCALE, SCALE_STEP, DEFAULT_SCALE]);
    const lift = html.match(new RegExp(`<input id="${form}-sublift" type="range" min="(\\d+)" max="(\\d+)" step="1" value="(\\d+)"`));
    check(`player.html's height slider has the module's bounds and default (${form})`, lift && lift.slice(1).map(Number), [MIN_LIFT, MAX_LIFT, DEFAULT_LIFT]);
  }
  // The same for the channel order: an order the foot offers but the
  // sorting does not know would silently leave the list alphabetical.
  check("the channels' foot offers the sorting's orders", LIST_ORDERS.live, CHANNEL_SORTS);
}

/* --------------------------------------------------- audio.js: the track */

// A TrackEntry as ebml.js hands it over. Only the fields the choice reads.
const track = (number, codecId, extra = {}) => ({ type: 2, number, codecId, ...extra });

check('route: AAC goes through as it is', route('A_AAC'), 'passthrough');
check('route: AC-3 is decoded in the player', route('A_AC3'), 'decoded');
check('route: E-AC-3 is decoded in the player', route('A_EAC3'), 'decoded');
check('route: TrueHD has no route', route('A_TRUEHD'), null);
// MP3 and FLAC in MKV: the browser knows the codec, but mp4.js can write
// no sample entry for them, so they are not passed on either.
check('route: MP3 in MKV has no route', route('A_MPEG/L3'), null);
check('route: FLAC in MKV has no route', route('A_FLAC'), null);

const pick = (what, tracks, language, expected) =>
  check(`preferred(${what}, ${JSON.stringify(language)})`,
        (preferred(describeAll(tracks), language) || {}).number ?? null, expected);

// An untouched track beats a decoded one even when the file marks the
// decoded one default: that is what saves discs carrying both AC-3 and AAC.
const dual = [track(1, 'A_AC3', { lang: 'eng', isDefault: true }), track(2, 'A_AAC', { lang: 'fin' })];
pick('AC-3 default + AAC', dual, 'auto', 2);
pick('AC-3 default + AAC', dual, null, 2);
// The language decides before the route: an English AC-3 is worth decoding
// when English is what was asked for.
pick('AC-3 default + AAC', dual, 'eng', 1);
pick('AC-3 default + AAC', dual, 'fi', 2);
// A language the file does not have falls back to the automatic choice.
pick('AC-3 default + AAC', dual, 'sv', 2);

// The file's own default decides between two tracks of the same route;
// without the flag the file's order does.
const two = [track(1, 'A_AAC', { lang: 'eng' }), track(2, 'A_AAC', { lang: 'ger', isDefault: true })];
pick('AAC + AAC default', [track(1, 'A_AAC', { lang: 'eng', isDefault: false }), two[1]], 'auto', 2);
pick('AAC + AAC, neither flagged', two.map((t) => ({ ...t, isDefault: undefined })), 'auto', 1);

// A commentary answers no language choice unless it is asked for by
// language, or unless it is all the file has.
const commented = [
  track(1, 'A_AAC', { lang: 'eng', name: 'Commentary' }),
  track(2, 'A_AAC', { lang: 'ger' }),
];
pick('commentary + German', commented, 'auto', 2);
pick('commentary + German', commented, 'en', 1);
pick('commentary alone', [commented[0]], 'auto', 1);

// Nothing plays: no track is offered rather than a wrong one.
pick('TrueHD alone', [track(1, 'A_TRUEHD', { lang: 'eng' })], 'auto', null);
// The one that used to be reported silent: the default cannot be played,
// but the other one can be decoded.
pick('TrueHD default + AC-3', [track(1, 'A_TRUEHD', { lang: 'eng', isDefault: true }), track(2, 'A_AC3', { lang: 'eng' })], 'auto', 2);

const named = (codecId, extra) => label(describe(track(1, codecId, extra)));
check('label: language and format', named('A_AC3', { lang: 'fin', channels: 6 }), 'Finnish (AC3 5.1)');
check('label: a name that only repeats the language is left out',
      named('A_AAC', { lang: 'fin', channels: 2, name: 'Suomi' }), 'Finnish (AAC stereo)');
check('label: a name that says something is kept',
      named('A_AAC', { lang: 'eng', channels: 2, name: 'Original' }), 'English (Original, AAC stereo)');
check('label: the flag is not spelled twice',
      named('A_AAC', { lang: 'eng', channels: 2, name: 'Commentary' }), 'English (Commentary, AAC stereo)');
check('label: the flag is spelled when the name does not',
      named('A_AC3', { lang: 'eng', channels: 6, commentary: true }), 'English (commentary, AC3 5.1)');
check('label: an unknown language falls back to the name',
      named('A_AAC', { lang: 'und', channels: 2, name: 'Track 1' }), 'Track 1 (AAC stereo)');
check('label: an unknown language with no name says so',
      named('A_AAC', { lang: 'und', channels: 2 }), 'Unknown language (AAC stereo)');
// Matroska's own default for a track that states no language at all.
check('label: no language element at all is English',
      named('A_AAC', { channels: 2 }), 'English (AAC stereo)');
// BCP 47 and ISO 639-2 name the same language, and both occur in files
// from the same library.
check('label: BCP 47 with a region', named('A_AAC', { langBcp: 'sv-SE', channels: 2 }), 'Swedish (AAC stereo)');

/* ------------------------------------------------- lang.js: the languages */

// Matroska gives Language the default value "eng". A file that states no
// language for a track was read as unknown, which put an English subtitle
// track in the selector under "Unknown language" — and played English.
check('trackLanguage: no language element is English', trackLanguage({}), 'eng');
check('trackLanguage: an explicit und stays unknown', trackLanguage({ lang: 'und' }), 'und');
check('trackLanguage: BCP 47 beats ISO 639-2', trackLanguage({ lang: 'eng', langBcp: 'sv-SE' }), 'sv-se');

check('languageSummary: English and Finnish first, the rest alphabetic, then a count',
      languageSummary(['dan', 'nor', 'swe', 'fin', 'eng']), 'English, Finnish, Danish and 2 more');
check('languageSummary: three names need no count', languageSummary(['swe', 'dan', 'fin']), 'Finnish, Danish, Swedish');
check('languageSummary: the same language written two ways is one language',
      languageSummary(['fin', 'fi', 'fin']), 'Finnish');
check('languageSummary: nothing to name', languageSummary([]), '');
// The count and the names have to describe the same set: an unknown
// language used to be dropped from the names while the count kept it.
check('orderedLanguageNames: an unknown language is named, and last',
      orderedLanguageNames(['und', 'swe', 'fin']), ['Finnish', 'Swedish', 'Unknown language']);

/* ------------------------------------- audio.js against a real header */

// The cases above are hand-written tracks; this one is a file ffmpeg
// wrote. What a muxer actually puts in the header — the language as
// ISO 639-2, FlagDefault on one track and off on the others, the titles —
// is not something to take on trust. Skipped when the media has not been
// built, so that the suite stays dependency-free.
{
  const { existsSync, readFileSync } = await import('node:fs');
  const file = new URL('mock/media/episode-multi.mkv', import.meta.url);
  if (!existsSync(file)) {
    console.log('SKIP  episode-multi.mkv is missing — run sh dev/mock/media.sh');
  } else {
    const { parseHeader } = await import('../js/ebml.js');
    const bytes = new Uint8Array(readFileSync(file).subarray(0, 256 * 1024));
    const list = describeAll(parseHeader(bytes).tracks);
    check('episode-multi.mkv: three audio tracks',
          list.map((e) => `${e.language} ${e.route}${e.default ? ' default' : ''}${e.commentary ? ' commentary' : ''}`),
          ['eng passthrough default', 'fin passthrough', 'eng decoded commentary']);
    const chosen = (language) => (preferred(list, language) || {}).language ?? null;
    check('episode-multi.mkv: the automatic choice passes over the commentary', chosen('auto'), 'eng');
    check('episode-multi.mkv: Finnish is found when it is asked for', chosen('fi'), 'fin');
    check('episode-multi.mkv: a language the file lacks falls back', chosen('de'), 'eng');
  }
}

/* ------------------------------------------- i18n: the keys and the markup */

// A key renamed on one side shows up in the interface as its own name —
// "setup.cancel" where a button should read "Cancel". Both languages are
// asked for every key player.html uses, and the dictionaries are compared
// with each other, so neither a missing translation nor a stale key in the
// markup can reach a screen.
{
  const langs = Object.keys(LANGUAGES);
  // The loaders are spelled out for AMO's linter; a language added to one
  // list and not the other would load nothing, or never be offered.
  const files = (await import('node:fs')).readdirSync(new URL('../js/locales/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort();
  check('a loader for every language module and none other', Object.keys(LOCALES).sort(), files);
  check('every language is built in or has a loader', langs.filter((l) => !['en', 'fi'].includes(l)).sort(), files);
  for (const lang of langs) await loadLanguage(lang);
  // A plural is one key whatever forms the language has: Polish carries
  // .few and .many where English has only .one and .other.
  const PLURAL = /\.(?:zero|one|two|few|many|other)$/;
  const base = (lang) => [...new Set(keysOf(lang).map((k) => k.replace(PLURAL, '')))];
  const first = base(langs[0]);
  setLanguage(langs[0]);
  const english = Object.fromEntries(keysOf(langs[0]).map((k) => [k, t(k)]));
  const holes = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  for (const lang of langs.slice(1)) {
    const theirs = new Set(base(lang));
    const mine = new Set(first);
    check(`i18n: ${lang} has every key ${langs[0]} has`, first.filter((k) => !theirs.has(k)), []);
    check(`i18n: ${lang} has no key ${langs[0]} lacks`, base(lang).filter((k) => !mine.has(k)), []);
    setLanguage(lang);
    check(`i18n: ${lang} keeps every placeholder`, keysOf(lang).filter((k) => {
      const source = english[k] ?? english[k.replace(PLURAL, '.other')];
      return source != null && holes(t(k)) !== holes(source);
    }), []);
    check(`i18n: ${lang} has the .other of every plural`, keysOf(lang).filter((k) => PLURAL.test(k) && !keysOf(lang).includes(k.replace(PLURAL, '.other'))), []);
  }
  setLanguage('pl');
  if (keysOf('pl').includes('unit.live.few')) {
    check('i18n: Polish counts in its own three forms',
      [1, 2, 5, 22].map((count) => t('unit.live', { count, n: count })),
      [t('unit.live.one', { n: 1 }), t('unit.live.few', { n: 2 }), t('unit.live.many', { n: 5 }), t('unit.live.few', { n: 22 })]);
  }
  setLanguage('en');
  check('i18n: English counts in two', [1, 2].map((count) => t('unit.live', { count, n: count })), ['1 channel', '2 channels']);
  check('i18n: the browser\'s tags the app speaks', ['fi-FI', 'nb', 'no', 'nn-NO', 'pt-BR', 'pt-PT', 'ja', ''].map(supportedLanguage),
    ['fi', 'nb', 'nb', 'nb', 'pt', 'pt', null, null]);
  const html = (await import('node:fs')).readFileSync(new URL('../player.html', import.meta.url), 'utf8');
  const used = [...new Set([...html.matchAll(/data-i18n(?:-title|-placeholder|-label)?="([^"]+)"/g)].map((m) => m[1]))];
  for (const lang of langs) {
    setLanguage(lang);
    check(`i18n: every key player.html uses resolves in ${lang}`, used.filter((k) => t(k) === k), []);
  }
  setLanguage('en');
  // The stream mode's "Auto" stayed English in every language: an option
  // without a key is only allowed for a protocol's own name, or empty for
  // the code to name (the theme's Automatic, with the theme it comes to).
  check('i18n: every option in player.html is translated or a protocol name',
    [...html.matchAll(/<option(?![^>]*data-i18n)[^>]*>([^<]*)</g)].map((m) => m[1]).filter((s) => s && !['TS', 'HLS', 'http', 'https'].includes(s)), []);
}

/* ------------------------------------- format.js: in the language's own forms */

// Dates, decimals and episode codes were written one way for every
// language: "3.11.2026" in English, "★ 7.5" in Finnish, "S1 E2" in
// Spanish. Each now comes from the language (Intl, or its own pattern).
{
  const inLanguage = (lang, region, fn) => {
    setLanguage(lang);
    setRegion(region);
    setLocale();
    try { return fn(); } finally { setLanguage('en'); setRegion(null); setLocale(); }
  };
  check('an episode\'s air date in each language\'s form', [
    inLanguage('fi', null, () => calendarDate('2026-11-03')),
    inLanguage('en', 'US', () => calendarDate('2026-11-03')),
    inLanguage('en', 'GB', () => calendarDate('2026-11-03')),
    inLanguage('de', null, () => calendarDate('2026-11-03')),
    calendarDate('2026-02-30'), calendarDate('soon'),
  ], ['3.11.2026', 'Nov 3, 2026', '3 Nov 2026', '3.11.2026', '', '']);
  check('a subtitle track named for its own language says the language once, in the interface\'s words', [
    inLanguage('de', null, () => subtitleLabel({ name: 'English' }, 'eng')),
    inLanguage('de', null, () => subtitleLabel({ name: 'SDH' }, 'eng')),
    inLanguage('de', null, () => subtitleLabel({ name: 'Englisch', forced: true }, 'en')),
    inLanguage('fi', null, () => subtitleLabel({ name: 'Suomi' }, 'fin')),
  ], ['Englisch', 'Englisch (SDH)', `Englisch (${inLanguage('de', null, () => t('subs.forced'))})`, 'Suomi']);
  check('a rating in the language\'s decimals', [
    inLanguage('fi', null, () => ratingText({ rating: 7.46 })),
    inLanguage('en', 'GB', () => ratingText({ rating: 7.46 })),
  ], ['★ 7,5', '★ 7.5']);
  check('an episode code as each language\'s television writes it', [
    inLanguage('en', null, () => episodeCode(1, 2)),
    inLanguage('fi', null, () => episodeCode(1, 2)),
    inLanguage('es', null, () => episodeCode(3, 10)),
    inLanguage('de', null, () => episodeCode(1, 2)),
  ], ['S1 E2', 'K1 J2', 'T3 E10', 'S1 F2']);
  check('a stored size and a download\'s in the same decimals', inLanguage('fi', null, () => [megabytes(18_140_000), amount(18_140_000), megabytes(5000)]),
    inLanguage('fi', null, () => [amount(18_140_000), t('size.mb', { n: '17,3' }), t('size.kb', { n: '5' })]));
  check('a film\'s size in gigabytes, a smaller one as a download\'s', inLanguage('fi', null, () => [fileSize(4.5 * 1024 ** 3), fileSize(700 * 1048576)]),
    inLanguage('fi', null, () => [t('size.gb', { n: '4,5' }), t('size.mb', { n: '700,0' })]));
  check('a whole percentage in the language\'s form', inLanguage('fi', null, () => wholePercent(1.2)).replace(/\s/g, ' '), '120 %');
  check('a name that says its year already', [nameHasYear('Iron Tide (2009)', 2009), nameHasYear('2009: Lost Memories', '2009'), nameHasYear('Iron Tide', 2009), nameHasYear('Iron Tide 120090', 2009), nameHasYear('Blade Runner 2049', 1982), nameHasYear('Anything', null)],
    [true, true, false, false, false, false]);
}

/* --------------------------------------------------- route.js: the address */

// The address is written from the view and read back into one, so what
// matters is that the pair agree: every place the player can be in must
// survive the trip through the address bar.
{
  check('a title loses its own year at the end', [titleWithoutYear('Luottomies-elokuva: All in - 2024', 2024), titleWithoutYear('Iron Tide (2009)', 2009), titleWithoutYear('Blade Runner 2049', 1982), titleWithoutYear('2012', 2009)],
    ['Luottomies-elokuva: All in', 'Iron Tide', 'Blade Runner 2049', '2012']);
  check('a name\'s tags say which copy it is', nameTags('Lakana [Multi-Sub] 4K (2022)'), ['Multi-Sub', '4K']);
  const film = (id, n, extra = {}) => ({ id, k: 1, n, year: 2022, ext: 'mp4', ...extra });
  const labels = versionLabels([film('1', 'Lakana - 2022', { ext: 'mkv' }), film('2', 'Lakana - 2022'), film('3', 'Other - 2022'),
    film('4', 'Marian paratiisi - 2019', { year: 2019 }), film('5', 'Marian paratiisi 4K - 2019', { year: 2019 }), film('6', 'Same - 2022'), film('7', 'Same - 2022'), film('8', 'Other 4K - 2022')]);
  check('copies of one film are told apart by what differs, and nothing names what does not', [labels.get('1:1'), labels.get('1:2'), labels.get('1:3'), labels.get('1:5'), labels.get('1:4'), labels.get('1:7'), labels.get('1:8')],
    [['MKV'], ['MP4'], undefined, ['4K'], undefined, undefined, ['4K']]);
  // The same film filed under each language: the category tells them apart.
  const filed = [film('s', 'Hungry - 2026', { cat: 'Spanish' }), film('a', 'Hungry - 2026', { cat: 'Arabic' }), film('t', 'Hungry - 2026', { cat: 'Thriller', ext: 'mkv' })];
  const byPlace = versionLabels(filed, (item) => item.cat);
  check('copies filed under other categories are named by them', ['1:s', '1:a', '1:t'].map((key) => byPlace.get(key)), [['Spanish', 'MP4'], ['Arabic', 'MP4'], ['Thriller', 'MKV']]);
  check('one card a title in a list, the first copy', oneCopyEach([...filed, film('o', 'Other - 2022'), { k: 0, id: 'c', n: 'Hungry - 2026' }]).map((x) => x.id), ['s', 'o', 'c']);
  // A starred copy is the one kept, in the first copy's place: kept out,
  // its card had no star and "Show only favourites" lost the title.
  check('one card a title keeps the starred copy', oneCopyEach([...filed, film('o', 'Other - 2022')], (x) => x.id === 'a').map((x) => x.id), ['a', 'o']);
  check('a series of films shares the part before the colon or the number',
    [franchiseKey('Luottomies-elokuva: All in - 2024', 2024), franchiseKey('Luottomies-elokuva: Lepoloma'), franchiseKey('Iron Tide 2'), franchiseKey('Iron Tide'), franchiseKey('Love')],
    ['luottomies-elokuva', 'luottomies-elokuva', 'iron tide', 'iron tide', null]);
  const all = [film('a', 'Luottomies-elokuva: All in - 2024', { year: 2024 }), film('b', 'Luottomies-elokuva: Lepoloma - 2022'),
    film('c', 'Luottomies-elokuva: All in - 2024', { year: 2024, ext: 'mkv' }), film('d', 'Something else - 2022'), film('e', 'Luottomies-elokuva: Lepoloma - 2022', { ext: 'mkv' })];
  const related = relatedTitles(all[0], all);
  check('the other copies and the other parts of a film', [related.versions.map((x) => x.id), related.parts.map((x) => x.id)], [['c'], ['b']]);
  // Alike: a category in common counts two, a genre or a year within five
  // one each; two wanted, the best first, then the higher rating, one copy
  // a title, and never a copy or a part of the film itself.
  const pool = [film('x', 'Iron Tide', { cats: ['7'], genre: 'Action, Thriller', year: 2010 }),
    film('p', 'Iron Tide 2', { cats: ['7'], year: 2012 }),
    film('s1', 'Steel Horizon', { cats: ['7'], genre: 'Action', year: 2011, rating: 6 }),
    film('s2', 'Crossfire Alley', { cats: ['7'], year: 1990, rating: 9 }),
    film('s3', 'Night Runner', { cats: ['9'], genre: 'thriller', year: 2013 }),
    film('s3b', 'Night Runner', { cats: ['8'], genre: 'thriller', year: 2013 }),
    film('n1', 'Paper Moons', { cats: ['9'], genre: 'Comedy', year: 2011 }),
    film('n2', 'Glasshouse', { cats: ['9'], genre: 'Thriller', year: 1980 })];
  check('the titles most like a film, best first', relatedTitles(pool[0], pool).similar.map((x) => x.id), ['s1', 's2', 's3']);
  // The class by the wider measure: a letterboxed 1080p film is 800 lines.
  check('a picture\'s size and class', [pictureSize({ width: 3840, height: 1600 }), pictureSize({ width: 1920, height: 800 }), pictureSize({ width: 1280, height: 534 }), pictureSize({ height: 576 }), pictureSize(null)],
    ['3840×1600, 4K', '1920×800, 1080p', '1280×534, 720p', '576p', '']);
  const now = Date.UTC(2026, 10, 5);
  check('new for two weeks after the provider added it', [isNew({ added: now - 3 * 86400e3 }, now), isNew({ added: now - 20 * 86400e3 }, now), isNew({}, now), isNew({ added: now + 86400e3 }, now)], [true, false, false, false]);
}

const trip = (view) => parseRoute(formatRoute(view));
check('the tab alone', formatRoute({ tab: 'live' }), '#/live');
check('a group within it', formatRoute({ tab: 'live', group: 'Finland' }), '#/live/Finland');
check('a topic within the group', formatRoute({ tab: 'live', group: 'Finland', sub: '312' }), '#/live/Finland/312');
check('a channel in its country', formatRoute({ tab: 'live', group: 'Finland', channel: '4321' }), '#/live/Finland?channel=4321');
check('a channel read back', parseRoute('#/live/Finland?channel=4321'), { tab: 'live', group: 'Finland', channel: '4321' });
check('a channel only in the channels', parseRoute('#/movie/Drama?channel=4321'), { tab: 'movie', group: 'Drama' });
check('All is a segment of its own', formatRoute({ tab: 'movie', group: null }), '#/movie/-');
check('a collection carries no group, and its words', formatRoute({ tab: 'fav', kind: 1 }), '#/favorites?kind=movie');
check('the types in words', [formatRoute({ tab: 'fav', kind: 'c' }), formatRoute({ tab: 'recent', kind: 0 }), formatRoute({ tab: 'recent', kind: 2 })],
  ['#/favorites?kind=category', '#/history?kind=channel', '#/history?kind=series']);
check('the history is "history" in the address, and its older word still reads',
  [formatRoute({ tab: 'recent' }), parseRoute('#/history?kind=movie'), parseRoute('#/recent?series=5')],
  ['#/history', { tab: 'recent', kind: 1 }, { tab: 'recent', series: '5' }]);
check('the guide alone, and over a group and a topic', [formatRoute({ tab: 'live', guide: true }), formatRoute({ tab: 'live', group: 'Finland', sub: '312', guide: true })],
  ['#/guide', '#/guide/Finland/312']);
check('the guide read back as the channels with the guide open', [parseRoute('#/guide'), parseRoute('#/guide/Finland?channel=4')],
  [{ tab: 'live', guide: true }, { tab: 'live', guide: true, group: 'Finland', channel: '4' }]);
check('the guide belongs to the channels alone', formatRoute({ tab: 'movie', group: 'Action', guide: true }), '#/movie/Action');
check('a film in its list', [formatRoute({ tab: 'movie', group: 'Action', movie: '5000' }), parseRoute('#/movie/Action?movie=5000')],
  ['#/movie/Action?movie=5000', { tab: 'movie', group: 'Action', movie: '5000' }]);
check('a film only in the films', [parseRoute('#/live/Finland?movie=5000'), parseRoute('#/favorites?movie=5000')], [{ tab: 'live', group: 'Finland' }, { tab: 'fav' }]);
check('an older address still reads', [parseRoute('#/fav?kind=1'), parseRoute('#/recent?kind=0'), parseRoute('#/fav?kind=c')],
  [{ tab: 'fav', kind: 1 }, { tab: 'recent', kind: 0 }, { tab: 'fav', kind: 'c' }]);
check('a drill-down rides along', formatRoute({ tab: 'series', group: 'Drama', series: '1234' }), '#/series/Drama?series=1234');
check('a series inside a favourite category', formatRoute({ tab: 'fav', cat: 'live:312', series: '99' }),
  '#/favorites?cat=live%3A312&series=99');
check('a group whose name is a path separator', formatRoute({ tab: 'live', group: 'A/B' }), '#/live/A%2FB');
check('a group named like All is not All', trip({ tab: 'live', group: '-' }), { tab: 'live', group: '-' });

check('a topic returns as it went', trip({ tab: 'live', group: 'Suomi', sub: '312' }), { tab: 'live', group: 'Suomi', sub: '312' });
check('All returns as All', trip({ tab: 'movie', group: null }), { tab: 'movie', group: null });
check('a collection returns without a group', trip({ tab: 'recent', kind: 0 }), { tab: 'recent', kind: 0 });
check('the category filter keeps its own type', trip({ tab: 'fav', kind: 'c' }), { tab: 'fav', kind: 'c' });
check('the drill-down returns whole', trip({ tab: 'fav', cat: 'live:g:Finland', series: '99' }),
  { tab: 'fav', cat: 'live:g:Finland', series: '99' });
// A group not chosen and All are different answers: the first leaves the
// player to pick one, the second costs the whole list.
check('no group is not All', trip({ tab: 'live' }), { tab: 'live' });

check('an empty address names no place', parseRoute(''), null);
check('a bare hash names no place', parseRoute('#'), null);
check('a tab that does not exist names no place', parseRoute('#/telly/Finland'), null);
check('an address from elsewhere names no place', parseRoute('#some-anchor'), null);
check('an unknown type filter is dropped, the place kept', parseRoute('#/favorites?kind=film'), { tab: 'fav' });
check('a half-escaped group is taken as it stands', parseRoute('#/live/100%'), { tab: 'live', group: '100%' });
check('extra segments are ignored', parseRoute('#/live/Finland/312/extra'), { tab: 'live', group: 'Finland', sub: '312' });

/* --------------------------------------- player.html: the elements found */

// The scripts reach the markup by id alone. An id only one of the two knows
// — a control renamed in the markup, a lookup left behind — costs nothing
// until the line runs, and then it takes down whatever called it: a toast
// that cannot find the element for its text turns a handled error into an
// unexpected one, and the message the viewer gets names neither. Cheaper to
// read the two files against each other than to meet it in the player.
const fs = await import('node:fs');
const source = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const inMarkup = new Set([...source('player.html').matchAll(/id="([\w-]+)"/g)].map((m) => m[1]));
// An id the scripts give an element they build themselves is theirs, not
// the markup's; a lookup of one is answered once it has been built.
const scriptFiles = fs.readdirSync(new URL('../js', import.meta.url)).filter((name) => name.endsWith('.js'));
const built = new Set();
const lookups = new Map();
for (const name of scriptFiles) {
  const text = source(`js/${name}`);
  for (const m of text.matchAll(/\.id = '([\w-]+)'/g)) built.add(m[1]);
  for (const m of text.matchAll(/(?:\$|getElementById)\('([\w-]+)'\)/g)) {
    if (!lookups.has(m[1])) lookups.set(m[1], name);
  }
}
check('every element the scripts look up by id is in player.html',
  [...lookups].filter(([id]) => !inMarkup.has(id) && !built.has(id)).map(([id, name]) => `${id} (js/${name})`), []);

/* ------------------------------------------------- the stylesheets: contrast */

// The text colours against every ground they sit on, by WCAG's formula:
// 4.5:1 for the small text, and the selected row is a ground too.
const css = stylesheets();
// The first value of a colour given as #rrggbb or rgba(): the dark theme's,
// which comes first. A see-through one (the hover's veil) is laid over the
// solid panel it is drawn on, as the browser lays it.
const cssVar = (name) => {
  const value = (css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6}|rgba\\([^)]*\\))`, 'i')) || [])[1];
  if (!value || value.startsWith('#')) return value;
  const [r, g, b, a] = value.match(/[\d.]+/g).map(Number);
  const under = cssVar('panel-solid');
  const mix = (c, i) => Math.round(c * a + parseInt(under.slice(i, i + 2), 16) * (1 - a));
  return `#${[mix(r, 1), mix(g, 3), mix(b, 5)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const grounds = { bg: cssVar('bg'), panel: cssVar('panel-solid'), 'panel-2': cssVar('panel-2'), 'row-hover': cssVar('row-hover'), selected: '#202538' };
for (const [text, least] of [['dim', 4.5], ['muted', 4.5], ['text', 7]]) {
  for (const [ground, hex] of Object.entries(grounds)) {
    const ratio = contrast(cssVar(text), hex);
    check(`--${text} on --${ground} reaches ${least}:1 (${ratio.toFixed(2)})`, ratio >= least, true);
  }
}

// Under a pointer (the shared rule in css/last.css), in both themes: the
// words on the accent's soft ground, white on the accent's darker one, and
// the line against the pane it stands on (3:1, a mark and not a word).
for (const [theme, from] of [['dark', ':root {'], ['light', ':root[data-theme="light"]'], ['the picture in the light theme', ':root[data-theme="light"] .videowrap {']]) {
  const block = css.slice(css.indexOf(from)).match(/\{([^}]*)\}/)[1];
  const colour = (name) => (block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i')) || [])[1] ?? (theme === 'dark' || name === 'accent' ? cssVar(name) : `--${name} is not set`);
  for (const [text, ground, least] of [['text', 'accent-soft-hover', 7], ['muted', 'accent-soft-hover', 4.5], ['accent-ink', 'accent-soft-hover', 4.5], ['danger', 'danger-soft', 4.5], ['accent', 'panel-solid', 3]]) {
    const ratio = contrast(colour(text), colour(ground));
    check(`${theme}, under a pointer: --${text} on --${ground} reaches ${least}:1 (${ratio.toFixed(2)})`, ratio >= least, true);
  }
}
check('white on --accent-hover reaches 4.5:1', contrast('#ffffff', cssVar('accent-hover')) >= 4.5, true);

/* ------------------------------------- remux.js: one operation at a time */

// A SourceBuffer does one thing at a time, and an append issued while a
// removal is under way throws. The eviction once ran beside the append
// queue: some 35 seconds into a high-bitrate film the two met, the append
// threw "SourceBuffer rejected the segment", and the picture stopped when
// the minute already buffered ran out. The fake buffer below throws as
// Chrome's does, and takes a few milliseconds over each operation.
{
  const { Remuxer } = await import('../js/remux.js');
  class FakeBuffer extends EventTarget {
    constructor() { super(); this.updating = false; this.ranges = [[0, 160]]; this.calls = []; }
    get buffered() { const r = this.ranges; return { length: r.length, start: (i) => r[i][0], end: (i) => r[i][1] }; }
    work(name, then) {
      if (this.updating) throw new DOMException(`${name} while updating`, 'InvalidStateError');
      this.updating = true;
      this.calls.push(name);
      setTimeout(() => { then(); this.updating = false; this.dispatchEvent(new Event('updateend')); }, 3);
    }
    appendBuffer() { this.work('append', () => {}); }
    remove(from, to) { this.work('remove', () => { this.ranges = [[Math.max(this.ranges[0][0], to), this.ranges[0][1]]]; }); }
  }
  const errors = [];
  const remuxer = new Remuxer({ currentTime: 100 }, 'http://x/', { onError: (err) => errors.push(err.message) });
  remuxer.ms = { readyState: 'open', duration: 200 };
  const sb = new FakeBuffer();
  remuxer.buffers.video = sb;
  // The order the pump and the wait for room produce them in under load:
  // an eviction starts, appends arrive while it runs, another eviction
  // comes in among them, and a seek clears the lot.
  const work = [remuxer.evict('video'), remuxer.append('video', new Uint8Array(1)), remuxer.append('video', new Uint8Array(1)),
    remuxer.evict('video'), remuxer.append('video', new Uint8Array(1))];
  await Promise.all(work);
  check('appends and evictions take turns on the buffer', { errors, calls: sb.calls }, { errors: [], calls: ['remove', 'append', 'append', 'append'] });
  check('the eviction keeps the half-minute behind the playback position', sb.ranges, [[70, 160]]);
  await Promise.all([remuxer.append('video', new Uint8Array(1)), remuxer.clear()]);
  check('a seek clears the buffer after the append in flight, not over it', { errors, calls: sb.calls.slice(4) }, { errors: [], calls: ['append', 'remove'] });
}

// The browser's limit is in bytes, and a high-bitrate film reaches it with
// less than the minute ahead the download aims for. A full buffer once
// ended the film: appendBuffer's QuotaExceededError was turned into
// "SourceBuffer rejected the segment" before anything looked at it. The
// fake below holds 40 seconds and throws as Chrome does when it is full.
// The unpacker's own warnings are kept out of the report.
const quietly = async (work) => {
  const warn = console.warn;
  console.warn = () => {};
  try { await work(); } finally { console.warn = warn; }
};
await quietly(async () => {
  const { Remuxer } = await import('../js/remux.js');
  class FullBuffer extends EventTarget {
    constructor() { super(); this.updating = false; this.ranges = [[0, 40]]; this.appended = 0; this.refused = 0; }
    get buffered() { const r = this.ranges; return { length: r.length, start: (i) => r[i][0], end: (i) => r[i][1] }; }
    settle(then) { this.updating = true; setTimeout(() => { then(); this.updating = false; this.dispatchEvent(new Event('updateend')); }, 2); }
    appendBuffer() {
      if (this.ranges[0][1] - this.ranges[0][0] >= 40) { this.refused++; throw new DOMException('the buffer is full', 'QuotaExceededError'); }
      this.settle(() => { this.ranges[0][1] += 2; this.appended++; });
    }
    remove(from, to) { this.settle(() => { this.ranges = [[Math.max(this.ranges[0][0], to), this.ranges[0][1]]]; }); }
  }
  const errors = [];
  const video = { currentTime: 2 };
  const remuxer = new Remuxer(video, 'http://x/', { onError: (err) => errors.push(err.message) });
  remuxer.ms = { readyState: 'open', duration: 200 };
  const sb = new FullBuffer();
  remuxer.buffers.video = sb;
  const appended = remuxer.append('video', new Uint8Array(10));
  await new Promise((resolve) => setTimeout(resolve, 100));
  check('a full buffer holds the append back rather than ending the film',
    { errors, appended: sb.appended, waiting: remuxer.quotaWaits, queued: remuxer.queued },
    { errors: [], appended: 0, waiting: 1, queued: 10 });
  video.currentTime = 20;     // playback moves on, and the watched part can go
  await appended;
  check('once playback has moved on, the watched part goes and the append gets in',
    { errors, appended: sb.appended, waiting: remuxer.quotaWaits, queued: remuxer.queued, kept: sb.ranges[0][0] },
    { errors: [], appended: 1, waiting: 0, queued: 0, kept: 15 });
  check('the read-ahead is held a quarter below what the full buffer held', remuxer.readAhead().ahead, 28);

  // Seconds turned into bytes: a 1080p remux at 30 Mbit/s holds some 25
  // seconds in the budget, the demo episode's 175 kbit/s the full minute.
  const heavy = new Remuxer({ currentTime: 0 }, 'http://x/');
  heavy.rate = { bytes: 30e6 / 8 * 10, seconds: 10 };
  const light = new Remuxer({ currentTime: 0 }, 'http://x/');
  light.rate = { bytes: 175e3 / 8 * 10, seconds: 10 };
  const round = ({ ahead, behind }) => ({ ahead: Math.round(ahead), behind: Math.round(behind) });
  check('a high bit rate reads less far ahead and keeps less behind', round(heavy.readAhead()), { ahead: 19, behind: 6 });
  check('a low bit rate keeps the minute ahead and the half-minute behind', round(light.readAhead()), { ahead: 60, behind: 30 });
});

// One failed read of the seek table once cost the whole film its seeking.
// The read follows a seek's cut connection, and a provider still counting
// that one refuses it: it is asked again, and only an answer — a table or
// bytes that are none, a range past the end — ends the asking for good.
await quietly(async () => {
  const { Remuxer } = await import('../js/remux.js');
  const realFetch = globalThis.fetch;
  const answers = [];
  globalThis.fetch = async () => {
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return new Response(next.body || null, { status: next.status });
  };
  const table = () => {
    const remuxer = new Remuxer({ currentTime: 0 }, 'http://x/');
    remuxer.header = { cuesPosition: 1000, segmentStart: 40, timestampScale: 1e6 };
    remuxer.videoTrack = { number: 1 };
    return remuxer;
  };
  try {
    const refused = table();
    answers.push(new TypeError('Failed to fetch'), { status: 400 }, { status: 206, body: new Uint8Array([1, 2, 3]) });
    await refused.loadCues();
    check('a refused read of the seek table is asked again until it is answered',
      { left: answers.length, tried: refused.cuesTried }, { left: 0, tried: true });
    const past = table();
    answers.push({ status: 416 });
    await past.loadCues();
    check('a table past the end of the file is given up on at once', { left: answers.length, tried: past.cuesTried }, { left: 0, tried: true });
  } finally {
    globalThis.fetch = realFetch;
  }
});

/* ------------------------------- library.js: categories into groups */

// A provider writes its two levels its own way, and each list is read by
// the way most of it is written. One provider's nine hundred channel categories
// ("UK| Sport") and several hundred series categories ("France Series") each stood as
// a group of their own, as only the spaced dash was read.
{
  const cats = (names) => names.map((name, id) => ({ id: String(id), name }));
  const shape = (names) => buildGroups(cats(names)).map((g) => [g.name, g.cats.map((c) => c.sub)]);
  check('a spaced dash splits a country from its topic',
    shape(['Sweden - Sport', 'Sweden - Barn', 'Sweden', 'Music']), [['Music', [null]], ['Sweden', ['Sport', 'Barn', null]]]);
  check('a code closed by a bar does, when most of the list is written so',
    shape(['UK| Sport', 'UK| News HD', '|SE| Barn', 'EX-YU | Sport', 'For adults']),
    [['EX-YU', ['Sport']], ['For adults', [null]], ['SE', ['Barn']], ['UK', ['Sport', 'News HD']]]);
  check('one bar in a list of another habit is a name',
    shape(['Sweden - Sport', 'Sweden - Barn', 'MTV | HD', 'Music']).map((g) => g[0]), ['MTV | HD', 'Music', 'Sweden']);
  check('a shared "Movies:" goes before either is read',
    shape(['Movies: NL - Kids', 'Movies: NL - Docu', 'Movies: Nordic 4K', 'Movies: Nordic Kids']),
    [['NL', ['Kids', 'Docu']], ['Nordic 4K', [null]], ['Nordic Kids', [null]]]);
  // Past a hundred groups the first word is the subject.
  const many = Array.from({ length: 101 }, (_, i) => `Land${i} Series`);
  const long = shape([...many, 'France Series', 'France Cinema', 'France', 'PT/BR - Kids', 'PT/BR Novelas', '2026 Ramadan', '2026 Kids', 'Agent Pier 007']);
  const group = (name) => long.find((g) => g[0] === name)?.[1];
  check('a long list without separators groups by the word several categories begin with',
    [group('France'), group('PT/BR')], [['Series', 'Cinema', null], ['Kids', 'Novelas']]);
  const arabic = shape([...many, 'أفلام عربية', 'مسلسلات تركية', '2026 رمضانك', 'QSN+ أفلام 4K HDR UHD']);
  check('in a long list the names written in Arabic are one group, each a topic in its own words',
    [arabic.find((g) => g[0] === 'Arabic')?.[1], arabic.some((g) => g[0].startsWith('QSN'))], [['أفلام عربية', 'مسلسلات تركية', '2026 رمضانك'], true]);
  check('a word nothing shares stays in its name, and a number is no subject',
    [group('Land7 Series'), group('Agent Pier 007'), group('2026 Ramadan'), group('2026')], [[null], [null], [null], undefined]);
}

/* --------------------------- name.js: a title without its filing tag */

// Films and series are filed by a tag in front of the title; when most of
// a set begins with one it goes from each, whichever it is.
{
  const films = ['Q+ - Harbour Lights (2019)', '4K-Q+ - Harbour Lights (2019)', 'QA-XB-S-S - Quay Song', 'SPT- Pier v Dock 05.05.2024', 'VQ -The Mole (2022)',
    'QF: Jetty (2024)', '4K-QC: Breakwater (US)', '4K -QC- Groyne (2025)', 'QA-SUBS Land of Tides (2020)', 'QSC+ - Tide Watch', 'PT/BR - Cais (2020)', '\u0650QA-SUB - Little Lord (1980)', 'EN - IT - Welcome to Dock', 'WALL-E (2008)', 'It - Chapter Two', 'X-Men - Pier Days', 'Thor: Love and Tide'].map((n) => ({ n, k: 1 }));
  const clean = nameCleaner(['Films'], films);
  check('a filing tag goes from a title, in every form a list writes it, and once',
    films.map((f) => clean(f.n)),
    ['Harbour Lights (2019)', 'Harbour Lights (2019)', 'Quay Song', 'Pier v Dock 05.05.2024', 'The Mole (2022)',
      'Jetty (2024)', 'Breakwater (US)', 'Groyne (2025)', 'Land of Tides (2020)', 'Tide Watch', 'Cais (2020)', 'Little Lord (1980)', 'IT - Welcome to Dock', 'WALL-E (2008)', 'It - Chapter Two', 'X-Men - Pier Days', 'Thor: Love and Tide']);
  const french = ['FR - Quai (2001)', 'FR - Jetée (2011)', '4K-FR - Harbour Lights (2019)'].map((n) => ({ n, k: 1 }));
  check('under its own country a film with a longer tag loses it as the others lose theirs',
    french.map((f) => nameCleaner(['FR'], french)(f.n)), ['Quai (2001)', 'Jetée (2011)', 'Harbour Lights (2019)']);
  const copies = [{ k: 1, id: 1, n: 'Q+ - Harbour Lights (2019)', year: 2019 }, { k: 1, id: 2, n: '4K-Q+ - Harbour Lights (2019)', year: 2019 }, { k: 1, id: 3, n: 'Q+ - Harbour Nights (2019)', year: 2019 }];
  check('two copies of a film filed by different tags are one title in a list, the other on its page with what tells it apart',
    [oneCopyEach(copies).map((c) => c.id), [...versionLabels(copies)].map(([key, own]) => `${key} ${own.join()}`)], [[1, 3], ['1:2 4K']]);
  const [plain, sized] = copies;
  const told = versionLabels(copies.slice(0, 2));
  check('each of the two can be chosen from the other\'s page: the sized one from the plain, the plain one from the sized',
    [versionChoices(plain, [sized], told).map((c) => c.id), versionChoices(sized, [plain], told).map((c) => c.id)], [[2], [1]]);
  const twins = [{ k: 1, id: 7, n: 'EN - Pier (2020)', year: 2020 }, { k: 1, id: 8, n: 'EN - Pier (2020)', year: 2020 }];
  check('two copies nothing tells apart are still no choice', versionChoices(twins[0], [twins[1]], versionLabels(twins)), []);
  check('which copy a cover is, in two or three letters: from its name, then the picture found, then its category',
    [qualityMark('4K-Q+ - Harbour Lights'), qualityMark('Harbour Lights 2160p'), qualityMark('Q+ - Harbour Lights', null, 'HARBOUR+ MOVIES ⁴ᴷ ³⁸⁴⁰ᴾ'), qualityMark('Pier', { width: 1920, height: 800 }, 'FILMY 4K'),
      qualityMark('Pier', null, 'KINO HD'), qualityMark('HD Pier and the SD Quay'), qualityMark('Pier', null, 'KINO'), qualityMark('Pier 8K')],
    ['4K', '4K', '4K', 'FHD', 'HD', '', '', '8K']);
  const feeds = ['Q+: Pier Uno', 'Q+: Pier Dos', 'Q+: Pier Sport', 'Canal Quay'].map((n) => ({ n, k: 0 }));
  check('the tag most channels of a set begin with goes, whatever short word it is',
    [feeds.map((f) => nameCleaner(['ES', 'Harbour'], feeds)(f.n)), ['24/7: Pier', '24/7: Quay', '24/7: Dock'].map((n, i, all) => nameCleaner(['KU'], all.map((x) => ({ n: x, k: 0 })))(n))],
    [['Pier Uno', 'Pier Dos', 'Pier Sport', 'Canal Quay'], ['Pier', 'Quay', 'Dock']]);
  const filedBy = (tag, n) => Array.from({ length: n }, (_, i) => ({ n: `${tag} - Pier ${i}`, k: 1 }));
  check('the tags a one-category group files its titles by are its topics: the common one general, the others by what they add',
    tagTopics([...filedBy('XXX', 5), ...filedBy('XXX-RETRO', 2), { n: 'Loose Title', k: 1 }], 'General', 'en')?.map((t) => [t.id, t.label, t.count]),
    [['tag:XXX', 'General', 5], ['tag:XXX-RETRO', 'Retro', 2]]);
  check('tags with nothing in common keep their own letters; one tag, or a single stray title of another, makes no topics',
    [tagTopics([...filedBy('BN', 3), ...filedBy('IN-BI', 2)], 'General', 'en')?.map((t) => t.label), tagTopics(filedBy('NL', 4), 'General', 'en'), tagTopics([...filedBy('NL', 4), ...filedBy('EN', 1)], 'General', 'en')],
    [['BN', 'IN-BI'], null, null]);
  check('a topic made of a tag is told from the others', [topicTag('tag:XXX-RETRO'), topicTag('code:FR'), topicTag('662')], ['XXX-RETRO', null, null]);
  check('channels are never read so', nameCleaner(['Sport'], ['F1 - Qualifying', 'F1 - Race', 'F1 - Sprint'].map((n) => ({ n, k: 0 }))), null);
}

/* ------------------------------------ display.js: a name as it is shown */

// Raised letters are the picture's quality, ornaments nothing, and a name
// in capitals throughout is set as names are written. The name an item is
// kept by is not touched: these are what a row shows.
check('raised letters become the name\'s tags in ordinary letters, ornaments go',
  [nameParts('SE: SVT 1 ᴴᴰ ◉'), nameParts('Harbour Sport ᴿᴬᵂ ⁶⁰ᶠᵖˢ ⚽'), nameParts('Quay Films ⁴ᴷ ³⁸⁴⁰ᴾ ᴰᵒˡᵇʸ ⱽᶦˢᶦᵒⁿ'), nameParts('Pier ᴴᴰ/ᴿᴬᵂ')],
  [{ text: 'SE: SVT 1', tags: 'HD' }, { text: 'Harbour Sport', tags: 'RAW 60FPS' }, { text: 'Quay Films', tags: '4K Dolby Vision' }, { text: 'Pier', tags: 'HD/RAW' }]);
check('a name without them, and one that is nothing else, are whole',
  [nameParts('Lighthouse TV'), nameParts('ᵁᴴᴰ ³⁸⁴⁰ᴾ').text], [{ text: 'Lighthouse TV', tags: '' }, 'ᵁᴴᴰ ³⁸⁴⁰ᴾ']);
check('capitals throughout are set as a name is written; initials and numbers stay',
  ['BBC ONE LONDON', 'HARBOUR SPORT NEWS HD', 'THE QUAY OF THE NORTH', 'RTL TV4 3SAT', 'CNBC HGTV ESPN UEFA', 'MEN\'S PIER CUP', 'ÇOCUKLAR TV'].map((n) => present(n)),
  ['BBC One London', 'Harbour Sport News HD', 'The Quay of the North', 'RTL TV4 3SAT', 'CNBC HGTV ESPN UEFA', 'Men\'s Pier Cup', 'Çocuklar TV']);
check('short words that are words are lowered, the rest of that length are initials',
  ['SKY NOW MAX FOX', 'NBC CBS PPV VIP'].map((n) => present(n)), ['Sky Now Max Fox', 'NBC CBS PPV VIP']);
check('two letters that are a word and a code: a word before a word, a code at the end and before a colon',
  ['MADE IN CHELSEA', 'NO EVENT TODAY', 'HARBOUR KIDS DE', 'NO: HARBOUR SPORT', 'IT| PIER CINEMA'].map((n) => present(n)),
  ['Made in Chelsea', 'No Event Today', 'Harbour Kids DE', 'NO: Harbour Sport', 'IT| Pier Cinema']);
check('a name someone already set in lower case is left alone', ['Yle TV1', 'DE: Sky Go Filme 1 4K', 'iCarly'].map((n) => present(n)), ['Yle TV1', 'DE: Sky Go Filme 1 4K', 'iCarly']);
check('a category is set as a name too: its words are mostly names (a studio, a service, a series of films)',
  ['NORTHSTAR PICTURES', 'TVX ARABIA', 'AGENT PIER 007', 'KING OF THE HARBOUR'].map((n) => presentGroup(n, 'movie')), ['Northstar Pictures', 'TVX Arabia', 'Agent Pier 007', 'King of the Harbour']);
check('a group among the films goes without the word its tab says and without the size in raised letters',
  ['8K FILMS ⁸ᴷ ⁴³²⁰ᵖ', 'QSN+ MOVIES ⁴ᴷ ³⁸⁴⁰ᴾ', 'CHRISTIAN MOVIES', 'ASIA MOVIES (MULTI-SUBS)', 'MOVIES', 'PIER SERIES'].map((n) => presentGroup(n, 'movie')),
  ['8K', 'QSN+', 'Christian', 'Asia (Multi-Subs)', 'Movies', 'Pier Series']);
check('among the series it is their word that goes, and among the channels nothing does',
  [presentGroup('QSN+ SERIES ⁴ᴷ ³⁸⁴⁰ᴾ', 'series'), presentGroup('RELAX MOVIES ᴴᴰ', 'live')], ['QSN+', 'Relax Movies']);
check('a topic among the channels goes without the raised letters, and one that is nothing else is the general one',
  ['FINLAND ᴴᴰ/ᴿᴬᵂ', 'FINLAND ⱽᴵᴾ', 'VIAPLAY PPV ⱽᴵᴾ', 'ᵁᴴᴰ ³⁸⁴⁰ᴾ'].map((n) => presentTopic(n, 'live')), ['Finland', 'Finland', 'Viaplay PPV', '']);
check('among the films a topic keeps its quality, without the count of lines that repeats it',
  ['SERIES ⁴ᴷ ³⁸⁴⁰ᴾ ᴰᵒˡᵇʸ ⱽᶦˢᶦᵒⁿ', 'MOVIES ᴰᴼᴸᴮʸ ᴬᵁᴰᴵᴼ', 'KIDS'].map((n) => presentTopic(n, 'series')), ['Series 4K Dolby Vision', 'Movies Dolby Audio', 'Kids']);
check('a group\'s name never carries them', [presentGroup('RELAX ᵁᴴᴰ ³⁸⁴⁰ᴾ ☼', 'live'), presentGroup('QSN+ SERIES ⁴ᴷ ³⁸⁴⁰ᴾ', 'series')], ['Relax', 'QSN+']);
check('one line of text ends with the tags, and a row takes them apart again',
  [present('SVT 1 ᴴᴰ ◉'), splitTags('SVT 1 HD', 'SVT 1 ᴴᴰ ◉'), splitTags('Lighthouse TV', 'Lighthouse TV')], ['SVT 1 HD', ['SVT 1', 'HD'], ['Lighthouse TV', '']]);
check('letters without case are neither loud nor changed', present('AR: يوميات رفيق'), 'AR: يوميات رفيق');
check('a search finds a raised letter by the letter', [searchKey('SVT 1 ᴴᴰ').includes('hd'), searchKey('Eläinkanava')], [true, 'elainkanava']);
check('a name is kept with one space between its words: two put "PIER  SPORT 5" above "PIER SPORT 1"',
  ['FI: PIER  SPORT 5', ' Pier\u00a0TV '].map(spaced), ['FI: PIER SPORT 5', 'Pier TV']);

/* --------------------------- grouplabel.js: a group in the viewer's language */

// A group named by a code or by a country's name in some language is shown
// in the interface's; what it is kept by does not change.
{
  const group = (name, ...topics) => ({ name, cats: topics.length ? topics.map((sub) => ({ sub })) : [{ sub: null }] });
  const labels = (tag, ...groups) => { const map = groupLabels(groups, tag); return groups.map((g) => map.get(g.name) ?? null); };
  check('a country is named in the language, by its code or by its name in any',
    labels('fi', group('FI', 'Sport'), group('Sweden'), group('Türkiye'), group('UK', 'News'), group('NOR')),
    ['Suomi', 'Ruotsi', 'Turkki', 'Iso-Britannia', 'Norja']);
  check('and in another language', labels('de', group('FI'), group('Sweden'), group('Suomi')), ['Finnland', 'Schweden', null]);
  check('a name that is already the language\'s, or no country at all, stays as written',
    labels('fi', group('Albania'), group('Harbour'), group('4K', 'Relax'), group('Streamly', 'Kids')), [null, null, null, null]);
  // What a channel is about, as lists filed by subject write it: the
  // thirty tags of a public list, of which twenty are words of this
  // table, two were here already and the rest are genres (js/genres.js).
  const SUBJECTS = ['Animation', 'Auto', 'Business', 'Classic', 'Comedy', 'Cooking', 'Culture', 'Documentary', 'Education', 'Entertainment', 'Family', 'General',
    'Interactive', 'Kids', 'Legislative', 'Lifestyle', 'Movies', 'Music', 'News', 'Outdoor', 'Public', 'Relax', 'Religious', 'Science', 'Series', 'Shop', 'Sports', 'Travel', 'Weather'];
  check('a subject is named in the language', labels('fi', group('Kids'), group('NEWS'), group('Weather'), group('Shop'), group('Legislative'), group('Sports'), group('Movies')),
    ['Lapset', 'Uutiset', 'Sää', 'Ostoskanavat', 'Parlamentti', 'Urheilu', 'Elokuvat']);
  check('and stays as written in English, but for the one that is cut short', labels('en', ...SUBJECTS.map((name) => group(name))).filter(Boolean), ['Relaxation']);
  check('every subject has a name in every language of the interface: none is left empty, and few are the English word',
    Object.keys(LANGUAGES).filter((lang) => lang !== 'en' && labels(lang, ...SUBJECTS.map((name) => group(name))).filter(Boolean).length < 23), []);
  check('a genre written another way than the table\'s English stays its list\'s own', labels('fi', group('Documentaries'), group('Sci-Fi')), [null, null]);
  check('a topic is named the same way; a code of two letters and a provider\'s own word are not',
    ['Kids', 'Sports', 'General', 'TS', 'Viaplay', 'SPORT VIP'].map((name) => topicName(name, 'live', 'fi')), ['Lapset', 'Urheilu', 'Yleiset', 'TS', 'Viaplay', 'Sport VIP']);
  check('the topics overrule a code that is another country\'s by ISO',
    labels('en', group('SR', 'Serbia HD', 'Serbia VIP'), group('TN', 'Taiwan HD'), group('MA', 'Malta HD', 'Malta VIP', 'Malaysia')),
    ['Serbia', 'Taiwan', 'Malta']);
  check('one stray topic in many overrules nothing',
    labels('en', group('UK', 'Ukraine', ...Array.from({ length: 20 }, (_, i) => `Sport ${i}`))), ['United Kingdom']);
  check('a code whose topics name other countries and never its own is the provider\'s own word',
    labels('en', group('CR', 'Islands', 'Haiti', 'Play')), [null]);
  check('"AR" and "LA" are a country\'s only where the topics say so',
    labels('en', group('AR', 'Morocco', 'Sport', 'Kids'), group('LA', 'Colombia', 'Ecuador', 'General'), group('SR', 'Sport')), ['Arabic', 'Latin America', 'Serbia']);
  check('but then they are', labels('en', group('AR', 'Argentina HD', 'Sport')), ['Argentina']);
  check('a language is named too, by its code when the topics say it and by its English name',
    labels('fi', group('KU', 'Kurdish Sport', 'Kurdish News'), group('EN', 'Comedy'), group('Hebrew'), group('QX', 'Harbour TV')),
    ['Kurdi', 'Englanti', 'Heprea', null]);
  check('parts of the world as listings write them', labels('fi', group('AFR', 'Somalia', 'VIP'), group('ASIA', 'Hindi'), group('Latino')),
    ['Afrikka', 'Aasia', 'Latinalainen Amerikka']);
  check('the continents in every language of the interface, as Chrome\'s own data has none of them',
    Object.keys(LANGUAGES).filter((lang) => labels(lang, group('AFR'), group('ASIA'), group('EUROPE')).some((name) => !name || /^[A-Z]+$/.test(name))), []);
  check('what is no country and written alike everywhere: the former Yugoslavia, adult entertainment, relaxation',
    [...labels('fi', group('EXYU', '24/7'), group('EX-YU'), group('FOR ADULTS'), group('RX', 'Relax 4K')), ...labels('fi', group('EX', 'Movies'))],
    ['Entinen Jugoslavia', null, 'Aikuisviihde', 'Rentoutuminen', 'Entinen Jugoslavia']);
  check('each of them in every language of the interface',
    Object.keys(LANGUAGES).filter((lang) => labels(lang, group('EXYU'), group('XXX'), group('RX'), group('NORDIC'), group('QC')).some((name) => !name)), []);
  check('topics naming the code\'s language and never its country make it the language; two codes with a slash are both named',
    labels('fi', group('BN', 'Bengali'), group('PT/BR', 'Filmes', 'Terror')), ['Bengali', 'Portugali / Brasilia']);
  check('a code that shortens what its topics begin with is that, not the country ISO gives it; without such a topic it is the country',
    [...labels('en', group('CR', 'Caribbean AMP', 'Haiti', 'Play'), group('TS', 'Tennis TV'), group('WT', 'World Cricket')), ...labels('en', group('CR', 'Costa Rica', 'Sport'))],
    ['Caribbean', 'Tennis', 'World Tour', 'Costa Rica']);
  check('a group whose topics are several sports is the sports, whatever it is called; one sport\'s own group is not',
    labels('fi', group('SOCCER', 'Basketball', 'American Football', 'Hockey', 'Formula 1', 'Replays'), group('GOLF', 'PGA', 'Masters', 'Golf TV')), ['Urheilu', null]);
  check('Quebec by its code and by its name', [...labels('fi', group('QC', 'Films', 'Documentaire')), ...labels('en', group('QUÉBEC'))], ['Quebec', 'Quebec']);
  check('the adult group however it is written, and its age limit as the language writes one',
    [['FOR ADULTS', 'XXX', 'Adult', 'Kids'].map(isAdultGroup), ageMark('fi-FI'), ageMark('en-GB')], [[true, true, true, false], 'K18', '18+']);
  check('two groups never share a label: the country has it', labels('fi', group('GREEK'), group('GREECE')), [null, 'Kreikka']);
  check('a name that is a sentence is the short one', labels('en', group('HK', 'Hongkong 4K')), ['Hong Kong']);
}

// A group that is no country says each channel's country in its name:
// those codes are its topics, and under one the code is off the names.
{
  const list = (...names) => names.map((n) => ({ n }));
  const mixed = list('FR: Canal Harbour', 'FR: Canal Harbour 2', 'GR: Nova Pier', 'HR| Arena Quay', 'NEXT | Dock Films', 'Lighthouse TV');
  check('the countries the names begin with are topics, in alphabetical order',
    codeTopics(mixed, 'fi')?.map((t) => [t.id, t.label, t.count]), [['code:GR', 'Kreikka', 1], ['code:HR', 'Kroatia', 1], ['code:FR', 'Ranska', 2]]);
  check('one country alone, or names mostly without one, make no topics',
    [codeTopics(list('FI: Yle', 'FI: MTV', 'FI: Nelonen'), 'fi'), codeTopics(list('FR: A', 'GR: B', 'One', 'Two', 'Three'), 'fi')], [null, null]);
  check('a word that is no country is no topic, and a name\'s own colon no code',
    [tagCode('NEXT | Dock Films'), codeLabel('NEXT', 'en'), tagCode('Lighthouse TV'), tagCode('24/7: Dock')], ['NEXT', null, null, null]);
  check('a topic made of a code is told from a category\'s id', [topicCode('code:FR'), topicCode('662'), topicCode(null)], ['FR', null, null]);
  const french = mixed.filter((it) => tagCode(it.n) === 'FR');
  check('under a country every row carries its code, so it comes off',
    french.map((it) => nameCleaner(['8K'], french)(it.n)), ['Canal Harbour', 'Canal Harbour 2']);
}

/* ------------------------------------------------- international.js */

check('a channel is one key in every country\'s list',
  ['FI: Stingray Djazz', 'SE: Stingray Djazz HD', '|DK| Stingray Djazz [Multi-Sub]', 'NO: Stingray Djazz (F)'].map(channelKey),
  ['stingray djazz', 'stingray djazz', 'stingray djazz', 'stingray djazz']);
check('the national topics in the providers\' languages',
  ['Kansalliset', 'Nationella', 'Nasjonale', 'Nationale', 'Öffentlich', 'Generalistas', 'Urheilu', 'Musik'].map(isNationalTopic),
  [true, true, true, true, true, true, false, false]);
{
  const countries = ['Finland', 'Sweden', 'Norway', 'Denmark'];
  const cats = [{ id: 'music', name: 'Music' }];
  for (const c of countries) cats.push({ id: `${c}-nat`, name: `${c} - National` }, { id: `${c}-music`, name: `${c} - Music` });
  cats.push({ id: 'uk', name: 'United Kingdom' }, { id: 'uk-news', name: 'United Kingdom - News' });
  const items = [];
  const add = (id, n, cat) => items.push({ k: 0, id, n, cats: [cat] });
  countries.forEach((c, i) => add(`djazz${i}`, `${c.slice(0, 2).toUpperCase()}: Stingray Djazz`, `${c}-music`));
  countries.forEach((c, i) => add(`tv5${i}`, `${c.slice(0, 2).toUpperCase()}: TV5`, i ? `${c}-music` : `${c}-nat`));
  countries.slice(0, 3).forEach((c, i) => add(`local${i}`, `${c.slice(0, 2).toUpperCase()}: Nordic Jazz`, `${c}-music`));
  countries.forEach((c, i) => add(`event${i}`, `[Disney${i}] (31/10) 18:45 Chelsea vs. Benfica`, `${c}-music`));
  add('music', 'Stingray Djazz', 'music');
  add('itv', 'UK: ITV', 'uk');
  countries.slice(1).forEach((c, i) => add(`itv${i}`, `${c.slice(0, 2).toUpperCase()}: ITV HD`, `${c}-music`));
  add('ukjazz', 'UK: Stingray Djazz', 'uk-news');
  const found = internationalChannels(items, buildGroups(cats));
  check('a channel in four countries\' lists is international, in each of them',
    ['djazz0', 'djazz1', 'djazz2', 'djazz3', 'ukjazz'].every((id) => found.has(id)), true);
  check('three countries are not enough', found.has('local0'), false);
  check('a national topic keeps a name that collides with foreign ones', [found.has('tv50'), found.has('tv51')], [false, true]);
  check('a country\'s topic-less category is its own channels', [found.has('itv'), found.has('itv0')], [false, true]);
  check('a dated event is the country\'s own broadcast', found.has('event0'), false);
  check('outside a country\'s list nothing is thinned', found.has('music'), false);
}
{
  // Where the groups are codes, the country's own topic carries its name.
  const codes = ['FI', 'SE', 'NO', 'DK'];
  const names = { FI: 'FINLAND', SE: 'SWEDEN', NO: 'NORWAY', DK: 'DENMARK' };
  const cats = codes.flatMap((c) => [{ id: `${c}-own`, name: `${c}| ${names[c]} HD` }, { id: `${c}-music`, name: `${c}| MUSIC` }]);
  const items = codes.map((c, i) => ({ k: 0, id: `tv5${i}`, n: `${c}: TV5`, cats: [i ? `${c}-music` : `${c}-own`] }));
  const found = internationalChannels(items, buildGroups(cats));
  check('a topic named after the group\'s own country is its national one', [found.has('tv50'), found.has('tv51')], [false, true]);
}

/* ------------------------------ xtream.js: catch-up across a DST change */

// Helsinki leaves summer time at 04:00 local on 2026-10-25 (01:00 UTC). An
// offset measured after the change (+2 h) once moved every programme from
// before it an hour early in the timeshift path.
{
  const cfg = { scheme: 'http', host: 'tv.example', port: '8080', username: 'u', password: 'p' };
  const before = Date.UTC(2026, 9, 24, 18, 0);      // 21:00 summer time
  const after = Date.UTC(2026, 9, 26, 18, 0);       // 20:00 winter time
  const winter = 2 * 3600e3;
  check('a programme before the change gets the summer offset from the zone',
    serverStamp(before, 'Europe/Helsinki', winter), '2026-10-24:21-00');
  check('a programme after the change gets the winter offset',
    serverStamp(after, 'Europe/Helsinki', winter), '2026-10-26:20-00');
  check('the hour that repeats reads the same on the wall clock both times, as the server\'s does',
    [Date.UTC(2026, 9, 25, 0, 30), Date.UTC(2026, 9, 25, 1, 30)].map((ms) => serverStamp(ms, 'Europe/Helsinki')),
    ['2026-10-25:03-30', '2026-10-25:03-30']);
  check('midnight is 00, not 24', serverStamp(Date.UTC(2026, 9, 25, 22, 0), 'Europe/Helsinki'), '2026-10-26:00-00');
  check('without a zone the measured offset stands',
    serverStamp(before, null, winter), '2026-10-24:20-00');
  check('a zone the browser does not know falls back to the measured offset',
    serverStamp(before, 'Mars/Olympus_Mons', winter), '2026-10-24:20-00');
  check('with neither, there is no answer', serverStamp(before, 'Mars/Olympus_Mons', null), null);
  check('the catch-up address keeps its form, with the zone',
    timeshiftUrl(cfg, 42, before, 59.6, winter, 'Europe/Helsinki'),
    'http://tv.example:8080/timeshift/u/p/60/2026-10-24:21-00/42.ts');
  check('and without it, as before',
    timeshiftUrl(cfg, 42, before, 60, winter),
    'http://tv.example:8080/timeshift/u/p/60/2026-10-24:20-00/42.ts');
}

/* --------------------------------- xtream.js, external.js: direct_source */

check('an http(s) direct_source is taken',
  ['https://cdn.example/a.m3u8', ' http://cdn.example/b.ts '].map(directSource),
  ['https://cdn.example/a.m3u8', 'http://cdn.example/b.ts']);
check('anything else is dropped: other schemes, line breaks, spaces, junk',
  ['javascript:alert(1)', 'file:///etc/passwd', 'http://a.example/x\r\n#EXTVLCOPT:foo', 'http://a b', '', '[]', null, 5].map(directSource),
  [null, null, null, null, null, null, null, null]);
check('a cached item with a bad direct_source plays from the server\'s own address',
  streamUrl({ host: 'tv.example', username: 'u', password: 'p' }, { k: 1, id: '7', ext: 'mkv', direct: 'http://x\n#EXTINF' }),
  'http://tv.example/movie/u/p/7.mkv');
check('a line break in the address adds no line to the playlist',
  playlist({ url: 'http://a.example/x.ts\r\n#EXTVLCOPT:evil' }, 'Name\nTwo').split('\n'),
  ['#EXTM3U', '#EXTINF:-1,Name Two', 'http://a.example/x.ts#EXTVLCOPT:evil', '']);

// On Android the stream goes to VLC as an intent: link. The title's ';'
// and '#' would end the extra or the intent if they were left as they are.
check('an episode goes to VLC with its title and position',
  vlcIntent({ url: 'http://tv.example:8080/series/u/p/42.mkv', startAt: 61.7 }, 'A; B #1'),
  'intent://tv.example:8080/series/u/p/42.mkv#Intent;scheme=http;type=video/*;package=org.videolan.vlc;S.title=A%3B%20B%20%231;l.position=61000;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dorg.videolan.vlc;end');
check('a live channel over HTTPS keeps its query and starts at the edge',
  vlcIntent({ url: 'https://tv.example/play?token=a&id=7', startAt: 0 }, 'News'),
  'intent://tv.example/play?token=a&id=7#Intent;scheme=https;type=video/*;package=org.videolan.vlc;S.title=News;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dorg.videolan.vlc;end');

/* ---------------------------------------------- api.js: EPG text decoding */

check('a base64 title is decoded as UTF-8', decodeField(Buffer.from('Uutiset – Äänestys').toString('base64')), 'Uutiset – Äänestys');
check('a plain title that happens to be valid base64 stays as it came', ['News', 'Golf'].map(decodeField), ['News', 'Golf']);
check('a title that is no base64 at all stays too', decodeField('Ylen uutiset'), 'Ylen uutiset');

/* ------------------------------------------ api.js: what a status means */

{
  const realFetch = globalThis.fetch;
  const api = new XtreamApi({ host: 'tv.example', username: 'u', password: 'p' });
  const kindOf = async (status) => {
    globalThis.fetch = async () => new Response('{}', { status });
    try { await api.call(''); return 'ok'; } catch (err) { return err instanceof ApiError ? `${err.kind}:${err.message}` : String(err); }
  };
  const results = [];
  for (const status of [401, 512, 403, 500]) results.push(await kindOf(status));
  globalThis.fetch = realFetch;
  check('401 and 512 are the credentials; 403 is a refusal of access, not of the password',
    results.map((r) => r.split(':')[0]), ['auth', 'auth', 'http', 'http']);
  check('and 403 says so in its own words', results[2].slice(5), t('api.denied'));
  // A category without a name was called "Nimetön" in every language.
  globalThis.fetch = async () => new Response(JSON.stringify([{ category_id: 7, category_name: '' }]));
  try { check('a category without a name is named in the interface language', (await api.categories('live'))[0].name, 'Unnamed category'); }
  finally { globalThis.fetch = realFetch; }
  // A heading row among the channels was a channel that played nothing.
  globalThis.fetch = async () => new Response(JSON.stringify([
    { stream_id: 1, name: '##### SPORT #####' }, { stream_id: 2, name: 'UK: Harbour Sport 1' }, { stream_id: 3, name: '## NEWS ##' },
  ]));
  try { check('a heading row is not a channel in an Xtream list either', (await api.streams('live', null)).map((c) => c.n), ['UK: Harbour Sport 1']); }
  finally { globalThis.fetch = realFetch; }

  // The zone is trusted only when it agrees with the server's own clock.
  const zoneOf = async (timezone, timeNow) => {
    globalThis.fetch = async () => new Response(JSON.stringify({
      user_info: { auth: 1 },
      server_info: { timezone, timestamp_now: String(Date.UTC(2026, 9, 31, 10, 0) / 1000), time_now: timeNow },
    }));
    try { return (await api.account()).serverZone; } finally { globalThis.fetch = realFetch; }
  };
  check('a zone that agrees with time_now is kept; one that does not, or is unknown, is not',
    [await zoneOf('Europe/Helsinki', '2026-10-31 12:00:00'), await zoneOf('Europe/Ljubljana', '2026-10-31 12:00:00'),
      await zoneOf('Mars/Olympus_Mons', '2026-10-31 12:00:00'), await zoneOf(undefined, '2026-10-31 12:00:00')],
    ['Europe/Helsinki', null, null, null]);
}

/* ------------------------------------------ epggrid.js: reminder timer */

{
  const now = Date.UTC(2026, 9, 31, 12, 0);
  check('a reminder due soon waits until then', reminderDelay(now + 60000, now), 60000);
  check('one already due fires at once', reminderDelay(now - 5000, now), 0);
  check('one weeks ahead waits a day and is measured again, within a timer\'s limit',
    reminderDelay(now + 40 * 24 * 3600e3, now), 24 * 3600e3);
}

/* ------------------------------- the catalogue kept fresh, and bounded */

// Refresh used to leave the categories and groups opened earlier in the
// session as they were first fetched: the visible list stayed old after
// "Lists refreshed". Without IndexedDB here the cache reads miss, so every
// read goes to the fake server.
await quietly(async () => {
  let served = 0;
  const api = {
    categories: async () => [{ id: '1', name: 'Finland' }],
    streams: async (type, cat) => { served++; return [{ id: String(served), k: 0, n: `Channel ${served}`, cats: [cat || '1'] }]; },
  };
  const lib = new Library(api, 'acc');
  await lib.loadCategories();
  const before = (await lib.categoryItems('live', '1')).map((it) => it.n);
  const again = (await lib.categoryItems('live', '1')).map((it) => it.n);
  check('a category opened twice is fetched once', [before, again], [['Channel 1'], ['Channel 1']]);
  await lib.groupItems('live', 'Finland');
  lib.details.set('series:v2:7', { episodes: [] });
  lib.details.set('vod:v3:8', { durationSec: 60 });
  await lib.refresh();
  const after = (await lib.categoryItems('live', '1')).map((it) => it.n);
  check('Refresh fetches a category opened earlier again', after, ['Channel 3']);
  check('Refresh forgets the series\' episodes and keeps the films\' details',
    [lib.details.has('series:v2:7'), lib.details.has('vod:v3:8')], [false, true]);
  const now = Date.now();
  check('lists just fetched are not stale', lib.isStale(now), false);
  check('categories older than a day are', lib.isStale(now + 25 * 3600e3), true);
  lib.categoriesAt = now;
  check('a category list older than six hours is', lib.isStale(now + 7 * 3600e3), true);
  lib.listsAt = null;
  check('nothing opened, nothing stale but the categories', lib.isStale(now + 7 * 3600e3), false);
  lib.setFull('live', [{ id: '1', k: 0, n: 'One', cats: ['1'] }], now - 7 * 3600e3);
  check('a whole list older than six hours is stale', lib.isStale(now), true);
});

check('each cached row has its time: categories, lists, episodes, details, file headers',
  ['acc|cats:live', 'acc|full:movie', 'acc|series:v2:1', 'acc|vod:v3:1', 'probe:h:movie:1.mkv', 'other']
    .map((key) => probeCacheTtl(key) ?? cacheTtl(key)),
  [24 * 3600e3, 6 * 3600e3, 24 * 3600e3, 90 * 24 * 3600e3, 90 * 24 * 3600e3, null]);

{
  // A search of all channels used to keep every whole table it read.
  const epg = new Epg(null, () => {});
  for (let i = 0; i < 250; i++) epg.remember(String(i), { listings: [], at: 0, mode: 'full' });
  epg.remember('x', { listings: [], at: 0, mode: 'short' });
  epg.remember('10', { listings: [], at: 0, mode: 'full' });
  const full = [...epg.cache.values()].filter((e) => e.mode === 'full').length;
  check('the programme cache keeps 200 whole tables, the newest, and the short lists',
    [full, epg.fullTables, epg.cache.has('0'), epg.cache.has('49'), epg.cache.has('50'), epg.cache.has('10'), epg.cache.has('x')],
    [200, 200, false, false, false, true, true]);
  epg.clear();
  check('clearing the cache clears the count', epg.fullTables, 0);
}

{
  const order = (a, b) => a.k - b.k;
  const merged = mergeSorted([{ k: 1, s: 'a' }, { k: 3, s: 'a' }], [{ k: 0, s: 'b' }, { k: 3, s: 'b' }, { k: 4, s: 'b' }], order);
  check('results found later merge into place, earlier ones first among equals',
    merged.map((r) => `${r.k}${r.s}`), ['0b', '1a', '3a', '3b', '4b']);
  check('nothing new leaves the list as it was', mergeSorted([{ k: 1 }], [], order).length, 1);
  check('a channel listed twice is searched once, one without programme data not at all',
    searchableChannels([{ id: 1, epgId: 'a' }, { id: '1', epgId: 'a' }, { id: 2 }]).map((c) => String(c.id)), ['1']);
}

check('the same channels in another order are the same set',
  sameChannels([{ id: 1 }, { id: 2 }], [{ id: '2' }, { id: '1' }]), true);
check('one channel more is another set', sameChannels([{ id: 1 }], [{ id: 1 }, { id: 2 }]), false);
check('another channel is another set', sameChannels([{ id: 1 }, { id: 2 }], [{ id: 1 }, { id: 3 }]), false);
check('an empty list is never the same set', sameChannels([], []), false);

check('a series named in the channels\' address is dropped', parseRoute('#/live/Finland?series=12'), { tab: 'live', group: 'Finland' });
check('a favourite category belongs to the favourites alone',
  parseRoute('#/series/Drama?cat=live%3A1&series=5'), { tab: 'series', group: 'Drama', series: '5' });
check('the history may hold a series', parseRoute('#/recent?series=5'), { tab: 'recent', series: '5' });

/* -------------------------------------------- listorder.js: list orders */

{
  check('a list\'s order from the settings, its default for anything else',
    [listOrder({}, 'live'), listOrder({ channelSort: 'za' }, 'live'), listOrder({ favoritesSort: 'added' }, 'fav'), listOrder({ favoritesSort: 'num' }, 'fav'),
      listOrder({}, 'movie'), listOrder({ seriesSort: 'rating' }, 'series'), listOrder({}, 'recent'), listOrder({ historySort: 'za' }, 'recent')],
    ['az', 'za', 'added', 'az', 'az', 'rating', 'watched', 'za']);
  check('the guide opens at the widest zoom that leaves the hour before now a third of its width, and never wider than the usual one',
    [hourZoom(390), hourZoom(656), hourZoom(900), hourZoom(2400), hourZoom(200)], [0, 1, 2, 2, 0]);
  check('a pinch steps the guide\'s zoom once the fingers are a third further apart or a quarter closer, and not for a hand that trembles',
    [pinchStep(1.1), pinchStep(0.9), pinchStep(1.33), pinchStep(2), pinchStep(0.75), pinchStep(0.4)], [0, 0, 1, 1, -1, -1]);
  check('every list keeps its order in a setting of its own',
    Object.keys(LIST_ORDERS).every((list) => ORDER_SETTINGS[list] && LIST_ORDERS[list].length > 1), true);
  const films = [{ id: 'a', n: 'Alpha', added: 3 }, { id: 'b', n: 'Beta', added: 0 }, { id: 'c', n: 'Gamma', added: 9 }, { id: 'd', n: 'Delta', added: 5 }];
  const facts = { a: { year: 2020, rating: 8 }, b: { year: 1999, rating: 6 }, c: { year: 2024, rating: 0 }, d: { year: 0, rating: 9 } };
  const order = (o) => orderTitles(films, o, (item) => facts[item.id]).map((f) => f.id);
  check('films by name stay as they came', order('az'), ['a', 'b', 'c', 'd']);
  check('Z–A mirrors them', order('za'), ['d', 'c', 'b', 'a']);
  check('the newest year first, an unknown year last', order('newest'), ['c', 'a', 'b', 'd']);
  check('the oldest year first, an unknown year still last', order('oldest'), ['b', 'a', 'c', 'd']);
  check('the best rated first, unrated last', order('rating'), ['d', 'a', 'b', 'c']);
  check('the latest the provider added first, an unknown date last', order('added'), ['c', 'd', 'a', 'b']);
  check('ordering does not change the catalogue', films.map((f) => f.id), ['a', 'b', 'c', 'd']);
}

/* --------------------------------- listnavigation.js: keys on a tile strip */

{
  // Two rows of three tiles, 100 wide and 50 high, and a fourth row's one.
  const box = (col, row) => ({ left: col * 110, right: col * 110 + 100, top: row * 60, bottom: row * 60 + 50 });
  const grid = [box(0, 0), box(1, 0), box(2, 0), box(0, 1), box(1, 1), box(2, 1), box(1, 2)];
  check('left and right step a tile in the page\'s order, and stop at the ends',
    [neighbourTile(grid, 1, 'ArrowRight'), neighbourTile(grid, 2, 'ArrowRight'), neighbourTile(grid, 0, 'ArrowLeft'), neighbourTile(grid, 6, 'ArrowRight')], [2, 3, -1, -1]);
  check('down and up go to the nearest tile of the next row',
    [neighbourTile(grid, 1, 'ArrowDown'), neighbourTile(grid, 4, 'ArrowUp'), neighbourTile(grid, 3, 'ArrowDown'), neighbourTile(grid, 5, 'ArrowDown')], [4, 1, 6, 6]);
  check('no row that way is no tile', [neighbourTile(grid, 0, 'ArrowUp'), neighbourTile(grid, 6, 'ArrowDown')], [-1, -1]);
  check('Home and End go to the ends', [neighbourTile(grid, 4, 'Home'), neighbourTile(grid, 0, 'End')], [0, 6]);
  check('a carousel of one row has no row below', neighbourTile([box(0, 0), box(1, 0)], 0, 'ArrowDown'), -1);
  // The remote control's arrows, between boxes anywhere on the page.
  check('an arrow goes to the nearest box that way', [towards(grid[4], grid, [1, 0]), towards(grid[4], grid, [-1, 0]), towards(grid[4], grid, [0, -1]), towards(grid[4], grid, [0, 1])], [5, 3, 1, 6]);
  check('a held arrow moves a film in longer and longer steps', [0, 999, 1000, 2499, 2500, 4999, 5000, 60000].map(scrubStep), [10, 10, 30, 30, 60, 60, 180, 180]);
  check('a box in line beats a nearer one off to the side', towards(box(0, 0), [box(1, 1), box(3, 0)], [1, 0]), 1);
  check('a tall box beside this one is not above it', towards(box(1, 2), [{ left: 0, right: 100, top: 0, bottom: 400 }, box(1, 0)], [0, -1]), 1);
  check('with none in line the arrow still finds the one off to the side', towards(box(0, 0), [box(1, 1)], [1, 0]), 0);
  // Measured on a television: the topics' rows overlap by under two pixels.
  check('a row brushing this one from above is not in line with it', towards({ left: 367, right: 430, top: 232.3, bottom: 272.3 }, [{ left: 237, right: 362, top: 194, bottom: 234 }, { left: 237, right: 329, top: 232.3, bottom: 272.3 }], [-1, 0]), 1);
  check('nothing that way is no box', [towards(grid[0], grid, [-1, 0]), towards(grid[6], grid, [0, 1])], [-1, -1]);
  check('a wide box under a narrow one is reached from it, and the box it holds too', towards(box(1, 0), [{ left: 0, right: 320, top: 60, bottom: 400 }], [0, 1]), 0);
  check('other keys lead nowhere', neighbourTile(grid, 0, 'Enter'), -1);
}

/* ------------------------------------------------------- js/mp4file.js */

{
  // The demo film, as the mock serves it: H.264 and AAC, the index first.
  const file = new Uint8Array(readFileSync(new URL('./mock/media/movie.mp4', import.meta.url)));
  let at = 0;
  let moov = null;
  while (at < file.length) {
    const h = boxHeader(file, at);
    if (h.type === 'moov') { moov = file.subarray(at, at + h.size); break; }
    at += h.size;
  }
  const movie = parseMoov(moov);
  const video = movie.tracks.find((tr) => tr.kind === 'video');
  const audio = movie.tracks.find((tr) => tr.kind === 'audio');
  check('mp4: the film is two minutes long', Math.round(movie.duration), 120);
  check('mp4: the video track is H.264 with its profile and level', /^avc1\.[0-9a-f]{6}$/.test(video.codec), true);
  check('mp4: the audio track is AAC-LC', audio.codec, 'mp4a.40.2');
  check('mp4: the sample entry is the file\'s own', String.fromCharCode(...video.entry.subarray(4, 8)), 'avc1');
  check('mp4: the first video sample is a keyframe', video.sync ? video.sync[0] : 1, 1);
  check('mp4: the samples lie in the media, in order',
    [video, audio].every((tr) => tr.offset[0] > at && tr.offset.every((o, i) => !i || o > tr.offset[i - 1])), true);
  check('mp4: the samples reach the end of the file and no further',
    Math.max(...[video, audio].map((tr) => tr.offset[tr.count - 1] + tr.size[tr.count - 1])) <= file.length, true);
  check('mp4: the edit list puts the first picture at nought',
    Math.abs((video.dts[0] + video.cts[0] - video.shift) / video.timescale) < 0.05, true);
  check('mp4: the samples\' decode times add up to the track\'s length',
    Math.round((video.dts[video.count - 1] + video.duration[video.count - 1]) / video.timescale), 120);
  const large = new Uint8Array(16);
  new DataView(large.buffer).setUint32(0, 1);
  large.set([0x6d, 0x64, 0x61, 0x74], 4);
  new DataView(large.buffer).setUint32(8, 1);
  new DataView(large.buffer).setUint32(12, 16);
  // A damaged index claiming more samples than its box holds is refused
  // before anything is allocated for it.
  const damaged = moov.slice();
  const stszAt = (() => { for (let i = 0; i < damaged.length - 4; i++) if (String.fromCharCode(...damaged.subarray(i, i + 4)) === 'stsz') return i - 4; return -1; })();
  new DataView(damaged.buffer).setUint32(stszAt + 12 + 4, 0xfffffff0);
  let refused = null;
  try { parseMoov(damaged); } catch (err) { refused = err.message; }
  check('mp4: a sample count larger than its table is refused', refused, 'the MP4 index is damaged (stsz)');
  check('mp4: a 64-bit box size is read whole', boxHeader(large, 0), { type: 'mdat', size: 4294967312, header: 16 });
}

{
  // What WebKit's WebCodecs AAC encoder reports as its decoder configuration
  // on iOS 26.5, read in the app: a whole ES_Descriptor, lengths in four
  // bytes each, with the AudioSpecificConfig (11 90) inside it. Written
  // into an esds as it came, MediaSource refused the first segment.
  const hex = (text) => Uint8Array.from(text.trim().split(/\s+/).map((b) => parseInt(b, 16)));
  const webkit = hex(`03 80 80 80 22 00 00 00 04 80 80 80 14 40 14 00 18 00 00 02 ee 00 00 02 ee 00
    05 80 80 80 02 11 90 06 80 80 80 01 02`);
  check('aac: the measured description is 39 bytes', webkit.length, 39);
  check('aac: an ES_Descriptor is unwrapped to its AudioSpecificConfig', [...audioSpecificConfig(webkit)], [0x11, 0x90]);
  check('aac: one-byte lengths and the optional fields are read too',
    [...audioSpecificConfig(hex('03 23 00 01 e0 00 02 02 61 62 00 03 04 11 40 15 00 00 00 00 00 00 00 00 00 00 00 05 02 12 10 06 01 02'))], [0x12, 0x10]);
  check('aac: a bare AudioSpecificConfig passes through', [...audioSpecificConfig(hex('11 90'))], [0x11, 0x90]);
  check('aac: five bytes of one (HE-AAC) too', [...audioSpecificConfig(hex('2b 11 88 00 06'))], [0x2b, 0x11, 0x88, 0x00, 0x06]);
  check('aac: what begins as a descriptor and is none is left alone', [...audioSpecificConfig(hex('03 02 00 00'))], [0x03, 0x02, 0x00, 0x00]);
}


/* ------------------------------------------------------- M3U playlists */

// Imported here rather than at the top: they reach config.js, which must
// find the faked extension API above when it is first imported.
const { buildCatalogue } = await import('../js/m3usource.js');
{
  // Films from an address of their own, as JSON (js/filmlist.js).
  const { filmsFromJson } = await import('../js/filmlist.js');
  const film = (more) => ({ id: 1, name: 'Paper Moons', url: 'http://p.example/v/1.mkv', ...more });
  const read = (data) => filmsFromJson(data, 'http://p.example/films.json', 'Other');
  const full = read([film({ o_name: 'Paperikuut', description: 'A plot.', cover: 'http://p.example/1.jpg', year: 2019, country: 'Finland,Sweden', director: 'A B', actors: 'C D, E F', genres: [{ id: 3, title: 'Drama' }, { id: 4, title: 'Family' }] })]);
  const { id, cats, ...item } = full.items[0];
  check('film list: a film as the lists have it', item, { k: 1, n: 'Paper Moons', logo: 'http://p.example/1.jpg', ext: 'mkv', durationSec: 0, year: 2019, genre: 'Drama, Family', rating: 0, ratingScale: 10, direct: 'http://p.example/v/1.mkv', num: 0 });
  check('film list: its genres are its categories', [full.categories.map((c) => c.name), cats], [['Drama', 'Family'], full.categories.map((c) => c.id)]);
  check('film list: what its own page shows is apart', full.about[id], { plot: 'A plot.', cast: 'C D, E F', director: 'A B', genre: 'Drama, Family', country: 'Finland, Sweden', originalTitle: 'Paperikuut' });
  const bare = read({ status: 'ok', genres: [{ id: 1, title: 'Drama' }], movies: [{ title: 'Static', url: '/v/2' }] });
  check('film list: a name and an address are enough, one step down', [bare.items[0].n, bare.items[0].direct, bare.categories[0].name], ['Static', 'http://p.example/v/2', 'Other']);
  check('film list: a film with no address, or one no player opens, is left out', read([film({}), film({ url: '' }), film({ url: 'javascript:alert(1)' }), null, 'x']).items.length, 1);
  check('film list: the id stays when the address changes', read([film({ url: 'http://p.example/v/1.mkv?token=2' })]).items[0].id, id);
  check('film list: one id twice makes two films', new Set(read([film({}), film({ name: 'Static' })]).items.map((i) => i.id)).size, 2);
  check('film list: an error, an empty list and no JSON are no films', [{ error: 'Invalid login params' }, [], null, 'x', 5].map(read), [null, null, null, null, null]);
}
{
  // What a stream must be asked with, in every way playlists say it.
  const one = (lines, address = 'http://p.example/a.m3u8') => parseM3u(`#EXTM3U\n${lines}\n${address}\n#EXTINF:-1,Next\nhttp://p.example/b.ts\n`).entries;
  const X = '#EXTINF:-1,One';
  const both = { userAgent: 'Box/1 (x)', referrer: 'http://r.example/?a=1&b=2' };
  const ways = {
    'after the address, encoded': one(X, 'http://p.example/a.m3u8|User-Agent=Box%2F1%20(x)&Referer=http%3A%2F%2Fr.example%2F%3Fa%3D1%26b%3D2'),
    '#EXTVLCOPT': one(`${X}\n#EXTVLCOPT:http-user-agent=Box/1 (x)\n#EXTVLCOPT:http-referrer=http://r.example/?a=1&b=2`),
    '#KODIPROP before the row': one(`#KODIPROP:inputstream.adaptive.stream_headers=User-Agent=Box%2F1%20(x)&Referer=http%3A%2F%2Fr.example%2F%3Fa%3D1%26b%3D2\n${X}`),
    '#EXTHTTP': one(`${X}\n#EXTHTTP:{"User-Agent":"Box/1 (x)","referer":"http://r.example/?a=1&b=2"}`),
    attributes: one('#EXTINF:-1 user-agent="Box/1 (x)" http-referrer="http://r.example/?a=1&b=2",One'),
  };
  for (const [way, rows] of Object.entries(ways)) check(`m3u: the stream's headers: ${way}`, [rows[0].headers, rows[0].url, rows[1].headers ?? null], [both, 'http://p.example/a.m3u8', null]);
  check('m3u: a header with a line break is none', one(X, 'http://p.example/a.m3u8|User-Agent=a%0d%0aCookie:x')[0].headers ?? null, null);
  check('m3u: a bar of the address’s own stays', one(X, 'http://p.example/a|b.m3u8')[0].url, 'http://p.example/a|b.m3u8');
  const kind = (lines, address = 'http://p.example/play/1') => classify(one(lines, address)[0]);
  check('m3u: a list that says what its rows are', [
    kind('#EXTINF:-1 media="true",One'), kind(`${X}\n#EXT-X-PLAYLIST-TYPE:VOD`), kind('#EXTINF:-1 tvg-type="movies",One'), kind('#EXTINF:-1 tvg-type="tvshows",One'),
    kind('#EXTINF:-1 media="true",One S01 E02'), kind('#EXTINF:-1 tvg-type="live",One', 'http://p.example/a.mp4'), kind(X)],
  ['movie', 'movie', 'movie', 'series', 'series', 'live', 'live']);
  const channel = (attrs, address) => { const { entries: rows, header } = parseM3u(`#EXTM3U\n#EXTINF:-1 ${attrs},One\n${address || 'http://p.example/a.m3u8'}\n`); return buildCatalogue(rows, header).items.live[0]; };
  const vod = channel('catchup="vod" catchup-days="3" catchup-source="http://p.example/v/{catchup-id}"');
  check('catch-up: vod by the guide’s id, with and without a template', [catchupAddress(vod, 0, 1, 2, 'x$&9'), catchupAddress(vod, 0, 1, 2),
    catchupAddress(channel('catchup="vod" catchup-days="3"'), 0, 1, 2, 'http://p.example/9.mp4')], ['http://p.example/v/x$&9', null, 'http://p.example/9.mp4']);
  check('catch-up: the days alone mean shift; a way with no address is no archive',
    ['timeshift="3"', 'tvg-rec="3"', 'catchup="xc" catchup-days="3"', 'catchup="odd" catchup-days="3"'].map((a) => { const c = channel(a); return [c.archive, c.cu?.mode ?? null]; }), [[3, 'shift'], [3, 'shift'], [0, null], [0, null]]);
  check('guide: a programme’s catchup-id', parseXmltv('<tv><programme start="20260101000000 +0000" stop="20260101010000 +0000" channel="a" catchup-id="77"><title>T</title></programme></tv>').programmes.get('a')[0].catchupId, '77');
}
{
  const { entries } = parseM3u('#EXTM3U\n#EXTINF:-1 group-title="Drama",Static\nhttp://p.example/play/77\n');
  check('a films list’s row is a film whatever its address', [buildCatalogue(entries).items.movie.length, buildCatalogue(entries, {}, 'Other', 'movie').items.movie.length], [0, 1]);
}
const { accountKey, accountLabel, isConfigured } = await import('../js/config.js');
{
  const { headersFor, userAgentFits } = await import('../js/streamheaders.js');
  const own = { headers: { referer: 'http://a.example/', userAgent: 'List/1' } };
  check('user agent: a stream without headers takes the account\'s', headersFor({}, { userAgent: 'Mine/1' })?.userAgent, 'Mine/1');
  check('user agent: the playlist\'s own wins', headersFor(own, { userAgent: 'Mine/1' })?.userAgent, 'List/1');
  check('user agent: a stream\'s Referer stays beside the account\'s', headersFor({ headers: { referer: 'http://a.example/' } }, { userAgent: 'Mine/1' }), { userAgent: 'Mine/1', referer: 'http://a.example/' });
  check('user agent: none, and the stream has none', headersFor({}, { userAgent: '' }) ?? null, null);
  check('user agent: a portal has its own', headersFor({}, { type: 'stalker', userAgent: 'Mine/1' }) ?? null, null);
  check('user agent: what a header can carry', ['Box/2.0 (Demo; x)', 'Bäx', 'a\nb'].map(userAgentFits), [true, false, false]);
}
const { outgoingAccounts, incomingAccounts, joinRecents, joinResume, joinFavorites, strippedItems, keepAddresses, syncName } = await import('../js/sync.js');

{
  // The second picture needs a connection of its own to the same
  // channels: this account's second one, or that of another account of
  // the same server. Another provider's account gives none: its channels
  // are others, and two real lists had no name in common to find them by.
  const { secondAccounts } = await import('../js/config.js');
  const here = { type: 'xtream', scheme: 'http', host: 'a.example', port: '80', username: 'ann', password: 'x', id: '1' };
  const sameUnderAnotherName = { ...here, port: '', name: 'Again', id: '2' };
  const other = { ...here, host: 'b.example', id: '3' };
  const unfinished = { type: 'xtream', host: 'c.example', id: '4' };
  const twin = { ...here, username: 'bob', id: '5' };
  const playlist = { type: 'm3u', url: 'http://a.example/get.php?username=bob&password=x', id: '6' };
  const all = [here, sameUnderAnotherName, other, unfinished, twin, playlist];
  const ids = (list) => list.map((c) => c.id);
  check('secondAccounts: one connection and one account leave no second picture', ids(secondAccounts(here, 1, [here])), []);
  check('secondAccounts: two connections give this account', ids(secondAccounts(here, 2, [here])), ['1']);
  check('secondAccounts: another provider\'s account gives none', ids(secondAccounts(here, 1, [here, other, playlist])), []);
  check('secondAccounts: another user of the same server gives one; the same account twice, an unfinished one and another provider\'s do not', ids(secondAccounts(here, 1, all)), ['5']);
  check('secondAccounts: a playlist that names no limit is taken to allow one', ids(secondAccounts(playlist, null, all)), []);
  check('secondAccounts: this account first, then the others', ids(secondAccounts(here, 3, all)), ['1', '5']);
  const { sameServer } = await import('../js/config.js');
  check('sameServer: another user of the same Xtream server, not another host or a playlist', [
    sameServer(here, { ...here, username: 'bob' }), sameServer(here, { ...here, username: 'bob', port: '' }),
    sameServer(here, other), sameServer({ type: 'm3u', url: 'http://a.example/x.m3u' }, { type: 'm3u', url: 'http://a.example/x.m3u' }),
  ], [true, true, false, false]);
}

{
  // The forms providers and players write, each of them once.
  const text = '﻿#EXTM3U url-tvg="http://g.example/a.xml.gz, http://g.example/b.xml" catchup="shift" catchup-days="2"\r\n'
    + '#EXTINF:-1 tvg-ID="yle1.fi" tvg-name="FI: Yle TV1" tvg-logo="http://l.example/yle.png" group-title="Finland, News",FI: Yle TV1, HD\r\n'
    + '#EXTVLCOPT:http-user-agent=Kodi/20\r\n'
    + 'http://s.example/live/u/p/1.m3u8\r\n'
    + '#EXTINF:0 tvg-id=nordic.se group-title=\'Sweden\',Nordic\n'
    + '#EXTGRP:Ignored when group-title is given\n'
    + 'stream/2.ts\n'
    + '#EXTINF:-1,Only a name\n'
    + '#EXTGRP:From EXTGRP\n'
    + 'http://s.example/3\n'
    + 'http://s.example/bare.mp4\n'
    + '#EXTINF:-1,Not an address\n'
    + 'rtmp://s.example/x\n';
  const { header, entries } = parseM3u(text, 'http://p.example/list/get.m3u');
  check('m3u: the guide addresses of the header, all three spellings and commas', header.guides, ['http://g.example/a.xml.gz', 'http://g.example/b.xml']);
  check('m3u: the header\'s catch-up', [header.catchup, header.catchupDays], ['shift', 2]);
  check('m3u: a title with a comma, a group with a comma', [entries[0].name, entries[0].group], ['FI: Yle TV1, HD', 'Finland, News']);
  check('m3u: attribute names in any case', entries[0].attrs['tvg-id'], 'yle1.fi');
  check('m3u: #EXTVLCOPT goes with its entry', entries[0].headers?.userAgent, 'Kodi/20');
  check('m3u: an address no browser plays is counted, and its row left out', [header.skipped, entries.some((e) => e.url.startsWith('rtmp'))], [{ count: 1, kinds: ['RTMP'] }, false]);
  check('m3u: single quotes and bare values; a relative address against the playlist',
    [entries[1].attrs['tvg-id'], entries[1].group, entries[1].url], ['nordic.se', 'Sweden', 'http://p.example/list/stream/2.ts']);
  check('m3u: #EXTGRP when there is no group-title', entries[2].group, 'From EXTGRP');
  check('m3u: an address with no #EXTINF is named after its file', entries[3].name, 'bare.mp4');
  check('m3u: what is not http(s) is left out', entries.length, 4);
  // A provider's page or error where the playlist should be: no entries,
  // so that the viewer is told the address did not return a playlist.
  {
    // A file without line breaks is not held whole while it arrives.
    const { M3uParser } = await import('../js/m3u.js');
    const parser = new M3uParser('http://x.test/a.m3u');
    for (let i = 0; i < 40; i++) parser.push('x'.repeat(4000));
    const held = parser.rest.length;
    parser.push('\n#EXTINF:-1,After\nhttp://x.test/after.ts\n');
    check('m3u: a "line" past 64 kB is dropped and what follows is read', [held < 70000, parser.end().entries.map((e) => e.name)], [true, ['After']]);
  }
  check('m3u: an HTML page is no playlist', parseM3u('<!doctype html>\n<html>\n<head><title>Stalker</title></head>\n<body>Not found</body></html>\n', 'http://x.test/a.m3u').entries, []);
  check('m3u: a JSON error is no playlist', parseM3u('{"user_info":{"auth":0},"message":"Account expired"}', 'http://x.test/get.php?type=m3u').entries, []);
  check('m3u: a line of text is no playlist', parseM3u('Account expired\n', 'http://x.test/a.m3u').entries, []);
  check('m3u: markup is no address even after the header', parseM3u('#EXTM3U\n#EXTINF:-1,A\n<b>gone</b>\nhttp://s.example/1\n', 'http://x.test/a.m3u').entries.map((e) => [e.name, e.url]), [['A', 'http://s.example/1']]);
  check('m3u: a list of bare http addresses with no header still plays', parseM3u('http://s.example/live/1.ts\r\nhttps://s.example/films/Heat.mp4\r\n', 'http://x.test/a.m3u').entries.map((e) => e.url),
    ['http://s.example/live/1.ts', 'https://s.example/films/Heat.mp4']);
  check('m3u: #EXTINF duration and title', parseExtinf('#EXTINF:5400 tvg-name="x",Film'), { duration: 5400, attrs: { 'tvg-name': 'x' }, title: 'Film' });
}
check('m3u: a panel\'s live, movie and series addresses', [
  classify({ url: 'http://p/u/p/123', name: 'SE: SVT 1' }),
  classify({ url: 'http://p/live/u/p/123.m3u8', name: 'x' }),
  classify({ url: 'http://p/movie/u/p/5.mkv', name: 'NC - 10x10.2018' }),
  classify({ url: 'http://p/series/u/p/9.mkv', name: 'Show S01 E02' }),
  classify({ url: 'http://cdn/films/Heat.1995.mp4', name: 'Heat (1995)' }),
  classify({ url: 'http://cdn/tv/show.s02e03.mkv', name: 'Show S02E03' }),
], ['live', 'live', 'movie', 'series', 'movie', 'series']);
check('m3u: the series, season and episode in a name', [
  episodeOf('SE:Trespasses (2025) S01 E01'),
  episodeOf('NO - Amerikanske tilstander (2022) S2022 E01'),
  episodeOf('Show - s02e10 - The Long Night'),
  episodeOf('Show 3x07'),
  episodeOf('Heat (1995)'),
], [
  { series: 'SE:Trespasses (2025)', season: 1, episode: 1, title: '' },
  { series: 'NO - Amerikanske tilstander (2022)', season: 2022, episode: 1, title: '' },
  { series: 'Show', season: 2, episode: 10, title: 'The Long Night' },
  { series: 'Show', season: 3, episode: 7, title: '' },
  null,
]);
check('m3u: a heading row is not a channel', ['===== Sweden ======', '##### SPORTS #####', '-----', 'SE: SVT 1', 'A-Team'].map(isDivider), [true, true, true, false, false]);
check('m3u: two marks at each end head a row when they are # or =, not a dash', ['## Sport ##', '== UK | News ==', '--Title--', '## Sport', 'C# ##'].map(isDivider), [true, true, false, false, false]);
check('m3u: the hash is stable and short', [shortHash('abc'), shortHash('abc') === shortHash('abd')], [shortHash('abc'), false]);
check('m3u: a playlist address is any http(s) address', [playlistAddress(' http://x.example/a.m3u '), playlistAddress('ftp://x'), playlistAddress('nonsense')], ['http://x.example/a.m3u', null, null]);
{
  const start = Date.UTC(2026, 10, 2, 20, 0, 0);
  const stop = start + 3600e3;
  const now = start + 7200e3;
  check('catch-up: a template filled in', fillCatchup('?utc={utc}&lutc={lutc}&d={duration}&m={duration:60}&o={offset}&s=${start}&e=${end}&t={utc:Y-m-d H:M:S}&Y={Y}{m}{d}&b=$(b)yyyyMMddHHmmss', start, stop, now),
    `?utc=${start / 1000}&lutc=${now / 1000}&d=3600&m=60&o=7200&s=${start / 1000}&e=${stop / 1000}&t=2026-11-02 20:00:00&Y=20261102&b=20261102200000`);
  const ch = (mode, direct, source = '') => ({ direct, cu: { mode, source } });
  check('catch-up: the modes', [
    catchupAddress(ch('shift', 'http://s/live/1.m3u8?tok=1'), start, stop, now),
    catchupAddress(ch('append', 'http://s/live/1.m3u8', '?start={utc}&end={utcend}'), start, stop, now),
    catchupAddress(ch('default', 'http://s/live/1.m3u8', 'http://a/archive/1/{utc}-{duration}.m3u8'), start, stop, now),
    catchupAddress(ch('flussonic', 'http://f/ch1/index.m3u8?token=x'), start, stop, now),
    catchupAddress(ch('flussonic', 'http://f/ch1/mpegts?token=x'), start, stop, now),
    catchupAddress(ch('xc', 'http://x:8080/u/p/77'), start, stop, now),
    catchupAddress(ch('xc', 'http://x:8080/live/u/p/77.m3u8'), start, stop, now),
    catchupAddress(ch('', 'http://s/1'), start, stop, now),
  ], [
    `http://s/live/1.m3u8?tok=1&utc=${start / 1000}&lutc=${now / 1000}`,
    `http://s/live/1.m3u8?start=${start / 1000}&end=${stop / 1000}`,
    `http://a/archive/1/${start / 1000}-3600.m3u8`,
    `http://f/ch1/index-${start / 1000}-3600.m3u8?token=x`,
    `http://f/ch1/timeshift_abs-${start / 1000}.ts?token=x`,
    'http://x:8080/timeshift/u/p/60/2026-11-02:20-00/77.ts',
    'http://x:8080/timeshift/u/p/60/2026-11-02:20-00/77.ts',
    null,
  ]);
}
{
  const entries = parseM3u('#EXTM3U\n'
    + '#EXTINF:-1,===== Finland =====\nhttp://p/u/p/1\n'
    + '#EXTINF:-1 tvg-id="yle1.fi" group-title="Finland - News" catchup="xc" catchup-days="3",Yle TV1\nhttp://p/u/p/2\n'
    + '#EXTINF:-1 group-title="Finland - News",Yle TV1\nhttp://p/u/p/3\n'
    + '#EXTINF:-1 tvg-logo="http://i/f.jpg" group-title="Movies: Finland",Heat (1995)\nhttp://p/movie/u/p/4.mkv\n'
    + '#EXTINF:-1 group-title="Series: Nordic",Fjord S01 E02\nhttp://p/series/u/p/6.mkv\n'
    + '#EXTINF:-1 tvg-logo="http://i/s.jpg" group-title="Series: Nordic",Fjord S01 E01\nhttp://p/series/u/p/5.mkv\n'
    + '#EXTINF:-1,No group\nhttp://p/u/p/7\n').entries;
  const c = buildCatalogue(entries, {}, 'Other');
  check('catalogue: the heading row is left out, the rest by type', [c.items.live.length, c.items.movie.length, c.items.series.length], [3, 1, 1]);
  check('catalogue: categories from group-title, and one for none', c.categories.live.map((x) => x.name), ['Finland - News', 'Other']);
  check('catalogue: two channels of one name get ids of their own', new Set(c.items.live.map((x) => x.id)).size, 3);
  check('catalogue: a channel\'s guide id, address and archive', [c.items.live[0].epgId, c.items.live[0].direct, c.items.live[0].archive, c.items.live[0].cu], ['yle1.fi', 'http://p/u/p/2', 3, { mode: 'xc', source: '' }]);
  check('catalogue: a film', [c.items.movie[0].n, c.items.movie[0].ext, c.items.movie[0].year, c.items.movie[0].logo], ['Heat (1995)', 'mkv', 1995, 'http://i/f.jpg']);
  const series = c.items.series[0];
  const eps = c.episodes.get(series.id);
  check('catalogue: a series of its episodes, in order, its cover the first there is', [series.n, eps.map((e) => `${e.season}x${e.episode}`), series.logo], ['Fjord', ['1x1', '1x2'], 'http://i/s.jpg']);
  // An Xtream panel's plain list (type=m3u): no group-title, a heading row
  // before each category. The headings are the groups, and the ids are
  // those the same list had before, so that favourites stay.
  const plain = parseM3u('#EXTM3U\n#EXTINF:-1,===== Sweden ======\nhttp://p/u/p/1\n#EXTINF:-1,SE: SVT 1 FHD\nhttp://p/u/p/2\n'
    + '#EXTINF:-1,SE: TV4\nhttp://p/u/p/3\n#EXTINF:-1,##### Finland #####\nhttp://p/u/p/4\n#EXTINF:-1,FI: Yle TV1\nhttp://p/u/p/5\n'
    + '#EXTINF:-1,-----\nhttp://p/u/p/6\n#EXTINF:-1,Lone\nhttp://p/u/p/7\n'
    + '#EXTINF:-1,===== Africa =====\nhttp://p/u/p/8\n#EXTINF:-1,AF: One\nhttp://p/u/p/9\n#EXTINF:-1,Heat (1995)\nhttp://p/movie/u/p/10.mkv\n').entries;
  const sections = buildCatalogue(plain, {}, 'Other');
  const catName = (item) => sections.categories.live.find((x) => x.id === item.cats[0]).name;
  check('catalogue: a list without groups grouped by its headings', sections.items.live.map((x) => `${x.n}: ${catName(x)}`),
    ['SE: SVT 1 FHD: Sweden', 'SE: TV4: Sweden', 'FI: Yle TV1: Finland', 'Lone: Other', 'AF: One: Africa']);
  check('catalogue: a film after the channels is not in their last heading', sections.categories.movie.map((x) => x.name), ['Other']);
  check('catalogue: the headings leave the ids as they were', sections.items.live[0].id,
    buildCatalogue(parseM3u('#EXTINF:-1,SE: SVT 1 FHD\nhttp://p/u/p/2\n').entries).items.live[0].id);
  check('m3u: the code a title carries', ['FI:Luokkakokous - 2015', 'SE - Varuhuset S01 E05', '4K-NC:Once Upon a Time - 2019', 'DK -Sommerdahl S05 E04',
    'Matlock (FR) S02 E10', 'My King  (FR)', 'Furies (sp) S01 E08', 'The Asset (2025) S01 E06', 'MR BIG (FR) S02 E04', 'BLUE LOCK S01 E06', 'X-Men', 'Heat'].map(nameCode),
    ['FI', 'SE', 'NC', 'DK', 'FR', 'FR', 'SP', '', 'FR', '', '', '']);
  check('m3u: an Xtream panel\'s list knows its server', xtreamPanel(['http://tv.example:8080/u1/p%40ss/1', 'http://tv.example:8080/live/u1/p%40ss/2.ts',
    'http://tv.example:8080/movie/u1/p%40ss/3.mkv', 'http://tv.example:8080/series/u1/p%40ss/4.mp4']),
    { scheme: 'http', host: 'tv.example', port: '8080', username: 'u1', password: 'p@ss' });
  check('m3u: a list of other addresses is no panel\'s', [xtreamPanel(['http://cdn.example/a/b.m3u8', 'https://x.example/live/stream.m3u8']),
    xtreamPanel(['http://a.example/u/p/1', 'http://b.example/u/p/2'])], [null, null]);
  check('m3u: a panel\'s plain list is asked for as its fuller one, the address otherwise as written', [
    fullerList('http://tv.example:8080/get.php?username=u%2B1&password=p%26x&type=m3u'),
    fullerList('http://tv.example/get.php?type=m3u&username=u&password=p&output=ts'),
  ], ['http://tv.example:8080/get.php?username=u%2B1&password=p%26x&type=m3u_plus', 'http://tv.example/get.php?type=m3u_plus&username=u&password=p&output=ts']);
  check('m3u: the fuller list, no type, another page and a list without an account are left as they are', [
    fullerList('http://tv.example/get.php?username=u&password=p&type=m3u_plus'), fullerList('http://tv.example/get.php?username=u&password=p'),
    fullerList('http://tv.example/lists/get.php.m3u?type=m3u'), fullerList('http://tv.example/get.php?type=m3u'), fullerList('not an address'),
  ], [null, null, null, null, null]);
  {
    const films = Array.from({ length: 25 }, (_, i) => `#EXTINF:-1,FI:Elokuva ${i}\nhttp://p/movie/u/p/${i}.mkv\n`).join('')
      + Array.from({ length: 3 }, (_, i) => `#EXTINF:-1,TR:Film ${i}\nhttp://p/movie/u/p/t${i}.mkv\n`).join('')
      + Array.from({ length: 30 }, (_, i) => `#EXTINF:-1,Fjord (SE) S01 E${i + 1}\nhttp://p/series/u/p/s${i}.mkv\n`).join('');
    const coded = buildCatalogue(parseM3u('#EXTM3U\n' + films).entries, {}, 'Other');
    check('catalogue: films grouped by a code a score of them share, the rest Other', coded.categories.movie.map((x) => x.name), ['FI', 'Other']);
    check('catalogue: a series counts once for its code, whatever its episodes', coded.categories.series.map((x) => x.name), ['Other']);
  }
  check('m3u: a heading row\'s words', ['===== Sweden ======', '##### SPORTS #####', '-----', '== UK | News =='].map(dividerTitle), ['Sweden', 'SPORTS', '', 'UK | News']);
  {
    // Tags joined by semicolons are a set, not a path: the channel is
    // under each, and one tag is a topic of another when enough channels
    // share the two (five: "Kids" with "Animation" here, not "Classic").
    const tagged = (group, n) => Array.from({ length: n }, (_, i) => `#EXTINF:-1 group-title="${group}",${group} ${i}\nhttp://p/${encodeURIComponent(group)}/${i}\n`).join('');
    const list = parseM3u('#EXTM3U\n' + tagged('Animation', 2) + tagged('Animation;Kids', 5) + tagged('Kids', 1) + tagged('Animation;Classic;Kids', 1)
      + tagged('Undefined', 1) + tagged('News &amp; Sport', 1) + '#EXTINF:-1,No group\nhttp://p/none\n').entries;
    const c = buildCatalogue(list, {}, 'Other');
    const { buildGroups, Library } = await import('../js/library.js');
    const groups = buildGroups(c.categories.live);
    check('catalogue: a group of several tags is each tag\'s, and a tag enough channels share is the other\'s topic',
      groups.map((g) => `${g.name}: ${g.cats.map((k) => k.sub ?? '–').sort().join(', ')}`),
      ['Animation: Kids, –', 'Classic: –', 'Kids: Animation, –', 'News &amp; Sport: –', 'Other: –']);
    const lib = new Library({}, 'tags');
    lib.categories.live = c.categories.live; lib.groups.live = groups; lib.full.live = c.items.live;
    check('catalogue: a channel of several tags counts once in each group; "Undefined" is no group\'s name',
      [...lib.groupCounts('live')], [['Animation', 8], ['Classic', 1], ['Kids', 7], ['News &amp; Sport', 1], ['Other', 2]]);
    check('catalogue: the ids of such channels are made of the group as written', c.items.live[2].id,
      buildCatalogue(parseM3u('#EXTM3U\n#EXTINF:-1 group-title="Animation;Kids",Animation;Kids 0\nhttp://p/x\n').entries).items.live[0].id);
  }
  check('catalogue: the ids do not depend on the address', buildCatalogue(parseM3u('#EXTINF:-1,Yle TV1\nhttp://p/a?token=1\n').entries).items.live[0].id,
    buildCatalogue(parseM3u('#EXTINF:-1,Yle TV1\nhttp://p/a?token=2\n').entries).items.live[0].id);
}

/* --------------------------------------------------------- XMLTV guides */

check('xmltv: times with and without an offset or seconds', [
  parseXmltvTime('20261101200800 +0100'),
  parseXmltvTime('20261101200800+01:00'),
  parseXmltvTime('202611011908'),
  parseXmltvTime('20261101190800 Z'),
  parseXmltvTime('20261101143800 -0430'),
  Number.isNaN(parseXmltvTime('soon')),
], [Date.UTC(2026, 10, 1, 19, 8), Date.UTC(2026, 10, 1, 19, 8), Date.UTC(2026, 10, 1, 19, 8), Date.UTC(2026, 10, 1, 19, 8), Date.UTC(2026, 10, 1, 19, 8), true]);
check('xmltv: entities, references and CDATA', decodeXml('L&apos;equipe &amp; A&#38;E &#x263A; <![CDATA[a & b]]>'), 'L\'equipe & A&E ☺ a & b');
{
  const xml = '<?xml version="1.0"?><tv><channel id="yle1.fi"><display-name>Yle TV1</display-name><display-name>FI: Yle TV1 HD</display-name><icon src="http://i/y.png"/></channel>'
    + '<programme start="20261101210000 +0000" stop="20261101220000 +0000" channel="yle1.fi"><title lang="sv">Nyheter</title><title lang="fi">Uutiset</title><desc lang="fi">Päivän &amp; illan</desc></programme>'
    + '<programme start="20261101200000 +0000" channel="yle1.fi"><title>Before</title><sub-title>Part 2</sub-title><desc>Plot</desc></programme>'
    + '<programme start="20261101220000 +0000" stop="20261101213000 +0000" channel="yle1.fi"><title>Backwards</title></programme></tv>';
  // In pieces cut anywhere, as a download arrives.
  const { channels, programmes } = parseXmltv(xml, ['fi']);
  const list = programmes.get('yle1.fi');
  check('xmltv: a channel with its names and icon', channels, [{ id: 'yle1.fi', names: ['Yle TV1', 'FI: Yle TV1 HD'], icon: 'http://i/y.png' }]);
  check('xmltv: the reader\'s language, a missing stop from the next start, the backwards one dropped, sub-title before the plot',
    list.map((p) => [p.title, p.description, new Date(p.start).toISOString().slice(11, 16), new Date(p.stop).toISOString().slice(11, 16)]),
    [['Before', 'Part 2. Plot', '20:00', '21:00'], ['Uutiset', 'Päivän & illan', '21:00', '22:00']]);
  const { XmltvParser } = await import('../js/xmltv.js');
  const got = [];
  const parser = new XmltvParser({ onProgramme: (id, p) => got.push(p.title) });
  for (let i = 0; i < xml.length; i += 7) parser.push(xml.slice(i, i + 7));
  parser.end();
  check('xmltv: a guide read in pieces of seven characters reads the same', got, ['Nyheter', 'Before', 'Backwards']);
  // A programme that never closes is skipped once it outgrows any real one,
  // rather than holding the rest of the file and being searched again with
  // every piece; what follows it is still read.
  const broken = [];
  const reader = new XmltvParser({ onProgramme: (id, p) => broken.push(p.title) });
  reader.push('<tv><programme start="20261106200000 +0000" channel="a"><title>Open');
  for (let i = 0; i < 40; i++) reader.push(' x'.repeat(1000));
  reader.push('<programme start="20261106210000 +0000" stop="20261106220000 +0000" channel="a"><title>After</title></programme></tv>');
  reader.end();
  check('xmltv: an element that never closes lets the next one through, and the buffer stays small', [broken, reader.buffer.length < 1000], [['After'], true]);
  const unended = new XmltvParser({ onProgramme: () => {} });
  unended.push('<tv><programme start="1" channel="a"');
  for (let i = 0; i < 40; i++) unended.push(' x="y"'.repeat(300));
  check('xmltv: a start tag that never ends is dropped too', unended.buffer.length < 70000, true);
}
check('xmltv: a playlist name and a guide name meet', ['FI: Yle TV1 HD', 'Yle TV1', '|FI| YLE TV 1 FHD', 'Ylé TV1'].map(channelMatchKey), ['yletv1', 'yletv1', 'yletv1', 'yletv1']);

// A match pattern may not carry a port, and only web addresses need access.
{
  const { originPattern } = await import('../js/permissions.js');
  check('permissions: the pattern asked for is the host without its port, and nothing for a non-web address',
    ['http://tv.example:8080/player_api.php?u=1', 'https://Tv.Example/x', 'ftp://tv.example/', 'not an address', 'http://[::1]:8790/'].map(originPattern),
    ['http://tv.example/*', 'https://tv.example/*', null, null, 'http://[::1]/*']);
}

// What an engine threw for the console reached the screen as it was:
// "SourceBuffer rejected the segment" in every language.
{
  const { engineReason } = await import('../js/playback.js');
  check('playback: an engine\'s own words are shown only where it wrote them for the interface', [
    engineReason(new Error('SourceBuffer rejected the segment')),
    engineReason(Object.assign(new Error('the download stalled'), { stalled: true })),
    engineReason(Object.assign(new Error('Said for you'), { said: true })),
    engineReason(null),
  ], [t('playback.reason.demux'), t('playback.reason.network'), 'Said for you', t('playback.reason.demux')]);
  const { buildChain, LIVE_REWIND_S, MPEGTS_LIVE_CONFIG } = await import('../js/playback.js');
  check('playback: a viewer who wound a live channel back is not thrown forward by one burst of the stream', MPEGTS_LIVE_CONFIG.liveBufferLatencyMaxLatency - LIVE_REWIND_S >= 20, true);
  check('playback: the engines for a file by its address or by the type the provider gave', [
    buildChain({ url: 'http://p/movie/u/p/1.ts' }), buildChain({ url: 'http://p/play?id=1', ext: 'ts' }), buildChain({ url: 'http://p/play?id=2', ext: 'flv' }),
    buildChain({ url: 'http://p/a.m3u8' }), buildChain({ url: 'http://p/play?id=3', ext: 'avi' }),
  ], [['mpegts'], ['mpegts'], ['mpegts'], ['hls'], []]);
  const live = { url: 'http://p/live/u/p/1.ts', hlsUrl: 'http://p/live/u/p/1.m3u8', live: true };
  check('playback: a live channel goes to mpegts.js first where there is MediaSource', buildChain(live), ['mpegts', 'hls']);
  // The iPhone's WebKit (Orion): no MediaSource, HLS its own. Every live
  // channel there failed to start in mpegts.js and hls.js.
  const plain = globalThis.MediaSource;
  try {
    delete globalThis.MediaSource;
    globalThis.document = /** @type {any} */ ({ createElement: () => ({ canPlayType: (type) => (/mpegurl/.test(type) ? 'maybe' : '') }) });
    check('playback: on the iPhone a live channel and an HLS address go to its own player',
      [buildChain(live), buildChain({ url: 'http://p/a.m3u8' })], [['native', 'mpegts'], ['native']]);
  } finally {
    globalThis.MediaSource = plain;
    delete globalThis.document;
  }
}

// What the header says decides the route a file takes and the mark its row
// wears; none of it was asked about in Node.
{
  const { verdict, badge, videoMime, serverFault, providerError } = await import('../js/probe.js');
  const mkv = (video, audio = []) => ({ container: 'matroska', video, audio });
  const h264 = { codec: 'h264', supported: true, height: 720 };
  const paths = [
    { empty: true }, { unavailable: 404 }, { error: 'timed out' }, null,
    { container: 'mp4' }, { container: 'mpegts' }, { container: 'avi' },
    { container: 'matroska', truncated: true },
    mkv({ codec: 'vc1', supported: false }), mkv(h264),
  ].map((info) => verdict(info).path);
  check('probe: the route a header gives', paths,
    ['empty', 'unavailable', 'unknown', 'unknown', 'native', 'mpegts', 'none', 'unknown', 'none', 'silent']);
  check('probe: a row is marked only where the file will not play as it is',
    [badge({ container: 'mp4' }), badge(null), badge(mkv(h264))?.level, badge({ container: 'avi' })?.text],
    [null, null, 'warn', t('probe.badge.none')]);
  check('probe: the codec string from the header, the profile included',
    [videoMime({ codecId: 'V_MPEG4/ISO/AVC', priv: Uint8Array.of(1, 0x64, 0x00, 0x28) }), videoMime({ codecId: 'V_MPEG4/ISO/AVC' }),
      videoMime({ codecId: 'V_VP9' }), videoMime({ codecId: 'V_MS/VFW/FOURCC' })],
    ['avc1.640028', 'avc1.42e01e', 'vp09.00.10.08', null]);
  check('probe: a server fault and a title the provider says it has not, apart from the bandwidth limit',
    [500, 502, 509, 404, 410, 403, 200].map((status) => [serverFault(status), providerError(status)]),
    [[true, true], [true, true], [false, false], [false, true], [false, true], [false, false], [false, false]]);
}

// The formatters the details, the guide and the history headings use.
{
  const { mbits, percent, progressOf, shortDay, dayLabel } = await import('../js/format.js');
  const { shortLanguage } = await import('../js/lang.js');
  const { hourCycle, viewerRegion, zoneRegion } = await import('../js/config.js');
  const { clock } = await import('../js/format.js');
  setLanguage('en'); setLocale('en-GB');
  check('format: a rate below a megabit keeps two decimals, above it one', [mbits(450000), mbits(5_250_000)], ['0.45', '5.3']);
  check('format: a share as a percentage with one decimal', percent(0.123), '12.3%');
  check('format: a programme\'s progress only while it is on', [progressOf({ start: 1000, stop: 1100 }, 1025), progressOf({ start: 1000, stop: 1100 }, 1100), progressOf(null)], [0.25, null, null]);
  const day = 86400e3, now = Date.now();
  check('format: the guide\'s and the history\'s day words', [shortDay(now), shortDay(now + day), shortDay(now - day), dayLabel(now), dayLabel(now - day), dayLabel(0)],
    [t('day.short.today'), t('day.short.tomorrow'), t('day.short.yesterday'), t('day.today'), t('day.yesterday'), t('day.earlier')]);
  check('lang: a track\'s language code to the three letters the selector shows', ['en', 'fin', 'pt-BR', '', null].map(shortLanguage).map((c) => c.length <= 3), [true, true, true, true, true]);
  check('config: the clock the setting asks for', [hourCycle({ clock: '12' }), hourCycle({ clock: '24' })], ['h12', 'h23']);
  // Automatic follows an American English browser only while the interface
  // is in English: Finnish chosen in such a browser once got 10:30 PM.
  const realNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-US', languages: ['en-US'] }, configurable: true });
  check('config: the automatic clock is 12-hour only for English in a 12-hour country',
    [hourCycle({ clock: 'auto', lang: 'en' }, 'America/New_York'), hourCycle({ clock: 'auto', lang: 'fi' }, 'America/New_York'),
      hourCycle({ clock: 'auto', lang: 'de' }, 'America/New_York'), hourCycle({ clock: 'auto' }, 'Australia/Sydney')], ['h12', 'h23', 'h23', 'h12']);
  // A Finn with the browser in American English is still in Helsinki.
  check('config: the automatic clock in Europe is 24-hour, English or not', [hourCycle({ clock: 'auto', lang: 'en' }, 'Europe/Helsinki'), hourCycle({ clock: 'auto' }, 'Europe/London')], ['h23', 'h23']);
  // And the date too: "Tue, 11/10" was month before day for a reader in
  // Helsinki whose browser speaks American English. The country is where
  // the clock says the viewer is; the browser's language only when the
  // zone is of no country.
  check('config: the viewer\'s country is the time zone\'s, and the browser\'s language\'s only without one',
    [zoneRegion('Europe/Helsinki'), viewerRegion('Europe/Helsinki'), viewerRegion('America/New_York'), viewerRegion('Australia/Sydney'), zoneRegion('UTC'), viewerRegion('UTC')],
    ['FI', 'FI', 'US', 'AU', null, 'US']);
  check('i18n: a language in a country has that pair\'s tag where Intl has one, and its own otherwise',
    [regionalTag('en', 'FI'), regionalTag('sv', 'FI'), regionalTag('en', 'US'), regionalTag('fi', 'SE'), regionalTag('en', 'BR'), regionalTag('en', null), regionalTag('sr', 'RS'), regionalTag('pt', 'PT')],
    ['en-FI', 'sv-FI', 'en-US', 'fi-FI', 'en-GB', 'en-GB', 'sr-Latn-RS', 'pt-PT']);
  setRegion(viewerRegion('Europe/Helsinki'));
  const sample = new Intl.DateTimeFormat(localeTag(), { weekday: 'short', day: 'numeric', month: 'numeric' }).format(new Date(Date.UTC(2026, 10, 10, 12)));
  // Swedish in Helsinki read as in Stockholm: 00:20 and 2026-11-05.
  const at = new Date(2026, 10, 5, 0, 20);
  setLanguage('sv'); setLocale(localeTag());
  const swedish = [clock(at.getTime()), new Intl.DateTimeFormat(localeTag(), { dateStyle: 'short' }).format(at)];
  setLanguage('en'); setLocale(localeTag());
  const english = clock(at.getTime());
  setRegion(null); setLocale('en-GB');
  check('format: in Helsinki the English date is day before month', sample, 'Tue, 10/11');
  check('format: in Finland Swedish and English tell the time and the date as Finland does', [swedish, english], [['0.20', '5.11.2026'], '0.20']);
  Object.defineProperty(globalThis, 'navigator', realNavigator);
}

/* ------------------------------------------------- accounts and sync */

check('accounts: an M3U account is its address', accountKey({ type: 'm3u', url: ' http://p/a.m3u ' }), 'm3u:http://p/a.m3u');
check('accounts: the label is the name, or the address', [
  accountLabel({ type: 'm3u', url: 'http://lists.example/a.m3u' }),
  accountLabel({ type: 'xtream', host: 'tv.example', username: 'me' }),
  accountLabel({ type: 'xtream', host: 'tv.example', name: ' Home ' }),
], ['lists.example', 'me@tv.example', 'Home']);
check('accounts: what it takes to connect', [isConfigured({ type: 'm3u', url: 'http://x' }), isConfigured({ type: 'xtream', host: 'h', username: 'u' })], [true, false]);
{
  const accounts = [
    { id: 'a', type: 'xtream', host: 'h', port: '80', scheme: 'http', username: 'u', password: 'secret' },
    { id: 'b', type: 'm3u', url: 'http://p/get.php?username=u&password=p' },
    { id: 'c', type: 'm3u', url: 'http://p/list.m3u' },
  ];
  check('sync: without passwords the password stays, and an address with credentials stays too',
    outgoingAccounts(accounts, false).map((a) => [a.id, a.password ?? null]), [['a', ''], ['c', null]]);
  check('sync: with passwords everything goes', outgoingAccounts(accounts, true).length, 3);
  check('sync: a guide address with credentials goes blank without passwords',
    outgoingAccounts([{ id: 'g', type: 'm3u', url: 'http://p/list.m3u', epgUrl: 'http://p/xmltv.php?username=u&password=p' }], false)[0].epgUrl, '');
  check('sync: nor a film list’s address with credentials',
    outgoingAccounts([{ id: 'g', type: 'm3u', url: 'http://p/list.m3u', epgUrl: '', moviesUrl: 'http://p/films.json?login=u&password=p' }], false)[0].moviesUrl, '');
  check('sync: a list goes up under a hash of its account, never the address', syncName('favorites', 'm3u:http://p/get.php?username=u&password=p').includes('password'), false);
  check('sync: without passwords the stream addresses stay behind',
    [strippedItems('favorites', [{ k: 0, id: '1', n: 'A', direct: 'http://p/u/p/1', cu: { mode: 'xc' } }]), strippedItems('reminders', [{ title: 'T', channel: { k: 0, id: '1', direct: 'http://p/u/p/1' } }])],
    [[{ k: 0, id: '1', n: 'A' }], [{ title: 'T', channel: { k: 0, id: '1' } }]]);
  check('sync: an item that came without its address gets back the one known here',
    keepAddresses('favorites', [{ k: 0, id: '1', n: 'A' }, { k: 0, id: '2', n: 'B' }], [{ k: 0, id: '1', direct: 'http://p/1', cu: { mode: 'xc' } }]),
    [{ k: 0, id: '1', n: 'A', direct: 'http://p/1', cu: { mode: 'xc' } }, { k: 0, id: '2', n: 'B' }]);
  const local = [{ id: 'a', type: 'xtream', host: 'h', port: '80', scheme: 'http', username: 'u', password: 'secret' }, { id: 'd', type: 'm3u', url: 'http://only/here' }];
  const remote = [{ id: 'a', type: 'xtream', host: 'h', port: '80', scheme: 'http', username: 'u', password: '' }, { id: 'c', type: 'm3u', url: 'http://p/list.m3u' }];
  check('sync: an account coming down keeps the password known here', incomingAccounts(remote, local)[0].password, 'secret');
  check('sync: a first sync joins, a later one follows', [incomingAccounts(remote, local, { join: true }).map((a) => a.id), incomingAccounts(remote, local).map((a) => a.id)], [['a', 'c', 'd'], ['a', 'c']]);
  check('sync: the history joined, the latest watch of each first',
    joinRecents([{ k: 0, id: '1', watchedAt: 5 }, { k: 0, id: '2', watchedAt: 9 }], [{ k: 0, id: '1', watchedAt: 7 }, { k: 1, id: '3', watchedAt: 1 }]).map((e) => `${e.id}@${e.watchedAt}`),
    ['2@9', '1@7', '3@1']);
  check('sync: resume points joined, the later of each', joinResume({ '1:a': { at: 5, position: 10 } }, { '1:a': { at: 9, position: 20 }, '3:b': { at: 1, position: 3 } }),
    { '1:a': { at: 9, position: 20 }, '3:b': { at: 1, position: 3 } });
  check('sync: favourites joined once each', joinFavorites([{ k: 0, id: '1' }], [{ k: 0, id: '1' }, { k: 0, id: '2' }]).map((f) => f.id), ['1', '2']);
}


/* ------------------------------------------- js/mkv.js: a holed file */

{
  const { BufferedBytes, frames } = await import('../js/mkv.js');
  // Cluster (unknown size), Timestamp, and SimpleBlocks of track 1.
  const cluster = (ts, blocks) => [0x1f, 0x43, 0xb6, 0x75, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xe7, 0x82, ts >> 8, ts & 0xff,
    ...blocks.flatMap(([rel, key]) => [0xa3, 0x86, 0x81, 0x00, rel, key ? 0x80 : 0x00, 0xaa, 0xbb])];
  const read = async (parts) => {
    const bytes = new BufferedBytes();
    for (const part of parts) bytes.push(new Uint8Array(part));
    bytes.end();
    const out = [];
    const events = [];
    for await (const f of frames(bytes, { timestampScale: 1e6, tracks: new Map([[1, {}]]),
      onStop: (reason) => events.push(reason), onResync: (at, skipped) => events.push(`resync ${at}+${skipped}`) })) out.push(`${f.pts / 1e6}${f.keyframe ? 'k' : ''}`);
    return { out, events };
  };
  const first = cluster(0, [[0, true], [40, false]]);
  // The measured case in small: zeros where a stretch of the file is
  // missing, then the rest of a cluster, then whole clusters again. A
  // cluster id inside picture data, with no Timestamp after it, is passed by.
  const fake = [0x1f, 0x43, 0xb6, 0x75, 0x81, 0x00];
  const holed = await read([first, new Array(5000).fill(0), [0x12, 0x34, ...fake, 0x56], cluster(9000, [[0, true], [40, false]]).slice(0, 7), cluster(9000, [[0, true], [40, false]]).slice(7)]);
  check('mkv: reading goes on at the next cluster after a damaged stretch', holed.out, ['0k', '40', '9000k', '9040']);
  check('mkv: where the damage began and how much went', holed.events, [`resync ${first.length}+${5000 + 2 + fake.length + 1}`, 'stream ended']);
  // ffmpeg writes a CRC-32 (0xBF) as a cluster's first child, before its Timestamp.
  const crc = cluster(7000, [[0, true]]);
  crc.splice(12, 0, 0xbf, 0x84, 1, 2, 3, 4);
  check('mkv: a cluster that starts with a CRC-32 is found too', (await read([first, new Array(100).fill(0), crc])).out, ['0k', '40', '7000k']);
  check('mkv: a file whose damage runs to its end ends there', (await read([first, new Array(300).fill(0)])).events, ['stream ended']);
}


/* -------------------------------------------- js/picks.js: the picks */

{
  const { programmeKey, noteWatched, pickProgrammes } = await import('../js/picks.js');
  check('picks: a programme is the same from one airing to the next', [
    'Uutiset · Episode 5', 'Uutiset (R)', 'Uutiset S02E05', 'UUTISET: osa 3', 'Ylen aamu-tv', 'Formula 1: Brasilian GP',
  ].map(programmeKey), ['uutiset', 'uutiset', 'uutiset', 'uutiset', 'ylen aamu tv', 'formula 1 brasilian gp']);
  const now = Date.UTC(2026, 10, 2, 18, 0);
  const notes = noteWatched(noteWatched(noteWatched({}, 'Uutiset · Episode 1', now - 86400e3), 'Uutiset (R)', now - 3600e3), 'Formula 1: Practice', now - 7 * 86400e3);
  check('picks: a watch noted by its programme, counted', [notes.uutiset.n, notes.uutiset.at, notes['formula 1 practice'].n], [2, now - 3600e3, 1]);
  const many = {};
  for (let i = 0; i < 250; i++) many[`show ${i}`] = { t: `Show ${i}`, n: i % 5 + 1, at: now - i * 3600e3 };
  check('picks: the notes are kept small, the most telling stay', [Object.keys(noteWatched(many, 'New one', now)).length, 'new one' in noteWatched(many, 'New one', now)], [200, true]);
  const p = (title, startMin, minutes) => ({ title, start: now + startMin * 60e3, stop: now + (startMin + minutes) * 60e3 });
  const guide = {
    fav: [p('Old film', -90, 85), p('Cooking', -20, 60), p('Late show', 40, 60), p('Night film', 100, 90)],
    often: [p('Uutiset · Episode 7', -10, 30), p('Sport tonight', 20, 60)],
    other: [p('Formula 1: Qualifying', 30, 90), p('Weather', 60, 5)],
    hd: [p('Uutiset · Episode 7', -10, 30)],
  };
  const ch = (id) => ({ id, n: id.toUpperCase() });
  const picks = pickProgrammes({
    channels: [{ item: ch('fav'), favorite: true, rank: null }, { item: ch('often'), favorite: false, rank: 0 }, { item: ch('other'), favorite: false, rank: 9 }, { item: ch('hd'), favorite: false, rank: 1 }],
    listings: (item) => guide[item.id], notes, reminded: new Set(['late show']), now, limit: 6,
  });
  // A word shared with something watched (Formula) lifts a programme over
  // the same channel's others, though not over a channel watched lately.
  check('picks: watched first, then a reminder, a favourite; two at most a channel; the ending film and the same airing twice left out',
    picks.map((x) => `${x.channel.id}:${x.programme.title}:${x.why}${x.on ? ':on' : ''}`),
    ['often:Uutiset · Episode 7:watched:on', 'fav:Late show:reminder', 'fav:Cooking:favorite:on', 'often:Sport tonight:often', 'other:Formula 1: Qualifying:often', 'other:Weather:often']);
  check('picks: nothing without programme data', pickProgrammes({ channels: [{ item: ch('x'), favorite: true, rank: null }], listings: () => null, now }), []);
}


/* ------------------------------------------- Stalker portal, recordings */

{
  const { normalizeMac, normalizePortal, endpoints, cmdAddress, cmdIsDirect, stalkerChannel, stalkerMovie, stalkerProgramme } = await import('../js/stalker.js');
  const { syncOffset } = await import('../js/streamhub.js');
  const { parseHlsPlaylist, recordingFileName, freshSegments } = await import('../js/recorder.js');
  const { isConfigured, accountKey, accountLabel } = await import('../js/config.js');
  {
    // One page that fails once is asked again rather than losing the list,
    // and a portal host that cannot be reached is not tried at five paths.
    const { StalkerSource } = await import('../js/stalker.js');
    const { ApiError } = await import('../js/api.js');
    const paged = new StalkerSource({ url: 'http://portal.test/c/', mac: '00:1A:79:00:00:01' });
    const failed = new Set();
    paged.call = async ({ p }) => {
      if (p === '3' && !failed.has(p)) { failed.add(p); throw new ApiError('network', 'once'); }
      return { js: { total_items: 50, max_page_items: 10, data: Array.from({ length: 10 }, (_, i) => ({ id: `${p}-${i}` })) } };
    };
    check('stalker: a page that failed once is asked again', (await paged.pages({ type: 'itv' }).catch(() => [])).length, 50);
    const away = new StalkerSource({ url: 'http://portal.test/c/', mac: '00:1A:79:00:00:01' });
    let tries = 0;
    away.raw = async () => { tries++; throw new ApiError('network', 'unreachable'); };
    const err = await away.open({}).catch((e) => e);
    check('stalker: an unreachable portal is given up after one path', [tries, err?.kind], [1, 'network']);
  }
  check('stalker: a MAC address in any of its usual forms', ['00:1a:79:ab:cd:ef', '001A79ABCDEF', '00-1A-79-AB-CD-EF', ' 00 1A 79 AB CD EF '].map(normalizeMac), Array(4).fill('00:1A:79:AB:CD:EF'));
  check('stalker: what is no MAC address', ['00:1A:79', '00:1A:79:AB:CD:EF:01', 'GG:1A:79:AB:CD:EF', ''].map(normalizeMac), [null, null, null, null]);
  check('stalker: the portal address made whole',
    ['example.tv:8080/c', 'http://example.tv:8080/c/', 'http://example.tv/stalker_portal/c/index.html', 'https://example.tv/portal.php', 'not an address at all'].map(normalizePortal),
    ['http://example.tv:8080/c/', 'http://example.tv:8080/c/', 'http://example.tv/stalker_portal/c/', 'https://example.tv/', null]);
  check('stalker: the API beside the box\'s page first', endpoints('http://example.tv:8080/c/'),
    ['http://example.tv:8080/server/load.php', 'http://example.tv:8080/portal.php', 'http://example.tv:8080/stalker_portal/server/load.php']);
  check('stalker: Ministra\'s own address', endpoints('http://example.tv/stalker_portal/c/')[0], 'http://example.tv/stalker_portal/server/load.php');
  check('stalker: the address in a cmd', ['ffmpeg http://a.tv/live/1.ts?play_token=x', 'ffrt3 http://localhost/ch/12_', 'auto https://b.tv/x.m3u8', 'nothing'].map(cmdAddress),
    ['http://a.tv/live/1.ts?play_token=x', 'http://localhost/ch/12_', 'https://b.tv/x.m3u8', null]);
  check('stalker: the placeholder is no stream', [cmdIsDirect('ffrt http://localhost/ch/12_'), cmdIsDirect('ffmpeg http://a.tv/live/1.ts')], [false, true]);
  check('stalker: a channel row', stalkerChannel({ id: 12, name: 'Yle TV1', number: '1', cmd: 'ffrt http://localhost/ch/12_', logo: '/stalker_portal/misc/logos/1.png', tv_genre_id: '3' }, 'http://p.tv'),
    { id: '12', k: 0, n: 'Yle TV1', logo: 'http://p.tv/stalker_portal/misc/logos/1.png', cats: ['3'], epgId: '12', archive: 0, direct: null, cmd: 'ffrt http://localhost/ch/12_', num: 1 });
  const film = stalkerMovie({ id: 5, name: 'Film (2020)', cmd: 'ffmpeg http://p.tv/media/5.mkv', time: '95', year: '2020', genres_str: 'Drama' }, '7', 'http://p.tv');
  check('stalker: a film row', [film.id, film.k, film.cats, film.ext, film.durationSec, film.genre, film.cmd], ['5', 1, ['7'], 'mkv', 5700, 'Drama', 'ffmpeg http://p.tv/media/5.mkv']);
  check('stalker: a programme in milliseconds', stalkerProgramme({ id: 1, name: 'Uutiset', descr: 'Päivän uutiset', start_timestamp: '1700000000', stop_timestamp: 1700001800 }),
    { id: '1', title: 'Uutiset', description: 'Päivän uutiset', start: 1700000000000, stop: 1700001800000 });
  const portal = { type: 'stalker', url: 'http://p.tv/c/', mac: '00:1A:79:00:00:01' };
  check('stalker: an account with a portal and a MAC address can connect', [isConfigured(portal), isConfigured({ ...portal, mac: '00:1A' }), isConfigured({ ...portal, url: '' })], [true, false, false]);
  check('stalker: the account\'s key and label', [accountKey(portal), accountLabel(portal)], ['stalker:http://p.tv/c/|00:1A:79:00:00:01', 'p.tv']);
  const packets = new Uint8Array(1000);
  for (const at of [100, 288, 476, 664, 852]) packets[at] = 0x47;
  packets[30] = 0x47;      // a stray 0x47 inside a packet
  check('streamhub: a late reader starts at a packet boundary', [syncOffset(packets), syncOffset(new Uint8Array(400))], [100, -1]);
  const master = parseHlsPlaylist('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=800000\nlow.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=3000000\nhigh/index.m3u8\n', 'http://a.tv/live/1.m3u8');
  check('recorder: the best variant of a master playlist', master.variants.map((v) => v.uri), ['http://a.tv/live/high/index.m3u8', 'http://a.tv/live/low.m3u8']);
  const claims = (list) => parseHlsPlaylist(`#EXTM3U\n${list.map(([rate, size]) => `#EXT-X-STREAM-INF:BANDWIDTH=${rate}${size ? `,RESOLUTION=${size}` : ''}\n${size || 'none'}.m3u8`).join('\n')}\n`, 'http://a.tv/').variants.map((v) => v.uri.slice(12, -5));
  check('recorder: the largest picture before the highest bit rate said', claims([[99000000, '3840x2160'], [99000001, '2560x1440'], [6881600, '1920x1082']]), ['3840x2160', '2560x1440', '1920x1082']);
  check('recorder: a variant without a size leaves it to the bit rate', claims([[800000, '1280x720'], [96000, ''], [3000000, '640x360']]), ['640x360', '1280x720', 'none']);
  const media = parseHlsPlaylist('#EXTM3U\n#EXT-X-TARGETDURATION:4\n#EXT-X-MEDIA-SEQUENCE:120\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF:4.0,\nseg120.m4s\n#EXTINF:4.0,\nhttp://cdn.tv/seg121.m4s\n#EXT-X-ENDLIST\n', 'http://a.tv/live/1.m3u8');
  check('recorder: a media playlist\'s segments, numbered', [media.target, media.map, media.ended, media.segments.map((x) => `${x.seq}:${x.uri}`)],
    [4, 'http://a.tv/live/init.mp4', true, ['120:http://a.tv/live/seg120.m4s', '121:http://cdn.tv/seg121.m4s']]);
  {
    // A channel that can be wound back lists hours: a recording began
    // with all of them. And a relinker's channel: the shared connection
    // said the relinker's address for the playlist's, and what the
    // playlist named was asked of the relinker's host (404).
    const lines = (from, count, end = '') => `#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:${from}\n${Array.from({ length: count }, (_, i) => `#EXTINF:10,\n${from + i}.ts\n`).join('')}${end}`;
    // The reader notes each segment it has taken, as readHls does.
    const seen = { last: null };
    const read = (text) => { const got = freshSegments(parseHlsPlaylist(text, 'http://a.tv/x.m3u8'), seen).map((x) => x.seq); if (got.length) seen.last = got[got.length - 1]; return got; };
    const first = read(lines(100, 1080));
    const next = read(lines(102, 1080));
    const again = read(lines(0, 6));
    const whole = freshSegments(parseHlsPlaylist(lines(7, 4, '#EXT-X-ENDLIST\n'), 'http://a.tv/x.m3u8'), { last: null }).map((x) => x.seq);
    check('recorder: a live playlist is joined at its newest segments, an ended one read whole', [first, next, again, whole], [[1177, 1178, 1179], [1180, 1181], [3, 4, 5], [7, 8, 9, 10]]);
    const { tap } = await import('../js/streamhub.js');
    const real = globalThis.fetch;
    globalThis.fetch = async () => Object.defineProperty(new Response('#EXTM3U\n', { headers: { 'content-type': 'application/x-mpegURL' } }), 'url', { value: 'http://cdn.tv/live/1/playlist.m3u8?token=1' });
    try {
      const handle = await tap('unit:relinker', async () => 'http://relinker.tv/relink.htm?cont=1', { onData() {}, onEnd() {} });
      handle.close();
      check('streamhub: a redirected channel is said by the address that answered', handle.url, 'http://cdn.tv/live/1/playlist.m3u8?token=1');
    } finally { globalThis.fetch = real; }
  }
  {
    // Sound with a playlist of its own: recordings of such channels were
    // silent, the variant's segments holding the picture alone.
    const { soundOf } = await import('../js/recorder.js');
    const { SoundJoiner, tsProgram, packedAac } = await import('../js/hlssound.js');
    const apart = parseHlsPlaylist('#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",NAME="English",URI="en.m3u8"\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",NAME="Italiano",DEFAULT=YES,URI="it.m3u8"\n'
      + '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",DEFAULT=YES,URI="subs.m3u8"\n#EXT-X-STREAM-INF:BANDWIDTH=3000000,AUDIO="aac"\nvideo.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=900000\nwhole.m3u8\n', 'http://a.tv/live/master.m3u8');
    check('recorder: the sound a variant names apart, the default of its group; none for a variant that names none',
      apart.variants.map((v) => soundOf(apart, v)), ['http://a.tv/live/it.m3u8', null]);
    const within = parseHlsPlaylist('#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",NAME="Italiano",DEFAULT=YES\n#EXT-X-STREAM-INF:BANDWIDTH=3000000,AUDIO="aac"\nvideo.m3u8\n', 'http://a.tv/master.m3u8');
    check('recorder: a rendition without an address is in the picture\'s segments', soundOf(within, within.variants[0]), null);
    const keyed = parseHlsPlaylist('#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:7\n#EXT-X-KEY:METHOD=AES-128,URI="k1",IV=0x000102030405060708090A0B0C0D0E0F\n#EXTINF:4,\na.ts\n#EXT-X-KEY:METHOD=AES-128,URI="k2"\n#EXTINF:4,\nb.ts\n#EXT-X-KEY:METHOD=NONE\n#EXTINF:4,\nc.ts\n', 'http://a.tv/x.m3u8');
    check('recorder: each segment with the key it is enciphered with', keyed.segments.map((x) => x.key && `${x.key.uri} ${x.key.iv}`),
      ['http://a.tv/k1 000102030405060708090A0B0C0D0E0F', 'http://a.tv/k2 ', null]);

    // MPEG-TS built by hand: a PAT, a PMT naming the streams, and a packet of each.
    const packet = (pid, payload, start = true) => { const p = new Uint8Array(188).fill(0xff); p.set([0x47, (start ? 0x40 : 0) | (pid >> 8), pid & 0xff, 0x10]); p.set(payload, 4); return p; };
    const pat = packet(0, [0, 0x00, 0xb0, 13, 0, 1, 0xc1, 0, 0, 0, 1, 0xf0, 0x00, 0, 0, 0, 0]);
    const pmt = (streams) => packet(0x1000, [0, 0x02, 0xb0, 13 + 5 * streams.length, 0, 1, 0xc1, 0, 0, 0xe1, 0x00, 0xf0, 0, ...streams.flatMap(([type, pid]) => [type, 0xe0 | (pid >> 8), pid & 0xff, 0xf0, 0]), 0, 0, 0, 0]);
    const ts = (streams, pids) => { const all = [pat, pmt(streams), ...pids.map((pid) => packet(pid, [0, 0, 1], false))]; const out = new Uint8Array(all.length * 188); all.forEach((p, i) => out.set(p, i * 188)); return out; };
    const pidsOf = (bytes) => Array.from({ length: bytes.length / 188 }, (_, i) => ((bytes[i * 188 + 1] & 0x1f) << 8) | bytes[i * 188 + 2]);
    const picture = ts([[0x1b, 0x100]], [0x100, 0x100, 0x100, 0x100]);
    const voice = ts([[0x0f, 0x100]], [0x100, 0x100]);
    const joined = new SoundJoiner().segment(picture, [voice])[0];
    check('hlssound: MPEG-TS sound goes between the picture\'s packets under an identifier the picture does not use, without its own tables',
      [pidsOf(joined), tsProgram(joined).streams.map((x) => [x.type, x.pid])],
      [[0, 0x1000, 0x100, 0x101, 0x100, 0x100, 0x100, 0x101], [[0x1b, 0x100], [0x0f, 0x101]]]);
    const whole = ts([[0x1b, 0x100], [0x0f, 0x101]], [0x100, 0x101]);
    check('hlssound: a picture that carries its sound is written as it came', new SoundJoiner().segment(whole, [voice])[0], whole);

    // Packed audio: an ID3 tag with the time, then two AAC frames of 48 kHz.
    const owner = [...'com.apple.streaming.transportStreamTimestamp'].map((c) => c.charCodeAt(0));
    const frame = (size) => { const f = new Uint8Array(size).fill(0x55); f.set([0xff, 0xf1, 0x4c, 0x80 | (size >> 11), (size >> 3) & 0xff, ((size & 7) << 5) | 0x1f, 0xfc]); return f; };
    const tag = [0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 10 + owner.length + 9, 0x50, 0x52, 0x49, 0x56, 0, 0, 0, owner.length + 9, 0, 0, ...owner, 0, 0, 0, 0, 1, 0, 0, 0x23, 0x28];
    const packed = new Uint8Array([...tag, ...frame(200), ...frame(300)]);
    const read = packedAac(packed);
    check('hlssound: packed audio\'s time, frames and rate', [read.pts, read.frames.map((f) => f.length), read.rate], [2 ** 32 + 9000, [200, 300], 48000]);
    const wrapped = new SoundJoiner().segment(picture, [packed])[0];
    const first = pidsOf(wrapped).indexOf(0x101) * 188;
    check('hlssound: packed AAC is wrapped into packets of its own with the tag\'s time, and the map names it',
      [pidsOf(wrapped).filter((pid) => pid === 0x101).length, tsProgram(wrapped).streams.map((x) => [x.type, x.pid]), [...wrapped.slice(first + 4, first + 18)]],
      [3, [[0x1b, 0x100], [0x0f, 0x101]], [0, 0, 1, 0xc0, 0x01, 0xfc, 0x80, 0x80, 5, 0x29, 0x00, 0x01, 0x46, 0x51]]);
    check('hlssound: packed sound that is not AAC leaves the picture as it came', new SoundJoiner().segment(picture, [new Uint8Array([0x0b, 0x77, 1, 2, 3, 4, 5, 6])])[0], picture);

    // Fragmented MP4: both files number their track 1.
    const u32 = (n) => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255];
    const box = (type, ...parts) => { const body = parts.flat(); return [...u32(8 + body.length), ...[...type].map((c) => c.charCodeAt(0)), ...body]; };
    const init = (mark) => new Uint8Array([...box('ftyp', [mark]), ...box('moov', box('mvhd', u32(0), Array(92).fill(0), u32(2)), box('trak', box('tkhd', u32(0), u32(0), u32(0), u32(1), [mark])), box('mvex', box('trex', u32(0), u32(1), [mark])))]);
    const mp4 = new SoundJoiner();
    const both = mp4.init(init(1), init(2));
    const { children } = await import('../js/mp4file.js');
    const moov = children(both, 0, both.length).find((c) => c.type === 'moov');
    const inside = children(both, moov.body, moov.end);
    const numbers = inside.filter((c) => c.type === 'trak').map((c) => new DataView(both.buffer).getUint32(c.body + 8 + 12));
    const mvex = inside.find((c) => c.type === 'mvex');
    check('hlssound: two initialisation sections become one with the sound as track 2',
      [moov.end, inside.map((c) => c.type), numbers, children(both, mvex.body, mvex.end).map((c) => new DataView(both.buffer).getUint32(c.body + 4)), new DataView(both.buffer).getUint32(inside[0].end - 4)],
      [both.length, ['mvhd', 'trak', 'trak', 'mvex'], [1, 2], [1, 2], 3]);
    const fragment = new Uint8Array([...box('styp', [0]), ...box('moof', box('mfhd', u32(0), u32(5)), box('traf', box('tfhd', u32(0x020000), u32(1)))), ...box('mdat', [9, 9])]);
    const [, sounded] = mp4.segment(new Uint8Array([1]), [fragment]);
    const moof = children(sounded, 0, sounded.length);
    const traf = children(sounded, moof[0].body, moof[0].end).find((c) => c.type === 'traf');
    check('hlssound: the sound\'s fragments take the new track number and leave their other boxes behind',
      [moof.map((c) => c.type), new DataView(sounded.buffer).getUint32(children(sounded, traf.body, traf.end)[0].body + 4)], [['moof', 'mdat'], 2]);
    check('hlssound: a file with two tracks of its own is not joined', new SoundJoiner().init(new Uint8Array([...box('moov', box('trak', box('tkhd', u32(0), u32(0), u32(0), u32(1))), box('trak', box('tkhd', u32(0), u32(0), u32(0), u32(2))), box('mvex'))]), init(2)), null);
  }
  {
    // MPEG-DASH manifests, in the two ways the live channels of a public
    // playlist named their segments.
    const { parseMpd, trackOf, joinKey } = await import('../js/dash.js');
    const clocked = parseMpd(`<?xml version="1.0"?><!-- by the clock --><MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="dynamic" availabilityStartTime="2026-12-15T10:00:00Z" minimumUpdatePeriod="PT4S" suggestedPresentationDelay="PT32S">
      <Period start="PT0S"><AdaptationSet mimeType="video/mp4"><SegmentTemplate timescale="90000" duration="360000" startNumber="1"/>
        <Representation id="1" bandwidth="2400000" codecs="avc1.640029"><SegmentTemplate duration="360000" startNumber="1" media="Live-720-_$Number%09d$.mp4" initialization="Live-720-init.mp4?a=1&amp;b=2"/></Representation>
        <Representation id="2" bandwidth="660000" codecs="avc1.4d401f"><SegmentTemplate media="Live-360-_$Number%09d$.mp4" initialization="Live-360-init.mp4"/></Representation></AdaptationSet>
      <AdaptationSet mimeType="audio/mp4"><SegmentTemplate timescale="44100" media="Audio-_$Number$.mp4" initialization="Audio-init.mp4" duration="176400" startNumber="1"/><Representation id="3" bandwidth="96000" codecs="mp4a.40.2"/></AdaptationSet>
      <AdaptationSet mimeType="video/mp4"><ContentProtection schemeIdUri="urn:mpeg:dash:mp4protection:2011"/><SegmentTemplate duration="4" media="p$Number$.mp4" initialization="p.mp4"/><Representation id="9" bandwidth="9000000" codecs="avc1.640029"/></AdaptationSet>
      </Period></MPD>`, 'http://cdn.tv/ch/Live.mpd', Date.parse('2026-12-15T10:01:41Z'));
    const best = trackOf(clocked, 'video');
    check('dash: the tracks of a manifest, the protected one left out, the best picture taken', [clocked.live, clocked.refresh, clocked.delay, clocked.tracks.map((x) => x.id), best.id, best.mime, best.init],
      [true, 4, 32, ['video:1', 'video:2', 'audio:3'], 'video:1', 'video/mp4; codecs="avc1.640029"', 'http://cdn.tv/ch/Live-720-init.mp4?a=1&b=2']);
    // 101 seconds on, segments of four: the 25th is whole, the 26th is being made.
    check('dash: segments counted from the clock end at the last whole one', [best.segments.length, best.segments.at(-1), trackOf(clocked, 'audio').segments.at(-1).url],
      [16, { url: 'http://cdn.tv/ch/Live-720-_000000025.mp4', key: 25, start: 96, duration: 4 }, 'http://cdn.tv/ch/Audio-_25.mp4']);
    check('dash: a track is joined as far behind as the manifest suggests, half a minute at the most', [joinKey(best, clocked.delay), joinKey(best, 0)], [18, 22]);
    // The sizes of the picture (js/quality.js).
    {
      const { QualityKeeper, qualitiesOf, qualityLabel } = await import('../js/quality.js');
      const v = (height, bitrate, fps = 25) => ({ id: `${height}/${bitrate}`, width: height * 16 / 9, height, fps, bitrate });
      check('quality: the largest first, one of a size, none without one', qualitiesOf([v(720, 1), v(2160, 9), v(1440, 10), v(720, 3), v(720, 2, 50), v(0, 1)]).map((q) => [qualityLabel(q), q.bitrate]),
        [['2160p', 9], ['1440p', 10], ['720p50', 2], ['720p', 3]]);
      const keep = (kept) => { const seen = []; const k = new QualityKeeper({ kept, set: (id) => seen.push(id), show: () => {} }); k.offer([v(720, 1), v(2160, 9), v(1080, 5)]); k.started(); return { k, seen }; };
      const kept = { chosen: null, steps: 0 };
      const one = keep(kept);
      one.k.strain(); one.k.calm(); one.k.strain();
      const held = [...one.seen];
      one.k.strain(); one.k.strain(); one.k.strain(); one.k.strain(); one.k.strain();
      check('quality: the best, a size down after two strains in a row, and no lower than the least', [held, one.seen, kept.steps], [['2160/9'], ['2160/9', '1080/5', '720/1'], 2]);
      const apart = keep({ chosen: null, steps: 0 });
      apart.k.strain(1e6); apart.k.strain(1e6 + 61000);
      check('quality: two waits far apart take nothing down', apart.seen, ['2160/9']);
      check('quality: a restart keeps the size come down to', keep(kept).seen, ['720/1']);
      one.k.choose('1080p');
      for (let i = 0; i < 6; i++) one.k.strain();
      check('quality: the viewer\'s own is kept, and the best again starts from the top', [one.seen.at(-1), one.k.stepDown(), (one.k.choose(null), one.seen.at(-1))], ['1080/5', false, '2160/9']);
      one.k.stop();
    }
    // The first segments of the picture and the sound with no moment in
    // common: the element dropped the seek, and the channel stood at zero.
    {
      const { DashPlayer } = await import('../js/dash.js');
      const ranges = (from, to) => ({ buffered: { length: 1, start: () => from, end: () => to } });
      const video = { currentTime: 0 };
      let begun = 0;
      const player = new DashPlayer(/** @type {any} */ (video), 'http://a.tv/Live.mpd', { onFirstAppend: () => { begun++; } });
      const placed = (picture, sound) => { player.streams = /** @type {any} */ ([{ sb: picture }, { sb: sound }]); player.place(); return [Math.round(video.currentTime * 100) / 100, begun]; };
      check('dash: the start waits for a moment both tracks hold', [placed(ranges(100, 104), ranges(104.01, 108)), placed(ranges(100, 108), ranges(104.01, 108)), placed(ranges(100, 112), ranges(104.01, 112))],
        [[0, 0], [104.02, 1], [104.02, 1]]);
    }
    check('dash: the track taken before is kept; what the browser does not play is passed over',
      [trackOf(clocked, 'video', { id: 'video:2' }).id, trackOf(clocked, 'video', { plays: (mime) => !mime.includes('640029') }).id, trackOf(clocked, 'audio', { plays: () => false })], ['video:2', 'video:2', null]);
    const timed = parseMpd(`<MPD type="dynamic" minimumUpdatePeriod="PT2.661S"><BaseURL>http://edge.tv/live/</BaseURL><Period id="0" start="PT0.0S">
      <AdaptationSet id="0" mimeType="video/mp4" codecs="avc1.42c01f"><SegmentTemplate timescale="90000" media="v_$RepresentationID$_$Time$.m4s" initialization="v_$RepresentationID$_init.m4s">
        <SegmentTimeline><S t="900000" d="180000" r="2"/><S d="90000"/></SegmentTimeline></SegmentTemplate><Representation id="hd" bandwidth="2363925" /></AdaptationSet>
      <AdaptationSet mimeType="audio/mp4"><Representation id="6" bandwidth="128000" codecs="mp4a.40.2"><SegmentTemplate startNumber="700" timescale="48000" media="a-$Number$.m4s" initialization="a.mp4">
        <SegmentTimeline><S t="480000" d="96000" r="1"/></SegmentTimeline></SegmentTemplate></Representation></AdaptationSet></Period></MPD>`, 'http://a.tv/x/manifest.mpd');
    check('dash: segments named by a timeline\'s times, against the manifest\'s base address', [timed.refresh, timed.tracks[0].mime, timed.tracks[0].init, timed.tracks[0].segments.map((x) => [x.url.slice(20), x.start, x.duration])],
      [2.661, 'video/mp4; codecs="avc1.42c01f"', 'http://edge.tv/live/v_hd_init.m4s', [['v_hd_900000.m4s', 10, 2], ['v_hd_1080000.m4s', 12, 2], ['v_hd_1260000.m4s', 14, 2], ['v_hd_1440000.m4s', 16, 1]]]);
    check('dash: and by numbers counted along it', timed.tracks[1].segments.map((x) => [x.url, x.key, x.start]), [['http://edge.tv/live/a-700.m4s', 480000, 10], ['http://edge.tv/live/a-701.m4s', 576000, 12]]);
    // A provider's manifest may say anything: a repeat count of a thousand
    // million, a segment a millionth of a second long.
    const hostile = (template) => parseMpd(`<MPD type="dynamic" availabilityStartTime="2020-01-01T00:00:00Z"><Period><AdaptationSet mimeType="video/mp4"><Representation id="1" codecs="avc1.640029">${template}</Representation></AdaptationSet></Period></MPD>`, 'http://a.tv/x.mpd', Date.parse('2026-12-15T10:00:00Z')).tracks[0].segments.length;
    check('dash: a manifest cannot keep the reader counting',
      [hostile('<SegmentTemplate timescale="1" media="$Time$.m4s" initialization="i.mp4"><SegmentTimeline><S t="0" d="1" r="1000000000"/><S d="1" r="5"/></SegmentTimeline></SegmentTemplate>'),
        hostile('<SegmentTemplate timescale="1000000" duration="1" media="$Number$.m4s" initialization="i.mp4"/>')], [2000, 2000]);
    check('dash: what is no manifest', [parseMpd('<html><body>404</body></html>', 'http://a.tv/'), parseMpd('#EXTM3U', 'http://a.tv/')], [null, null]);
  }
  const at = new Date(2026, 10, 3, 20, 5).getTime();
  check('recorder: the file name says what, where and when, and nothing a disk refuses',
    recordingFileName({ title: 'Uutiset: "Ilta"/Sää', channel: { displayName: 'Yle TV1' }, startedAt: at, ext: 'ts' }), 'Yle TV1 – Uutiset Ilta Sää – 2026-11-03 20.05.ts');
  {
    const tv = { displayName: 'Yle TV1' }, minute = 60e3;
    const programme = { start: at, stop: at + 30 * minute };
    check('a planned recording, begun a minute ahead, is named by its programme\'s time, and one begun in the middle by its own',
      [at - minute, at + 7 * minute].map((startedAt) => recordingFileName({ title: 'Uutiset', channel: tv, programme, startedAt })),
      ['Yle TV1 – Uutiset – 2026-11-03 20.05.ts', 'Yle TV1 – Uutiset – 2026-11-03 20.12.ts']);
    check('without programme data the channel is named once',
      recordingFileName({ title: 'Yle TV1 HD', channel: tv, programme: null, startedAt: at }), 'Yle TV1 – 2026-11-03 20.05.ts');
  }
  {
    const { codecLabel, nameTags, recordingFacts } = await import('../js/streamfacts.js');
    const facts = { video: 'hevc', audio: 'eac3', width: 3840, height: 2160, fps: 23.98 };
    const named = (asked, of = facts) => recordingFileName({ title: 'News', startedAt: at, ext: 'mp4' }, of, asked);
    check('a file\'s name tells only what is ticked in the settings',
      [named({}), named({ recNameCodecs: true }), named({ recNameSize: true }), named({ recNameFps: true }), named({ recNameCodecs: true, recNameSize: true, recNameFps: true })],
      ['', ' [H265 EAC3]', ' [2160p]', ' [23.98fps]', ' [H265 EAC3 2160p23.98]'].map((tags) => `News – 2026-11-03 20.05${tags}.mp4`));
    check('and nothing of what the file does not say', named({ recNameCodecs: true, recNameSize: true, recNameFps: true }, { video: 'h264', height: 576, interlaced: true }), 'News – 2026-11-03 20.05 [H264 576i].mp4');
    {
      const { decoderOf } = await import('../js/streamfacts.js');
      const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), asked = /** @type {string[]} */ ([]);
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaCapabilities: { decodingInfo: async (/** @type {any} */ { video }) => { asked.push(video.contentType); return { supported: true, powerEfficient: !video.contentType.includes('av01') }; } } } });
      const ask = () => [decoderOf('avc1.64001f', 1280, 720, 50), decoderOf('V_MPEGH/ISO/HEVC', 3840, 2160), decoderOf('av01.0.08M.08', 1920, 1080), decoderOf('avc1.64001f', 320, 180), decoderOf('mpeg2', 720, 576), decoderOf(undefined, 1280, 720)];
      const first = ask();
      await new Promise((done) => setTimeout(done));
      check('what decodes the picture is asked of the browser once, and not said where it is not known', [first, ask(), asked.length, asked[1]],
        [Array(6).fill(undefined), ['hardware', 'hardware', 'software', undefined, undefined, undefined], 3, 'video/mp4; codecs="hvc1.1.6.L150.90"']);
      if (had) Object.defineProperty(globalThis, 'navigator', had); else delete /** @type {any} */ (globalThis).navigator;
    }
    check('a codec has one name however it is written', ['avc1.640028', 'V_MPEG4/ISO/AVC', 'video/hevc', 'hev1.1.6.L93', 'vp09.00.10.08', 'mp4a.40.2', 'mp4a.6B', 'audio/mp4a-latm', 'audio/mpeg-L2', 'ec-3', 'A_AC3', 'Opus', 'odd', undefined].map(codecLabel),
      ['H.264', 'H.264', 'H.265', 'H.265', 'VP9', 'AAC', 'MP2', 'AAC', 'MP2', 'E-AC-3', 'AC-3', 'Opus', '', '']);
    check('a file cut to pieces says nothing, and does not throw', [await recordingFacts(new Blob([new Uint8Array(4000).fill(0x47)]), 'ts'), await recordingFacts(new Blob([new Uint8Array(40).fill(9)]), 'mp4')], [{}, {}]);
  }
  const { outgoingAccounts: going } = await import('../js/sync.js');
  check('sync: a Stalker account stays home without passwords, goes with them', [going([portal], false).length, going([portal], true).length], [0, 1]);
}

/* ----------------------------------------------- dev/listings.mjs */

check('a wrapped paragraph is one line for the store',
  unwrap('Watch your own\nsubscription.\n\n\nWHAT YOU GET\n\n• A bullet that\n  goes on.\n• Another.\n- BigTimeSam\n\n\nSEE IT\n\nA tour:\nhttps://example.com/v'),
  'Watch your own subscription.\n\nWHAT YOU GET\n\n• A bullet that goes on.\n• Another.\n- BigTimeSam\n\nSEE IT\n\nA tour: https://example.com/v');
check('a word five times is a keyword list; short words and four times are not',
  repeats('stream stream stream stream stream and and and and and IPTV IPTV IPTV IPTV'), [['stream', 5]]);
check('every listing is within the store\'s limits, and _locales is in step', checkListings(), []);
// The glossary's forms are compared without case, and Turkish İ (which
// lowercases to i and a combining dot) still holds a plain i.
// Pseudo-localisation (player.html?pseudo=1): accented, about 40 % longer,
// placeholders kept so that t() can still fill them, symbols left alone.
check('pseudo text keeps its placeholders', pseudoText('{title} starts at {time} on {channel}').match(/\{\w+\}/g), ['{title}', '{time}', '{channel}']);
check('pseudo text is accented and bracketed', /^\[Šéţţîñĝš/.test(pseudoText('Settings')) && pseudoText('Settings').endsWith(']'), true);
check('pseudo text is about 40 % longer', Math.round(pseudoText('Programme guide and catch-up from the past days').length / 47 * 10) / 10, 1.4);
check('pseudo text leaves symbols alone', pseudoText('−'), '−');
check('pseudo text has no plain ASCII letters left', /[A-Za-z]/.test(pseudoText('Continue watching').replace(/\{\w+\}/g, '')), false);
check('a glossary form holds in any case', holds('Programmübersicht öffnen', { forms: ['übersicht'] }), true);
check('Turkish İ holds the form with i', holds('İzlemeye devam et', { forms: ['izlemeye devam et'] }), true);
check('another word does not hold the term', holds('Textens utseende', { forms: ['undertext'] }), false);

/* ----------------------------------------------- dev/vendorcheck.mjs */

{
  const { parseChecksums, check: checkVendor } = await import('./vendorcheck.mjs');
  const hash = 'a'.repeat(64);
  check('a CHECKSUMS line is hash, file and version; a malformed or repeated one is said',
    parseChecksums(`# comment\n${hash}  hls.js  hls.js 1.6.5\n${hash} mpegts.js\n${hash}  hls.js  hls.js 1.6.6\n`),
    { entries: { 'hls.js': { hash, version: 'hls.js 1.6.6' } }, problems: ['vendor/CHECKSUMS line 3 is not "<sha256>  <file>  <version>"', 'vendor/CHECKSUMS lists hls.js twice'] });
  check('vendor/ is the third-party code listed in vendor/CHECKSUMS', checkVendor(), []);
}

/* ----------------------------------------------- dev/package.mjs: permissions */

{
  const { permissionProblems } = await import('./package.mjs');
  const manifest = JSON.parse(readFileSync(new URL('../firefox/manifest.json', import.meta.url), 'utf8'));
  check('the manifests\' permissions are the approved ones', [permissionProblems('firefox', manifest), permissionProblems('chrome', JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8')))], [[], []]);
  const more = structuredClone(manifest);
  more.permissions.push('tabs');
  more.optional_host_permissions = ['https://*/*'];
  more.content_security_policy.extension_pages += " 'unsafe-eval'";
  more.browser_specific_settings.gecko.data_collection_permissions.optional = ['technicalAndInteraction'];
  check('a permission without a reason, a dropped one, a looser policy and more data collection are each refused', permissionProblems('firefox', more).map((p) => p.split(',')[0]), [
    'firefox: permissions has tabs',
    'firefox: optional_host_permissions lacks http://*/*',
    `firefox: content_security_policy.extension_pages is "script-src 'self' 'wasm-unsafe-eval'; object-src 'self' 'unsafe-eval'"`,
    'firefox: data_collection_permissions.optional is not approved in dev/package.mjs',
  ]);
}

/* ----------------------------------------------- dev/package.mjs: old zips */

{
  const { zipName, compareVersions, previousZip, shelveOlderZips } = await import('./package.mjs');
  const { mkdtempSync, writeFileSync: write, mkdirSync: mkdir, readdirSync: list, rmSync: remove } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  check('a release zip\'s name gives its browser, version and kind; the first Chrome ones had no browser in it',
    ['kepuli-tv-chrome-1.6.3.zip', 'kepuli-tv-1.0.1.zip', 'kepuli-tv-firefox-1.6.3-amo-source.zip', 'kepuli-tv-firefox-1.6.3-dev.zip', 'other.zip'].map(zipName),
    [{ target: 'chrome', version: '1.6.3', kind: 'package' }, { target: 'chrome', version: '1.0.1', kind: 'package' },
      { target: 'firefox', version: '1.6.3', kind: 'amo-source' }, { target: 'firefox', version: '1.6.3', kind: 'dev' }, null]);
  check('versions compare by number, not as text', [compareVersions('1.10.0', '1.9.9') > 0, compareVersions('1.6', '1.6.0'), compareVersions('1.2.5', '1.2.6') < 0], [true, 0, true]);
  const root = mkdtempSync(join(tmpdir(), 'kepuli-zips-'));
  const releases = join(root, 'dist', 'releases');
  try {
    mkdir(releases, { recursive: true });
    for (const f of ['kepuli-tv-chrome-1.6.3.zip', 'kepuli-tv-firefox-1.6.3.zip', 'kepuli-tv-firefox-1.6.3-amo-source.zip', 'kepuli-tv-chrome-1.6.2.zip',
      'kepuli-tv-firefox-1.6.2-amo-source.zip', 'kepuli-tv-1.0.1.zip', 'kepuli-tv-chrome-1.7.0.zip', 'notes.txt']) write(join(root, f), f);
    for (const f of ['kepuli-tv-chrome-1.10.0.zip', 'kepuli-tv-chrome-1.5.3.zip', 'kepuli-tv-1.0.1.zip']) write(join(releases, f), 'already here');
    check('the previous package is the newest older one, wherever it is, and never an AMO source or a newer one',
      [previousZip('chrome', '1.6.3', [root, releases]), previousZip('firefox', '1.6.3', [root, releases]), previousZip('chrome', '1.6.2', [root, releases])]
        .map((p) => p && p.slice(root.length + 1)), ['kepuli-tv-chrome-1.6.2.zip', undefined, 'dist/releases/kepuli-tv-chrome-1.5.3.zip']);
    const shelved = shelveOlderZips('1.6.3', root, releases);
    check('older zips move into dist/releases/; the current, newer ones, other files and a name already taken stay',
      [shelved, list(root).filter((f) => f.endsWith('.zip') || f.endsWith('.txt')).sort(), list(releases).sort()],
      [{ moved: ['kepuli-tv-chrome-1.6.2.zip', 'kepuli-tv-firefox-1.6.2-amo-source.zip'], kept: ['kepuli-tv-1.0.1.zip'] },
        ['kepuli-tv-1.0.1.zip', 'kepuli-tv-chrome-1.6.3.zip', 'kepuli-tv-chrome-1.7.0.zip', 'kepuli-tv-firefox-1.6.3-amo-source.zip', 'kepuli-tv-firefox-1.6.3.zip', 'notes.txt'],
        ['kepuli-tv-1.0.1.zip', 'kepuli-tv-chrome-1.10.0.zip', 'kepuli-tv-chrome-1.5.3.zip', 'kepuli-tv-chrome-1.6.2.zip', 'kepuli-tv-firefox-1.6.2-amo-source.zip']]);
  } finally {
    remove(root, { recursive: true, force: true });
  }
}

/* ----------------------------------------------- dev/releasenotes.mjs */

{
  const { sectionOf, draft } = await import('./releasenotes.mjs');
  check('a commit goes where most of its runtime files are; moved code, tests and tooling go to development', [
    sectionOf({ subject: 'A double click goes full screen', files: ['js/playback.js', 'js/playercontrols.js', 'js/app.js', 'dev/playcheck.mjs'] }),
    sectionOf({ subject: 'Choose categories like Choose countries', files: ['js/app.js', 'css/player.css', 'js/AGENTS.md'] }),
    sectionOf({ subject: 'The recording UI out of app.js into js/recordingsui.js', files: ['js/app.js', 'js/recordingsui.js'] }),
    sectionOf({ subject: 'CI on every push', files: ['.github/workflows/ci.yml'] }),
    sectionOf({ subject: 'Both stores\' screenshots retaken', files: ['brand/screenshots/1.png', 'store/listings/en.txt', 'dev/store-screenshots.mjs'] }),
    sectionOf({ subject: 'A compact README', files: ['README.md', 'docs/user-guide.md', 'docs/index.html', 'dev/site.mjs'] }),
    sectionOf({ subject: 'Ready to release? in one command', files: ['dev/release.mjs', 'AGENTS.md'] }),
  ], ['Player', 'Everything else in the player', 'Development (usually left out)', 'Development (usually left out)', 'Store pages and the website', 'Documentation', 'Development (usually left out)']);
  check('the draft has the summary, the sections in order, oldest first, and the three packages; release commits are left out',
    draft([{ subject: 'Release 1.6.3: tidier', files: ['manifest.json'] }, { subject: 'Subtitles stay in step', files: ['js/subs.js'] },
      { subject: 'The guide scrolls to now.', files: ['js/guide.js'] }, { subject: 'Seeking is quicker', files: ['js/playback.js'] }], '1.7.0').split('\n'),
    ['One sentence on what this release is about, for users.', '', '### Player', '', '- Seeking is quicker.', '- Subtitles stay in step.', '',
      '### Guide', '', '- The guide scrolls to now.', '', '### Packages', '', '- `kepuli-tv-chrome-1.7.0.zip` — Chrome',
      '- `kepuli-tv-firefox-1.7.0.zip` — Firefox', '- `kepuli-tv-firefox-1.7.0-amo-source.zip` — the source archive for AMO review', '']);
}

/* ----------------------------------------------- mp4.js: ManagedMediaSource */

{
  // The iPhone's WebKit (Orion) has only ManagedMediaSource: with MediaSource
  // asked for alone, every MKV film there "could not be decoded".
  const { mse, newMediaSource, attachMediaSource } = await import('../js/mp4.js');
  const { supports } = await import('../js/audio.js');
  const plain = globalThis.MediaSource;
  class Managed { static isTypeSupported(type) { return /avc1/.test(type); } }
  try {
    delete globalThis.MediaSource;
    globalThis.ManagedMediaSource = Managed;
    check('ManagedMediaSource stands in where MediaSource is missing', mse() === Managed, true);
    check('a codec is asked of ManagedMediaSource', supports('video/mp4; codecs="avc1.640028"'), true);
    const video = { disableRemotePlayback: false };
    const made = newMediaSource(/** @type {any} */ (video));
    check('a ManagedMediaSource is made with remote playback off, or it never opens',
      [made instanceof Managed, video.disableRemotePlayback], [true, true]);
    // Given by object URL the iPhone did not play the film.
    check('a ManagedMediaSource goes in as srcObject, with no URL to revoke',
      [attachMediaSource(/** @type {any} */ (video), made), /** @type {any} */ (video).srcObject === made], [null, true]);
  } finally {
    globalThis.MediaSource = plain;
    delete globalThis.ManagedMediaSource;
  }
  check('MediaSource itself where there is one', mse() === plain, true);
}

/* ----------------------------------------------- probe.js: reading in pieces */

{
  // Orion on the iPhone answers an extension's fetch() only once all of it
  // has come, so "bytes=0-" of an episode never began: the open-ended read
  // is asked for as bounded pieces, one at a time.
  const { fetchRange, FIRST_PIECE } = await import('../js/probe.js');
  const file = new Uint8Array(3 * FIRST_PIECE + 12345).map((_, i) => (i * 7) & 255);
  const asked = [];
  let open = 0, most = 0;
  const plainFetch = globalThis.fetch;
  const plain = globalThis.MediaSource;
  globalThis.fetch = async (_url, { headers }) => {
    const [, a, b] = /bytes=(\d+)-(\d*)/.exec(headers.Range);
    asked.push(headers.Range);
    open++; most = Math.max(most, open);
    await new Promise((r) => setTimeout(r, 5));
    open--;
    const from = Number(a), to = b ? Math.min(Number(b), file.length - 1) : file.length - 1;
    return new Response(file.slice(from, to + 1), { status: 206, headers: { 'content-range': `bytes ${from}-${to}/${file.length}` } });
  };
  try {
    delete globalThis.MediaSource;
    globalThis.ManagedMediaSource = class {};
    const res = await fetchRange('http://p/film.mkv', new AbortController(), 1000, null, () => {});
    const got = new Uint8Array(await res.arrayBuffer());
    check('read in pieces: the bytes from 1000 to the end, in order', [got.length, got.every((v, i) => v === file[i + 1000])], [file.length - 1000, true]);
    check('read in pieces: every request bounded, and never two at once',
      [asked.every((r) => /bytes=\d+-\d+$/.test(r)), most, asked[0], res.headers.get('content-length')],
      [true, 1, `bytes=1000-${1000 + FIRST_PIECE - 1}`, String(file.length - 1000)]);
    delete globalThis.ManagedMediaSource;
    globalThis.MediaSource = plain;
    asked.length = 0;
    await fetchRange('http://p/film.mkv', new AbortController(), 0, null, () => {});
    check('one open-ended request where MediaSource is there', asked, ['bytes=0-']);
  } finally {
    globalThis.fetch = plainFetch;
    globalThis.MediaSource = plain;
    delete globalThis.ManagedMediaSource;
  }
}

/* ----------------------------------------------- background.js: the click */

{
  // Orion on the iPhone has no runtime.getContexts and no windows: the click
  // on the icon threw before the player was opened, and nothing happened.
  const { runInNewContext } = await import('node:vm');
  const source = (await import('node:fs')).readFileSync(new URL('../background.js', import.meta.url), 'utf8');
  const click = async (runtime, windows) => {
    const created = [];
    let onClick;
    const event = () => ({ addListener() {} });
    const chrome = {
      runtime: { getURL: (path) => `ext://id/${path}`, getManifest: () => ({ version: '0' }), onInstalled: event(), onMessage: event(), ...runtime },
      permissions: {},
      action: { onClicked: { addListener(f) { onClick = f; } } },
      tabs: { create: async (tab) => created.push(tab.url), update: async () => created.push('focused') },
      storage: { local: { get: async () => ({}) }, onChanged: event() },
      ...(windows ? { windows } : {}),
    };
    runInNewContext(source, { chrome, navigator: { language: 'en' }, URL });
    await onClick();
    return created;
  };
  check('the icon opens the player where getContexts and windows are missing (Orion)', await click({}, null), ['ext://id/player.html']);
  check('the icon brings the open player forward where it can find it',
    await click({ getContexts: async () => [{ documentUrl: 'ext://id/player.html#/live', tabId: 1, windowId: 1 }], onUpdateAvailable: { addListener() {} }, onStartup: { addListener() {} } },
      { update: async () => {} }), ['focused']);

  // The uninstall form is told the browser. Orion names itself Chrome on a
  // Mac and its pages are chrome-extension:// ones; the form said "chrome".
  const formEngine = async (base, globals = {}) => {
    const installed = [];
    let address = '';
    const event = () => ({ addListener() {} });
    const chrome = {
      runtime: {
        getURL: (path) => `${base}${path}`, getManifest: () => ({ version: '1' }),
        onInstalled: { addListener(f) { installed.push(f); } },
        setUninstallURL: async (url) => { address = url; },
        onMessage: event(),
      },
      permissions: {},
      action: { onClicked: event() },
      tabs: { create: async () => {} },
      storage: { local: { get: async () => ({}), remove: async () => {} }, onChanged: event() },
    };
    runInNewContext(source, { chrome, navigator: { language: 'en' }, URL, ...globals });
    for (const f of installed) await f();
    await new Promise((resolve) => setTimeout(resolve, 0));
    return decodeURIComponent(address).split(' · ')[1];
  };
  check('the uninstall form names Chrome', await formEngine('chrome-extension://id/'), 'chrome');
  check('the uninstall form names Firefox', await formEngine('moz-extension://id/'), 'firefox');
  check('the uninstall form names the iPhone\'s WebKit (Orion)',
    await formEngine('chrome-extension://id/', { ManagedMediaSource: class {} }), 'webkit');

  // A reminder and a planned recording fall due with no player open: both
  // used to wait for the next player, which said nothing of a programme
  // that had ended and marked the recording missed.
  const due = async ({ stored, open = false, notifications = true }) => {
    const done = { tabs: [], notices: [], alarms: {} };
    let onAlarm; let onClicked;
    const event = () => ({ addListener() {} });
    const chrome = {
      runtime: {
        getURL: (path) => `ext://id/${path}`, getManifest: () => ({ version: '0' }), onInstalled: event(), onMessage: event(),
        getContexts: async () => (open ? [{ documentUrl: 'ext://id/player.html#/live', tabId: 1, windowId: 1 }] : []),
      },
      permissions: {},
      action: { onClicked: event() },
      tabs: { create: async (tab) => done.tabs.push(tab), update: async () => done.tabs.push('focused') },
      alarms: {
        onAlarm: { addListener(f) { onAlarm = f; } },
        create: async (name, { when }) => { done.alarms[name] = when; },
        clear: async (name) => { delete done.alarms[name]; },
      },
      ...(notifications ? { notifications: {
        create: async (id, options) => done.notices.push([options.title, options.message]),
        clear() {},
        onClicked: { addListener(f) { onClicked = f; } },
      } } : {}),
      storage: {
        local: {
          get: async (keys) => (keys === null ? stored : Object.fromEntries([keys].flat().filter((k) => k in stored).map((k) => [k, stored[k]]))),
          set: async (values) => { Object.assign(stored, values); },
        },
        onChanged: event(),
      },
    };
    runInNewContext(source, { chrome, navigator: { language: 'en', locks: { request: (name, task) => task() } }, URL, console });
    for (const key of Object.keys(stored)) await onAlarm({ name: key });
    if (onClicked && Object.keys(stored.reminderNotices || {}).length) {
      await onClicked(Object.keys(stored.reminderNotices)[0]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return { ...done, stored };
  };
  const now = Date.now();
  const channel = { id: '7', n: 'Kanava 7' };
  const soon = { channel, title: 'Uutiset', start: now + 30e3, stop: now + 1800e3 };
  const later = { channel, title: 'Sää', start: now + 3600e3, stop: now + 5400e3 };
  const said = await due({ stored: { 'reminders:acc': [soon, later] } });
  check('a due reminder is said as a notification with no player open, and the next one armed',
    [said.notices, said.stored['reminders:acc'].map((r) => r.title), said.alarms['reminders:acc']],
    [[['Uutiset', 'Kanava 7']], ['Sää'], later.start - 60e3]);
  check('its click opens the player and leaves the channel to play',
    [said.tabs.map((tab) => tab.url), said.stored.watchAsked.channel.id, said.stored.watchAsked.account], [['ext://id/player.html'], '7', 'acc']);
  const kept = await due({ stored: { 'reminders:acc': [soon] }, notifications: false });
  check('without the permission the reminder stays for the next player', [kept.notices, kept.stored['reminders:acc'].length, kept.tabs], [[], 1, []]);
  const shown = await due({ stored: { 'reminders:acc': [soon] }, open: true });
  check('an open player says its own reminders', [shown.notices, shown.stored['reminders:acc'].length], [[], 1]);
  const plan = { id: 'r1', state: 'planned', start: now - 1000, stop: now + 1800e3 };
  const recorded = await due({ stored: { recordings: [plan, { ...plan, id: 'r2', start: now + 7200e3, stop: now + 9000e3 }] } });
  check('a planned recording that falls due opens the player behind the tab in view, and the next plan is armed',
    [recorded.tabs, recorded.alarms.recordings], [[{ url: 'ext://id/player.html', active: false }], now + 7200e3]);
  check('a plan whose programme has ended opens nothing',
    (await due({ stored: { recordings: [{ ...plan, stop: now - 500 }] } })).tabs, []);
  check('nor does one with a player open', (await due({ stored: { recordings: [plan] }, open: true })).tabs, []);
  check('a player opened with a query in its address is the open player too',
    await click({ getContexts: async () => [{ documentUrl: 'ext://id/player.html?testnow=1#/live', tabId: 1, windowId: 1 }], onUpdateAvailable: { addListener() {} }, onStartup: { addListener() {} } },
      { update: async () => {} }), ['focused']);
}

/* ------------------------------------- firefox/manifest.json: Orion finds it */

{
  // Orion on the iPhone searches AMO as Firefox 130 (app=firefox&appversion=
  // 130.0, measured 2026-11-09), and AMO leaves out an add-on whose minimum
  // is above that: at 140 its store found nothing by the name.
  const gecko = JSON.parse((await import('node:fs')).readFileSync(new URL('../firefox/manifest.json', import.meta.url), 'utf8'))
    .browser_specific_settings.gecko;
  check('the Firefox minimum is no higher than the version Orion asks AMO as', parseFloat(gecko.strict_min_version) <= 130, true);
}

/* ------------------------------ format.js: the hour's leading zero */

{
  // "00.20–00.45" in a Finnish guide: the hour was two digits in every
  // language, where Finnish itself writes 0.20.
  const { setLocale, clock } = await import('../js/format.js');
  const at = new Date(2026, 0, 5, 0, 20).getTime();
  const shown = (tag, options) => { setLocale(tag, options); return clock(at); };
  check('the hour has no leading zero where the language writes none, and keeps it where it does',
    [shown('fi'), shown('cs'), shown('de'), shown('en-GB'), shown('sv')], ['0.20', '0:20', '00:20', '00:20', '00:20']);
  check('the 12-hour clock is as it was', shown('en-US', { hourCycle: 'h12' }).replace(/\s/g, ' '), '12:20 AM');
  setLocale();
}

/* ------------------------------ format.js: same() */

{
  const { same } = await import('../js/format.js');
  check('a list with its objects\' keys in another order is the same', same([{ n: 'A', id: '1', addedAt: 5 }], [{ addedAt: 5, id: '1', n: 'A' }]), true);
  check('nested objects too', same({ a: { y: 1, x: [{ q: 1, p: 2 }] } }, { a: { x: [{ p: 2, q: 1 }], y: 1 } }), true);
  check('another value is not the same', same([{ id: '1' }], [{ id: '2' }]), false);
  check('another order of a list is not the same', same([1, 2], [2, 1]), false);
}

/* ------------------------------ external.js: VLC on the iPhone */

check('VLC for iOS is handed the stream address, encoded whole',
  vlcIosLink({ url: 'http://tv.example:8080/live/u/p/1.ts?token=a&b=c' }),
  'vlc-x-callback://x-callback-url/stream?url=http%3A%2F%2Ftv.example%3A8080%2Flive%2Fu%2Fp%2F1.ts%3Ftoken%3Da%26b%3Dc');

/* ------------------------------ liveloader.js: a live channel over cuts */

{
  // Packets: a sync byte, a PID and a counter, then the payload, so that
  // each one is told apart.
  const packet = (n, pid = 0x100) => { const p = new Uint8Array(188).fill(n & 0xff); p[0] = 0x47; p[1] = pid >> 8; p[2] = pid & 0xff; p[3] = 0x10 | (n & 15); p[8] = n & 0xff; return p; };
  const join = (...parts) => { const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
  const run = (from, to) => join(...Array.from({ length: to - from }, (_, i) => packet(from + i)));
  check('a stream is read from its first packet boundary', syncOffset(join(new Uint8Array([1, 2, 0x47, 9, 9]), run(0, 3))), 5);
  check('no boundary in a stray answer', syncOffset(new Uint8Array(600).fill(7)), -1);
  check('a channel that answers with an MP4 file is known by its first box', isFile(new Uint8Array([0, 0, 0, 32, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])), true);
  check('a packet of a stream is no file', isFile(run(0, 1)), false);
  check('the burst of a new connection is read from after what was had', afterTail(run(0, 40), run(22, 30)), 30 * 188);
  check('a new connection that starts at the present is not cut', afterTail(run(50, 60), run(22, 30)), -1);

  // The loader itself, against a server that cuts after each answer and
  // starts the next with a burst of what it sent last.
  const chunks = [run(0, 30), join(run(20, 30), run(30, 45)), join(run(40, 45), run(45, 60))];
  let calls = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    const body = chunks[calls++];
    if (!body) return new Response(null, { status: 503 });
    return new Response(new ReadableStream({ start(c) { c.enqueue(body.slice(0, 1000)); c.enqueue(body.slice(1000)); c.close(); } }), { status: 200 });
  };
  const got = [];
  const loader = new ReconnectingLiveLoader({ getConfig: (url) => ({ url, headers: {} }) }, {});
  loader.onDataArrival = (chunk) => got.push(new Uint8Array(chunk));
  let failed = null;
  loader.onError = (type) => { failed = type; };
  loader.open({ url: 'http://tv.example/live/u/p/1.ts' }, { from: 0, to: -1 });
  for (let i = 0; i < 200 && calls < 4; i++) await new Promise((r) => setTimeout(r, 20));
  await new Promise((r) => setTimeout(r, 50));
  loader.abort();
  globalThis.fetch = realFetch;
  const all = join(...got);
  const counters = Array.from({ length: all.length / 188 }, (_, i) => all[i * 188 + 8]);
  check('three cut connections make one unbroken stream, the bursts left out', counters.join(), Array.from({ length: 60 }, (_, i) => i).join());
  check('the loader asked again after each cut', loader.reconnects >= 2, true);
  check('nothing was reported as a failure while the stream came back', failed, null);

  // A file of transport stream in place of the broadcast: its end is no
  // cut to ask again after. Said by its length at once, and without one
  // by the same bytes coming twice more.
  for (const [what, headers, asks] of [['with its length', { 'content-length': String(30 * 188) }, 1], ['without a length', {}, 3]]) {
    let asked = 0;
    globalThis.fetch = async () => { asked++; return new Response(new ReadableStream({ start(c) { c.enqueue(run(0, 30)); c.close(); } }), { status: 200, headers }); };
    const file = new ReconnectingLiveLoader({ getConfig: (url) => ({ url, headers: {} }) }, {});
    let bytes = 0, error = null;
    file.onDataArrival = (chunk) => { bytes += chunk.byteLength; };
    file.onError = (type) => { error = type; };
    file.open({ url: 'http://tv.example/live/u/p/2.ts' }, { from: 0, to: -1 });
    for (let i = 0; i < 300 && !error; i++) await new Promise((r) => setTimeout(r, 20));
    await new Promise((r) => setTimeout(r, 100));
    file.abort();
    globalThis.fetch = realFetch;
    check(`a file ${what} is said as one at its end, handed on once and not asked for without an end`, [error, bytes, asked], [FILE_ANSWER, 30 * 188, asks]);
  }
}

/* --------- tsdemux.js, compress.js: a recording's stream taken apart */
{
  const { TsDemuxer, FrameSplitter, pictureInfo, nalUnits, lengthPrefixed } = await import('../js/tsdemux.js');
  const { encoderCodec, targetBitrate } = await import('../js/compress.js');
  const { initSegment } = await import('../js/mp4.js');
  const hex = (text) => new Uint8Array(text.match(/../g).map((x) => parseInt(x, 16)));
  // A transport stream made here: its tables, a picture stream and a sound stream.
  const counters = {};
  const packets = (pid, payload, { start = true } = {}) => {
    const out = [];
    for (let at = 0; at < payload.length || !out.length; at += 184) {
      const piece = payload.subarray(at, at + 184);
      const p = new Uint8Array(188).fill(0xff);
      counters[pid] = ((counters[pid] ?? -1) + 1) & 15;
      p[0] = 0x47; p[1] = (start && at === 0 ? 0x40 : 0) | (pid >> 8); p[2] = pid & 0xff;
      if (piece.length === 184) { p[3] = 0x10 | counters[pid]; p.set(piece, 4); }
      else { p[3] = 0x30 | counters[pid]; p[4] = 183 - piece.length; if (p[4]) p[5] = 0; p.set(piece, 188 - piece.length); }
      out.push(p);
    }
    return out;
  };
  const section = (body) => new Uint8Array([0, ...body, 0, 0, 0, 0]);    // pointer, the section, a checksum nobody reads
  const pat = section([0, 0xb0, 13, 0, 1, 0xc1, 0, 0, 0, 1, 0xe0 | 0x10, 0x00]);
  const streams = [0x1b, 0xe1, 0x00, 0xf0, 0, 0x0f, 0xe1, 0x01, 0xf0, 6, 0x0a, 4, 0x66, 0x69, 0x6e, 0, 0x06, 0xe1, 0x02, 0xf0, 2, 0x6a, 0, 0x06, 0xe1, 0x03, 0xf0, 2, 0x59, 0];
  const pmt = section([2, 0xb0, 9 + streams.length + 4, 0, 1, 0xc1, 0, 0, 0xe1, 0x00, 0xf0, 0, ...streams]);
  const stampAt = (t, mark) => [mark | ((Math.floor(t / 2 ** 30) & 7) << 1) | 1, (t >> 22) & 0xff, ((t >> 14) & 0xfe) | 1, (t >> 7) & 0xff, ((t << 1) & 0xfe) | 1];
  const pes = (id, pts, dts, data) => new Uint8Array([0, 0, 1, id, 0, 0, 0x80, dts === null ? 0x80 : 0xc0, dts === null ? 5 : 10, ...stampAt(pts, dts === null ? 0x21 : 0x31), ...(dts === null ? [] : stampAt(dts, 0x11)), ...data]);
  const sps = '67640028acd940780227e5c044000003000400000300c83c60c658';
  const picture = hex(`00000001${sps}0000000168ebe3cb22c0000001658884${'ab'.repeat(300)}`);
  const adts = (fill) => [0xff, 0xf1, 0x4c, 0x80, 0x02, 0x1f, 0xfc, ...new Array(9).fill(fill)];   // AAC-LC, 48 kHz, stereo, 16 bytes
  const big = 2 ** 32 + 5000;                                // a time beyond 32 bits
  const stream = new Uint8Array([
    ...packets(0, pat), ...packets(0x1000, pmt),
    ...packets(0x100, pes(0xe0, big + 3600, big, picture)),
    ...packets(0x101, pes(0xc0, big, null, [...adts(1), ...adts(2).slice(0, 10)])),
    ...packets(0x101, pes(0xc0, big + 1920, null, [...adts(2).slice(10), ...adts(3)])),
    ...packets(0x100, pes(0xe0, big + 5400, big + 1800, hex('000000014199aa'))),
  ].flatMap((p) => [...p]));
  // Fed in pieces cut at an odd place: nothing depends on where a part ends.
  const demux = new TsDemuxer();
  const units = [...demux.push(stream.subarray(0, 333)), ...demux.push(stream.subarray(333, 1000)), ...demux.push(stream.subarray(1000)), ...demux.flush()];
  check('a transport stream\'s table names its picture and its sound, the language of one and AC-3 by its descriptor; subtitles are not tracks',
    demux.tracks, [{ pid: 0x100, kind: 'video', codec: 'h264', language: '' }, { pid: 0x101, kind: 'audio', codec: 'aac', language: 'fin' }, { pid: 0x102, kind: 'audio', codec: 'ac3', language: '' }]);
  check('each stream\'s pieces come whole with their times, 33 bits of them, however the bytes were cut',
    units.map((u) => [u.pid, u.pts - big, u.dts - big, u.data.length, u.gap]),
    // In the order they were completed: a piece ends where its stream's next one begins.
    [[0x101, 0, 0, 26, false], [0x100, 3600, 0, picture.length, false], [0x100, 5400, 1800, 7, false], [0x101, 1920, 1920, 22, false]]);
  const lost = new TsDemuxer();
  const three = packets(0x100, pes(0xe0, 9000, 9000, new Uint8Array(500).fill(7)));
  const after = [...lost.push(new Uint8Array([...packets(0, pat), ...packets(0x1000, pmt), three[0], three[2], ...packets(0x100, pes(0xe0, 12600, 12600, [1, 2, 3]))].flatMap((p) => [...p]))), ...lost.flush()];
  check('a piece with a packet lost out of it is dropped, and the next says something is missing', after.map((u) => [u.pts, u.data.length, u.gap]), [[12600, 3, true]]);
  // The lost packet may be a piece's last, with the next piece starting whole: the cut one went to the decoder before this.
  const cut = new TsDemuxer();
  const tables = [...packets(0, pat), ...packets(0x1000, pmt)];
  const before = packets(0x100, pes(0xe0, 14400, 14400, [5, 5]));
  const whole = packets(0x100, pes(0xe0, 16200, 16200, new Uint8Array(500).fill(9)));
  const next = packets(0x100, pes(0xe0, 18000, 18000, [1, 2, 3]));
  const pieces = [...cut.push(new Uint8Array([...tables, ...before, whole[0], whole[1], ...next].flatMap((p) => [...p]))), ...cut.flush()];
  check('a piece whose last packet was lost is dropped though the next one starts whole', pieces.map((u) => [u.pts, u.data.length, u.gap]), [[14400, 2, false], [18000, 3, true]]);

  // The sound's place in a compressed recording (Compressor.frames): each
  // frame is laid in once. A break in the broadcast is seen in the picture
  // a moment after its sound has begun, and a compressing gone on with
  // reads again what it had read: the frames from before what is written
  // were laid in a second time, a fifth of a second of sound over itself.
  {
    const { Compressor } = await import('../js/compress.js');
    const comp = new Compressor({ format: 'h264', quality: 'medium', io: {} });
    comp.shift = 0;
    const track = { pid: 0x101, kind: 'audio', codec: 'aac', language: '' };
    // A frame is 1024 samples at 48 kHz: 1920 of the stream's ticks.
    const sound = (first, count) => ({ pid: 0x101, pts: first * 1920, dts: null, gap: false,
      data: new Uint8Array(Array.from({ length: count }, (_, i) => adts(first + i)).flat()) });
    comp.frames(sound(0, 5), track);
    comp.frames(sound(3, 4), track);       // frames 3 and 4 again, then 5 and 6
    const laid = () => comp.sound.get(0x101).samples.map((x) => [x.dts / 1024, x.data[x.data.length - 1]]);
    check('sound that comes again is laid in once: frames 0 to 6, each its own', laid(), [0, 1, 2, 3, 4, 5, 6].map((n) => [n, n]));
    comp.frames(sound(60, 2), track);      // a hole of over a second: the count goes over it
    check('and a hole in the sound is left a hole', laid().slice(7), [[60, 60], [61, 61]]);
  }

  // The Android apps' borrowed encoder (js/appcodec.js): a piece of the picture as an MP4 for the app.
  {
    const { videoPiece, lend, lent } = await import('../js/appcodec.js');
    const { compressFormats } = await import('../js/compress.js');
    const sets = '0000000167640028acd94078044fde0220000003002000000643e2c5b2c000000001' + '68ebe3cb22c0' + '00000001';
    const key = hex(sets + '658880'), other = hex('00000001419a00');
    // In the stream's order: the key picture, one shown before it (the piece before has it), one shown after.
    const run = [{ pts: 7200, dts: 3600, data: key, key: true }, { pts: 3600, dts: 7200, data: other, key: false }, { pts: 10800, dts: 10800, data: other, key: false }];
    const piece = videoPiece(run, { width: 1920, height: 1080 }, 97200);
    const at = piece ? new TextDecoder('latin1').decode(piece.bytes).indexOf('trun') : -1;
    const view = piece ? new DataView(piece.bytes.buffer, piece.bytes.byteOffset) : null;
    check('a piece for the app\'s encoder leaves out what is shown before its key picture, and says how long its stretch is',
      [piece?.length, view?.getUint32(at + 8), new TextDecoder('latin1').decode(piece?.bytes.subarray(4, 8))], [90000, 2, 'ftyp']);
    check('a piece that ends the stream is all its own, and one whose first picture has no parameter sets is not made',
      [videoPiece(run, { width: 1920, height: 1080 }, null)?.length, videoPiece([{ pts: 0, dts: 0, data: other, key: false }], { width: 1920, height: 1080 }, null)], [null, null]);
    lend({ port: 4711, token: 'word', formats: ['h264', 'hevc', 'vp9'] });
    const withApp = [lent()?.port, await compressFormats()];
    lend(null);
    check('with the app\'s encoder the formats are the device\'s, of those the page can ask for', [...withApp, lent()], [4711, ['h264', 'hevc'], null]);
  }

  check('a picture\'s parameters say where a decoder can start, the codec, the depth and whether it is sent as fields',
    [pictureInfo(picture, 'h264'), pictureInfo(hex('0000000167640028acd94078044fde0220000003002000000643e2c5b2c00000000165'), 'h264').interlaced, pictureInfo(hex('000000014199aa'), 'h264')],
    [{ key: true, codec: 'avc1.640028', depth: 8, interlaced: false, width: 1920, height: 1080, frame: 0, field: 0 }, true, { key: false }]);
  {
    // Two fields of a real interlaced channel's picture, an access unit each, and the next picture's first.
    const seq = {};
    const sps = '2764001eac34c402d091609c20a0a0a800000300080000030194a0';
    const read = [`00000001${sps}0000000121bbaed85094225f`, '0000000121eebf62e4575e36', '0000000121abb2d66914544c'].map((x) => pictureInfo(hex(x), 'h264', seq));
    check('a picture sent as two fields says which field each unit is and the number the two share',
      read.map((i) => [i.key, i.field, i.frame, i.interlaced ?? null]), [[true, 1, 235, true], [false, 2, 235, null], [false, 1, 236, null]]);
    const { combScore } = await import('../js/compress.js');
    // Eight lines of twenty bytes: smooth downwards, and the same with every other line taken from elsewhere.
    const lines = (of) => new Uint8Array(Array.from({ length: 8 }, (_, y) => new Array(20).fill(of(y))).flat());
    const whole = combScore(lines((y) => 10 * y), 0, 20, 20, 8, 1), combed = combScore(lines((y) => (y % 2 ? 200 : 10 * y)), 0, 20, 20, 8, 1);
    // The same in red, green and blue, with a colour that changes every two lines as a picture's does: its light is what counts.
    const rgb = (of, tint) => new Uint8Array(Array.from({ length: 8 }, (_, y) => Array.from({ length: 5 }, () => [of(y) + tint(y), of(y) - tint(y) / 2, of(y) + tint(y), 255]).flat()).flat());
    const tint = (y) => (y >> 1) % 2 ? 40 : 0;
    const wholeRgb = combScore(rgb((y) => 60 + 10 * y, tint), 0, 20, 20, 8, 4, 2), combedRgb = combScore(rgb((y) => (y % 2 ? 200 : 60 + 10 * y), tint), 0, 20, 20, 8, 4, 2);
    check('lines most like their neighbours are a whole picture, lines most like the next but one a comb, in a plane of light and in red, green and blue',
      [whole < 0.8, combed > 1, wholeRgb < 0.8, combedRgb > 1], [true, true, true, true]);
  }
  check('an HEVC picture\'s codec string and depth are read from its parameters',
    pictureInfo(hex('00000001420101022000000300900000030000030099a001e020021c4db15e491b61244a88b68f4b996b0a4cbb7a73b016a12241228000000300800000190400000001260101'), 'hevc'),
    { key: true, codec: 'hvc1.2.4.L153.B0', depth: 10, interlaced: false, width: 3840, height: 2160 });
  const nals = nalUnits(picture);
  check('an access unit is cut at its start codes and laid out behind lengths for MP4',
    [nals.map((n) => n[0] & 31), [...lengthPrefixed(nals.slice(1, 2))]], [[7, 8, 5], [0, 0, 0, 6, 0x68, 0xeb, 0xe3, 0xcb, 0x22, 0xc0]]);

  const split = new FrameSplitter('aac');
  const frames = units.filter((u) => u.pid === 0x101).flatMap((u) => split.push(u.data));
  check('sound frames are cut whole though one lies across two pieces, without their headers, with what MP4 says of them',
    [frames.map((f) => [f.data.length, f.data[0]]), frames[0].head.rate, frames[0].head.channels, frames[0].head.samples, [...frames[0].head.priv]],
    [[[9, 1], [9, 2], [9, 3]], 48000, 2, 1024, [0x11, 0x90]]);
  const ac3 = new FrameSplitter('ac3').push(new Uint8Array([0x0b, 0x77, 0, 0, 0x14, 0x40, 0x40, ...new Array(768 - 7).fill(0), 0x0b, 0x77, 0, 0, 0x14, 0x40, 0x40, 0]));
  check('an AC-3 frame\'s length, rate and channels come from its header, and the next one waits for its end',
    [ac3.length, ac3[0].data.length, ac3[0].head.rate, ac3[0].head.channels, ac3[0].head.samples, [...ac3[0].head.priv]], [1, 768, 48000, 2, 1536, [0x10, 0x11, 0x40]]);

  check('the encoder\'s level follows the picture\'s size and rate, its profile the depth; H.264 has no 10 bits',
    [encoderCodec('h264', 1280, 720, 25), encoderCodec('h264', 1920, 1080, 50), encoderCodec('hevc', 3840, 2160, 50, 10), encoderCodec('vp9', 1920, 1080, 25), encoderCodec('av1', 1920, 1080, 50, 10), encoderCodec('h264', 1920, 1080, 25, 10)],
    ['avc1.64001f', 'avc1.64002a', 'hvc1.2.4.L153.B0', 'vp09.00.40.08', 'av01.0.09M.10', null]);
  check('the bit rate is the quality\'s own, less for a newer codec, and never more than its share of a source sent thin',
    [targetBitrate('h264', 'medium', 1920, 1080, 25), targetBitrate('hevc', 'medium', 1920, 1080, 25), targetBitrate('h264', 'medium', 1920, 1080, 25, 2.4e6), targetBitrate('h264', 'low', 1920, 1080, 25) < targetBitrate('h264', 'high', 1920, 1080, 25)],
    [2600000, 1690000, 1440000, true]);

  {
    // The picture and the sound of a moment in one fragment: each run's
    // offset leads to its own first byte.
    const { fragment, mediaSegment } = await import('../js/mp4.js');
    const sample = (bytes, dts) => ({ data: new Uint8Array(bytes), dts, cts: 0, duration: 10, keyframe: true });
    const both = fragment(7, [{ trackId: 1, samples: [sample([1, 2, 3], 0), sample([4], 10)] }, { trackId: 2, samples: [sample([9, 8], 480)] }]);
    const names = new TextDecoder('latin1').decode(both);
    const view = new DataView(both.buffer);
    const firsts = [...names.matchAll(/trun/g)].map((m) => both[view.getUint32(m.index + 4 + 8)]);
    const one = mediaSegment(7, 1, [sample([1, 2, 3], 0)]);
    check('a fragment of two tracks points each run at its own data, and a fragment of one is as it was',
      [firsts, (names.match(/traf/g) || []).length, (names.match(/mdat/g) || []).length, one[new DataView(one.buffer).getUint32(new TextDecoder('latin1').decode(one).indexOf('trun') + 12)]],
      [[1, 9], 2, 1, 1]);
  }
  const init = initSegment([
    { id: 1, kind: 'video', timescale: 90000, codec: 'vp9', priv: new Uint8Array(8), width: 1280, height: 720, colour: [9, 16, 9, 0] },
    { id: 2, kind: 'audio', timescale: 48000, codec: 'ac3', priv: ac3[0].head.priv, channels: 2, rate: 48000, language: 'fin' },
    { id: 3, kind: 'audio', timescale: 48000, codec: 'mp2', priv: new Uint8Array(0), channels: 2, rate: 48000 },
  ]);
  const text = new TextDecoder('latin1').decode(init);
  const languages = [...text.matchAll(/mdhd/g)].map((m) => (init[m.index + 24] << 8) | init[m.index + 25]);
  check('an MP4 header holds VP9 with its colours, AC-3 and MPEG audio, and each track\'s language',
    [['vp09', 'vpcC', 'colr', 'ac-3', 'dac3', 'mp4a'].map((name) => text.includes(name)), languages, init[text.lastIndexOf('esds') + 4 + 4 + 5 + 2]],
    [[true, true, true, true, true, true], [0x55c4, (6 << 10) | (9 << 5) | 14, 0x55c4], 0x6b]);
}

/* ------------ vendor/ffvideo: FFmpeg's H.264 decoder, for js/ffvideo.js */
{
  // Four pictures of ffmpeg's test card, 64 x 48, made by x264; the
  // checksums are of the same four as ffmpeg itself decodes them.
  const stream = new Uint8Array('000000016742c00ada11ec0440000003004000000c83c489a80000000168ce0107200000016588843a0c6003e99a468301c4bddd7c6f86fbe00e294c19a997f7f0af8200046cd82cb32f0054b70cc631d4183552a8f866380010001783020343000220c0cb7bfed83fcfdfff3b061c460e00040000403b880800080ec40002cf0c6001f7c848ef0c02a1ffbc067ef02064cc7afffc01af693e7bcadad0335378526000820013900020445fd7f00330e6a6066fd741fc2580e0ba326430637fade480575cff870575c870575cfcd2d3ccfe849c0701223a6786568fa21de4464b9f878c9730f192e6d0b60007f9660411ea94bcfd010b90ad9778e448573f7057d0724c859bc3c82b8c2a5f8133a663d0381050202e28c05cd487408cb91f8513fa054194854019496060c639da191eaa0b380370c0f1e576bfc6a5bb7e0c54b2894bf0d6000e0e200383a02320b006d22040eaaa87460ee02948f0996040fe783a167013600543a136d575aa51b751e4ccb2665f89000100240e000d01f007690f00ccb2405f1c80b41603690a03690d4746b83461870007c8f2cc367822daaffde022b65587bcffe5d06398c1b3965672fc0b0023041202d88004c9a814af9a50a7e3804c8c00f1e09bac5c2d8000000001419a203ebc6d554518ac005e97f57e7e60017a5fd5f9f9bbefb7ef6e3bb80ee9067082e4afffdfcdf05055292e3013c09dfffda381432068af1e19add24785e1c5e608ef8ffbdf0e477cff0dfff0ed55561136d7d5554578fc089adb3fe360bb73e77bfbfe90f90065f7f0fbfe6efca8a3019f9ae7279c1ddb3ee03cdc72734c607db84f3206410e8ffb1ff76dc7848df3e9fe2701047bbdebb73266b9335c999dd38b76d9f04f0114d7d4fd3de5bb3077660eececf8d8ac00bfad2e559fbf8531333ea16342ec0ab2c6175b556f8f9952e91165f0187ddc3eff980822b7a840e1c2a08a9480facbf8de0fbf14314d2640fa6896d6d79d228d96f40746fa858a7bd2a69d06d2abc6d56280f0a8341df81c7beb94e1fb94f2457c3faf8efdb2eb9178de2ad400bb9bbdb6bf5fdddc01899bb69bffe0007cff755f3df4190ada03ab6a5e5e958d4466babac0d8453225fa3f5f3f00000001419a4010a7cf5877b5ffeb297829ea2f93b89d0932bdfe7916fa71a1fff87fb8ac6fd7cac25b70a3dff9fe93a06343f7f800000001419a6010a13c6f175d37264f1ca5e80de9db1f08c99085bafcfa745a371a7fe37bbe0efee7cdb55edf6ce4264b1f86e238547f7db84ba68e'.match(/../g).map((x) => parseInt(x, 16)));
  const expected = ['a2fa713542e91e2e41b0724328201823', '3f7a654660e27ca2aa4499d6defca7b4', '0acc1dca59e9fd5de8cec86555f636b4', '73683843fa6d4edaed1a9db8dc44c039'];
  const { nalUnits } = await import('../js/tsdemux.js');
  const { createHash } = await import('node:crypto');
  const m = await (await import('../vendor/ffvideo/ffvideo.js')).default();
  // A picture begins at the slice that starts it; what stands before the slice goes with it.
  const pictures = []; let pending = [];
  for (const nal of nalUnits(stream)) {
    const slice = (nal[0] & 31) === 1 || (nal[0] & 31) === 5;
    if (slice && nal[1] & 0x80 && pending.some((n) => (n[0] & 31) === 1 || (n[0] & 31) === 5)) { pictures.push(pending); pending = []; }
    pending.push(nal);
  }
  pictures.push(pending);
  const ctx = m._fv_open();
  const sums = []; let shape = null;
  const take = () => { while (m._fv_receive(ctx) === 1) {
    const w = m._fv_width(ctx), h = m._fv_height(ctx); const hash = createHash('md5');
    for (let p = 0; p < 3; p++) { const at = m._fv_plane(ctx, p), stride = m._fv_stride(ctx, p), pw = p ? w >> 1 : w, ph = p ? h >> 1 : h; for (let y = 0; y < ph; y++) hash.update(m.HEAPU8.subarray(at + y * stride, at + y * stride + pw)); }
    sums.push(hash.digest('hex'));
    shape ||= [w, h, m._fv_plain(ctx), m._fv_interlaced(ctx), m._fv_pts(ctx)];
  } };
  pictures.forEach((units, i) => {
    const bytes = new Uint8Array(units.reduce((n, u) => n + 4 + u.length, 0)); let at = 0;
    for (const u of units) { bytes.set([0, 0, 0, 1], at); bytes.set(u, at + 4); at += 4 + u.length; }
    const ptr = m._malloc(bytes.length); m.HEAPU8.set(bytes, ptr);
    m._fv_send(ctx, ptr, bytes.length, 9000000000 + i * 3600);
    m._free(ptr);
    take();
  });
  m._fv_drain(ctx); take();
  m._fv_close(ctx);
  check('FFmpeg\'s H.264 decoder hands the pictures ffmpeg itself decodes, with their size and a time beyond 32 bits carried through',
    [pictures.length, sums, shape], [4, expected, [64, 48, 1, 0, 9000000000]]);
}

/* ------------------ dev/freshcheck.mjs: is a pin its maker's latest */
{
  const { compare, verdict } = await import('./freshcheck.mjs');
  const day = 86400000, at = Date.UTC(2026, 9, 28);
  check('versions are compared number by number: 1.10 is after 1.9, 7.1 before 7.1.5',
    [compare('1.10.0', '1.9.9') > 0, compare('7.1', '7.1.5') < 0, compare('158.0.8127.36', '157.0.8103.38') > 0, compare('4.8.6', '4.8.6')], [true, true, true, 0]);
  check('a newer release is said at once and must be taken after the grace', [verdict({ pinned: '1.6.5', latest: '1.7.4', released: at, must: true }, at + 20 * day), verdict({ pinned: '1.6.5', latest: '1.7.4', released: at, must: true }, at + 45 * day)],
    [{ behind: true, late: false, days: 20 }, { behind: true, late: true, days: 45 }]);
  check('what tests no worse when old is never late, nor a release without a date',
    [verdict({ pinned: '157.0.1', latest: '158.0.1', released: at, must: false }, at + 400 * day).late, verdict({ pinned: '7.1.1', latest: '7.1.5', released: null, must: true }, at).late], [false, false]);
  check('the latest pinned is not behind', verdict({ pinned: '4.8.6', latest: '4.8.6', released: at, must: true }, at + 900 * day), { behind: false, late: false, days: 900 });
}

/* --------------- android/enginecheck.mjs: is the engine Mozilla's latest */
{
  const { parse, newest, firstAfter, verdict } = await import('../android/enginecheck.mjs');
  const day = 86400000;
  const pinned = parse('160.0.20261104181552'), fix = parse('160.0.20261116130455'), major = parse('161.0.20261201090000');
  check('an engine\'s version names its major and the moment it was built', [pinned.major, pinned.stamp, new Date(pinned.at).toISOString()], [160, '20261104181552', '2026-11-04T18:15:52.000Z']);
  check('the newest is by major, then by the build: 100 is after 99, and a later 160 after an earlier',
    [newest(['99.0.20220411174855', '100.0.20220425210429']).major, newest(['160.0.20261116130455', '160.0.20261104181552', 'not-a-version']).version], [100, '160.0.20261116130455']);
  check('the pinned engine being the latest is not behind', verdict(fix, fix, fix.at + 30 * day), { behind: false, late: false, days: 30 });
  check('a fix two days old is said and does not fail; after a week it does',
    [verdict(pinned, fix, fix.at + 2 * day), verdict(pinned, fix, fix.at + 7 * day)], [{ behind: true, late: false, days: 2 }, { behind: true, late: true, days: 7 }]);
  check('a new major counts as a fix does', verdict(fix, major, major.at + 8 * day).late, true);
  check('the week is counted from the first engine after the pinned one: a later build does not start it again',
    [firstAfter(pinned, ['160.0.20261104181552', '161.0.20261201090000', '160.0.20261116130455']).version, verdict(pinned, major, major.at + 1 * day, 7, fix)],
    ['160.0.20261116130455', { behind: true, late: true, days: 15 }]);
}

/* -- the app around the page: js/platform.js, js/host.js, js/iosapp.js */
{
  const { attach, on, request, send } = await import('../js/host.js');
  const { ios, native, inApp, remote } = await import('../js/platform.js');
  const { reminderItems } = await import('../js/iosapp.js');
  check('outside the apps the page is not told it is in one', [ios, native, inApp, remote], [false, false, false, false]);
  // A port as runtime.connectNative gives one, with the app's side played here.
  const fakePort = () => {
    const port = { sent: [], listeners: [], closed: [],
      postMessage: (m) => port.sent.push(m),
      onMessage: { addListener: (l) => port.listeners.push(l) },
      onDisconnect: { addListener: (l) => port.closed.push(l) },
      say: (m) => port.listeners.forEach((l) => l(m)) };
    return port;
  };
  send('awake', { on: true });
  check('without a port a message goes nowhere and a request is refused',
    await request('notify.get').then(() => 'answered', (err) => err.message), 'no port');
  const port = fakePort();
  attach(port);
  send('awake', { on: true });
  check('a message carries its type and its fields', port.sent, [{ type: 'awake', on: true }]);
  const asked = request('notify.get');
  const { id } = port.sent[1];
  port.say({ re: id + 1, ok: true, on: false });
  port.say({ re: id, ok: true, on: true, system: 'granted' });
  check('a request is answered by the reply that names it, with the reply\'s fields',
    [typeof id, await asked], ['number', { on: true, system: 'granted' }]);
  const refused = request('cast.load', { url: 'http://tv.example/1.mp4' });
  port.say({ re: port.sent[2].id, ok: false, error: 'no-session' });
  check('a reply that says no rejects with its reason', await refused.then(() => 'answered', (err) => err.message), 'no-session');
  check('a request nobody answers gives up', await request('cast.load', {}, 20).then(() => 'answered', (err) => err.message), 'timeout');
  port.say({ type: 'cast.state', state: 'connected', device: 'Living room', devices: 1 });
  const heard = [];
  const stop = on('cast.state', (fields) => heard.push(fields.state));
  port.say({ type: 'cast.state', state: 'disconnected', device: null, devices: 1 });
  stop();
  port.say({ type: 'cast.state', state: 'connecting', device: null, devices: 1 });
  check('a listener that comes late hears the last event, then each one until it stops', heard, ['connected', 'disconnected']);
  const waiting = request('notify.get');
  const next = fakePort();
  attach(next);
  port.say({ type: 'cast.state', state: 'connected', device: 'Old', devices: 1 });
  check('a new port takes the place of the old one: its requests are let go, its words unheard',
    [await waiting.then(() => 'answered', (err) => err.message), heard.length], ['disconnected', 2]);
  next.closed.forEach((l) => l());
  send('awake', { on: false });
  check('a port that closed carries nothing more', next.sent, []);

  // The reminders handed to the app, as the system's notifications.
  setLanguage('en');
  const at = Date.UTC(2026, 10, 13, 20, 0);
  const channel = { k: 0, id: '7', n: 'Aurora One' };
  const say = (r) => t('guide.remind.soon', { title: r.title, time: '20.00', channel: r.channel.n });
  const items = reminderItems([
    ['7|' + at, { channel, title: 'Evening News', start: at, stop: at + 30 * 60000 }],
    ['7|past', { channel, title: 'Morning News', start: at - 3600000, stop: at + 60000 }],
    ['7|now', { channel, title: 'Weather', start: at - 30000, stop: at + 60000 }],
  ], 60000, at - 61000, say);
  check('a reminder goes to the app a minute before its start, under its key, with the strip\'s sentence',
    items, [{ id: '7|' + at, at: at - 60000, text: say({ title: 'Evening News', channel }), channel }]);
  check('the sentence names the programme, the time and the channel',
    ['Evening News', '20.00', 'Aurora One'].every((word) => items[0].text.includes(word)), true);

  // The app's sound goes on behind another app: which pause is WebKit's
  // for leaving, to be answered with play(), and which the viewer's.
  const { pausedByLeaving } = await import('../js/iosapp.js');
  check('a pause 0.4 s before the page was hidden is WebKit\'s for leaving (measured on iOS 26.5)', pausedByLeaving(10000, 10400, 2000), true);
  check('and so is one just after the page was hidden', pausedByLeaving(10300, 10000, 2000), true);
  check('a pause long after the page was hidden is the viewer\'s, from the lock screen', pausedByLeaving(40000, 10000, 2000), false);
  check('a pause in front, with the page never hidden, is the viewer\'s', pausedByLeaving(10000, -Infinity, 9950), false);
  check('a press just before the pause makes it the viewer\'s, though the app was left at once', pausedByLeaving(10000, 10400, 9900), false);
  check('a press after the pause does not', pausedByLeaving(10000, 10400, 10200), true);
  check('nothing paused, nothing to answer', pausedByLeaving(-Infinity, 10000, -Infinity), false);
}

/* ------------------------- js/config.js: a port typed into the form */
{
  const { validPort } = await import('../js/config.js');
  check('an empty port is the scheme\'s own', validPort(''), true);
  check('8080 is a port, with spaces round it too', [validPort('8080'), validPort(' 443 '), validPort(1)], [true, true, true]);
  check('65535 is the last port and 65536 is none', [validPort('65535'), validPort('65536')], [true, false]);
  check('0, letters, a sign and a fraction are no port', ['0', 'abc', '80a', '-80', '8.5', '999999'].map(validPort), [false, false, false, false, false, false]);
}

/* ------------- js/subs.js: the element's text tracks, kept and reused */
{
  const { SubtitleTracks } = await import('../js/subs.js');
  const { setLanguage } = await import('../js/i18n.js');
  // A video element as far as the tracks go: addTextTrack adds for good,
  // and the list tells of a change of mode a moment later, as a browser does.
  const listeners = new Set();
  const video = { textTracks: Object.assign([], { addEventListener: (type, l) => listeners.add(l), removeEventListener: (type, l) => listeners.delete(l) }),
    addTextTrack(kind, label, language) { const track = { kind, label, language, mode: 'disabled', cues: [], addCue() {}, removeCue() {} }; this.textTracks.push(track); return track; } };
  const changed = () => { for (const l of [...listeners]) l(); };
  const file = [{ number: 1, type: 17, codecId: 'S_TEXT/UTF8', lang: 'eng' }, { number: 2, type: 17, codecId: 'S_TEXT/UTF8', lang: 'fin' }];
  const heard = [];
  let tracks = new SubtitleTracks(video, (active) => heard.push(active));
  tracks.setup(file);
  tracks.select(2);
  tracks.destroy();
  // The interface language changed between two episodes: the same tracks serve.
  setLanguage('fi');
  tracks = new SubtitleTracks(video, (active) => heard.push(active));
  const listed = tracks.setup(file);
  setLanguage('en');
  check('an episode after a change of language reuses the element\'s tracks (the browser\'s menu listed English beside Englanti)', video.textTracks.length, 2);
  check('and the selector names them in the language of now', listed.map((t) => t.label).sort(), ['Englanti', 'Suomi']);
  tracks.destroy();
  // A film with another language: its track is new, the two before stay in the element, unused.
  tracks = new SubtitleTracks(video, (active) => heard.push(active));
  tracks.setup([{ number: 1, type: 17, codecId: 'S_TEXT/UTF8', lang: 'swe' }]);
  tracks.select(1);
  const [english, , swedish] = video.textTracks;
  // The browser's own menu: a track of an earlier file chosen there, the one showing switched off for it.
  heard.length = 0;
  english.mode = 'showing'; swedish.mode = 'disabled';
  changed();
  check('a track of an earlier file chosen in the browser\'s menu is switched off again, and the selection stays',
    { stale: english.mode, mine: swedish.mode, active: tracks.active, heard }, { stale: 'disabled', mine: 'showing', active: 1, heard: [] });
  swedish.mode = 'disabled';
  changed();
  check('the file\'s own track switched off there is still reported', heard, [null]);
  tracks.destroy();
  english.mode = 'showing';
  changed();
  check('with nothing that has subtitles playing, a stale track chosen is switched off as well', english.mode, 'disabled');
}

/* ---------------------------------- js/cast.js: what a Chromecast can take */
{
  const { castMedia, createCast, supported } = await import('../js/cast.js');
  const HLS = 'application/x-mpegURL';
  check('an Xtream channel is cast by its HLS address, as live MPEG-TS segments',
    castMedia({ url: 'http://tv.example:8080/live/u/p/7.ts', hlsUrl: 'http://tv.example:8080/live/u/p/7.m3u8', live: true, ext: undefined }),
    { url: 'http://tv.example:8080/live/u/p/7.m3u8', contentType: HLS, live: true, hls: 'ts' });
  check('a playlist\'s channel with an .m3u8 address is cast as it is',
    castMedia({ url: 'https://cdn.example/aurora/index.m3u8?token=a', hlsUrl: null, live: true }),
    { url: 'https://cdn.example/aurora/index.m3u8?token=a', contentType: HLS, live: true });
  check('the files a browser plays by itself are cast, each under its type',
    ['mp4', 'm4v', 'mov', 'webm'].map((ext) => castMedia({ url: `http://tv.example/movie/u/p/5000.${ext}`, live: false, ext })),
    [['mp4', 'video/mp4'], ['m4v', 'video/mp4'], ['mov', 'video/mp4'], ['webm', 'video/webm']]
      .map(([ext, contentType]) => ({ url: `http://tv.example/movie/u/p/5000.${ext}`, contentType, live: false })));
  check('the ending in the address does when the item names none',
    castMedia({ url: 'http://tv.example/files/film.MP4?x=1', live: false })?.contentType, 'video/mp4');
  check('Matroska, MPEG-TS and AVI are not cast: a film, a channel with no HLS address, the archive',
    [castMedia({ url: 'http://tv.example/series/u/p/1.mkv', live: false, ext: 'mkv' }),
      castMedia({ url: 'http://tv.example/live/u/p/7.ts', hlsUrl: null, live: true }),
      castMedia({ url: 'http://tv.example/movie/u/p/9.avi', live: false, ext: 'avi' }),
      castMedia({ url: 'http://tv.example/timeshift/u/p/60/2026-11-13:20-00/7.ts', live: false, catchup: true, ext: 'ts' })],
    [null, null, null, null]);
  check('a recording in this page and a Stalker portal\'s one-use link are not cast',
    [castMedia({ url: 'blob:chrome-extension://abc/1f', live: false, ext: 'mp4' }),
      castMedia({ url: 'http://portal.example/play/film.mp4?token=1', live: false, ext: 'mp4', relink: async () => '' })],
    [null, null]);
  check('in a browser the way to a Chromecast is the browser\'s, or none', [supported, createCast(/** @type {any} */ ({}), () => {}).native], [false, false]);
}

/* ------------------------- i18n.js: words that are untrue in the iOS app */
{
  // The page is also an App Store app (js/platform.js), where "the browser",
  // "this tab" or "Chrome" is wrong text. A sentence shown there is worded
  // to be true in both places; one that still names a browser must be
  // listed here with why the app never shows it. A new string of the kind
  // fails until it is reworded or accounted for.
  // Finnish is read as well: the App Store's second language, and the
  // one whose engine name said "the browser's own" over an iPhone's picture.
  const NAMES_A_BROWSER = {
    en: /\b(browsers?|tabs?|Chrome|Firefox|computers?|extensions?|toolbar|address bar)\b/i,
    fi: /selai|välileh|tietokone|laajenn|työkalurivi|osoiterivi|Chrome(?!cast)|Firefox/i,
  };
  const NEVER_IN_THE_APP = {
    'help.back': 'hidden under .ios (css/last.css): the app has no browser Back',
    'help.key.tab': 'the tabs are the player\'s own (Channels, Movies…)',
    'setup.grant.note': 'hidden under .ios: the app grants the provider\'s host itself',
    'setup.nogrant': 'access is never refused in the app',
    'error.grant.': 'access is never refused in the app',
    'sync.': 'the sync box is hidden: storage.sync syncs nowhere there (js/sync.js)',
    'cast.tab': 'the app\'s own sender answers before the tab-casting hint (js/app.js castCurrent)',
    'ext.handed.text': 'VLC is handed the address; no playlist is downloaded (js/external.js)',
    'player.elsewhere': 'the app is one page: there is no other tab',
    'account.othertab': 'the app is one page: there is no other tab',
    'account.elsewhere': 'the app is one page: there is no other tab',
    'safari.': 'said by the Safari extension\'s own window on the Mac (safari/app/)',
  };
  const excused = (key) => Object.keys(NEVER_IN_THE_APP).find((name) => key === name || (/\.$/.test(name) ? key.startsWith(name) : key.startsWith(`${name}.`)));
  // An excuse is needed when either language's sentence names one.
  const needed = new Set();
  for (const [lang, names] of Object.entries(NAMES_A_BROWSER)) {
    setLanguage(lang);
    const naming = keysOf(lang).filter((key) => names.test(t(key)));
    check(`no sentence the iOS app can show names a browser, a tab or a computer (${lang})`, naming.filter((key) => !excused(key)), []);
    for (const key of naming) needed.add(excused(key));
  }
  // The help's lines beside a key are short and end without a full stop,
  // but one of several sentences read as cut off: "The sound plays on.
  // Android's notification shows what is on, with a pause button".
  for (const lang of Object.keys(LANGUAGES)) {
    await loadLanguage(lang);
    setLanguage(lang);
    check(`a help line of several sentences ends with a full stop (${lang})`,
      keysOf(lang).filter((key) => /^help\.(key|remote|app)\./.test(key) && /[.!?] +\S/.test(t(key)) && !/[.!?…]$/.test(t(key).trim())), []);
  }
  setLanguage('en');
  check('every excuse on that list is still needed', Object.keys(NEVER_IN_THE_APP).filter((name) => !needed.has(name)), []);
  // And a key: a phone, a tablet in the hand and a television have no
  // keyboard, and "star it with s" in the empty favourites told an iPad's
  // owner to press one. A sentence the apps can show names no key; one
  // that does is listed with why it is not shown there.
  const NAMES_A_KEY = {
    en: /\b(keys?|keyboard|shortcuts?|PgUp|PgDn|Esc|Backspace)\b|\((g|f|m|s|c|x|l|a|n|p)\)|\bpress [a-z]\b|\bwith [a-z][.,]/i,
    fi: /näppäi|pikanäpp|PgUp|PgDn|\bEsc\b|\((g|f|m|s|c|x|l|a|n|p)\)|\bpaina [a-zäö]\b/i,
  };
  const NO_KEYBOARD_THERE = {
    'help.guide.keys': 'in the fold of keys, which an app shows only with a keyboard joined (js/help.js)',
    'help.back': 'hidden in every app (css/last.css)',
    'help.shortcuts': 'that fold\'s name',
    'help.more': 'that fold\'s name in a browser',
    'btn.help.title': 'a tooltip, taken off in the apps (js/app.js)',
    'btn.guide.title': 'a tooltip, taken off in the apps (js/app.js)',
    'cast.tab': 'the app\'s own sender answers before the tab-casting hint (js/app.js castCurrent)',
  };
  const keyExcused = (key) => Object.keys(NO_KEYBOARD_THERE).find((name) => key === name || key.startsWith(`${name}.`));
  const keyNeeded = new Set();
  for (const [lang, names] of Object.entries(NAMES_A_KEY)) {
    setLanguage(lang);
    const naming = keysOf(lang).filter((key) => names.test(t(key)));
    check(`no sentence an app can show names a key (${lang})`, naming.filter((key) => !keyExcused(key)), []);
    for (const key of naming) keyNeeded.add(keyExcused(key));
  }
  setLanguage('en');
  check('every excuse for a key is still needed', Object.keys(NO_KEYBOARD_THERE).filter((name) => !keyNeeded.has(name)), []);
  const css = stylesheets();
  const html = readFileSync(new URL('../player.html', import.meta.url), 'utf8');
  check('what the list calls hidden under .ios is hidden there, and is in the page',
    ['.ios .help-note[data-i18n="help.back"]', '.ios #setup-grant-note', '.ios .setup-group[aria-labelledby="group-record"]'].filter((sel) => !css.includes(sel)).concat(
      ['data-i18n="help.back"', 'id="setup-grant-note"', 'aria-labelledby="group-record"'].filter((mark) => !html.includes(mark))), []);
}

/* ----------------- the app's own full screen: css/*.css, player.html */
{
  // In the app the picture is full screen by a class, not by the browser
  // (js/playercontrols.js): a rule that asks only the browser's
  // :fullscreen would treat the app's full screen as a window, or the
  // other way round.
  const css = stylesheets();
  const alone = [...css.matchAll(/[^\n]*:fullscreen[^\n]*/g)].map((m) => m[0])
    .filter((line) => line.replace(/:(is|not|has)\(:fullscreen, \.full\)/g, '').includes(':fullscreen'));
  check('every rule that asks the browser\'s :fullscreen asks the app\'s .full with it', alone, []);
  check('the app\'s full screen has its box, and its button is in the page for the app alone',
    [/\.videowrap\.full \{[^}]*position: fixed[^}]*--full-top[^}]*--full-bottom/.test(css),
      /<button type="button" id="btn-full" class="[^"]*\bios-only\b[^"]*"/.test(readFileSync(new URL('../player.html', import.meta.url), 'utf8'))], [true, true]);
}

/* ---------------- player.html: what is typed into the connection's fields */
{
  // An iPhone's keyboard begins a text field with a capital and corrects
  // it to a word unless the field says otherwise: "demo" typed as a user
  // name became "Demo", and the sign-in failed. spellcheck does not stop it.
  const html = readFileSync(new URL('../player.html', import.meta.url), 'utf8');
  const field = (id) => new RegExp(`<input id="${id}" [^>]*>`).exec(html)?.[0] || '';
  const typed = { 'f-host': 'none', 'f-username': 'none', 'f-paste': 'none', 'f-portal': 'none', 'f-epgurl': 'none', 'f-mac': 'characters' };
  check('an address, a user name and a MAC address are typed as they are: no capital of the keyboard\'s own, no correction',
    Object.entries(typed).filter(([id, capitals]) => !(field(id).includes(`autocapitalize="${capitals}"`) && field(id).includes('autocorrect="off"'))).map(([id]) => id), []);
  check('the addresses get the address keyboard and the port the digits',
    [['f-host', 'url'], ['f-paste', 'url'], ['f-portal', 'url'], ['f-epgurl', 'url'], ['f-port', 'numeric']].filter(([id, mode]) => !field(id).includes(`inputmode="${mode}"`)).map(([id]) => id), []);
  check('a phone lying down does not enlarge some of the text by itself', /html \{[^}]*-webkit-text-size-adjust: 100%;[^}]*text-size-adjust: 100%/.test(stylesheets()), true);
}

/* ------------- dev/mock/server.mjs: the catalogue a store's reviewer meets */
{
  // KEPULI_MOCK_REVIEW=1 (the hosted demo): no film that is there to be
  // unplayable and no episode with AC-3 sound.
  // The switch is read when the server is imported, so each is a process.
  const catalogue = (review) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
    const mock = await import(${JSON.stringify(new URL('./mock/server.mjs', import.meta.url).href)});
    const server = await mock.startMockServer(0);
    const ask = async (action) => (await fetch('http://127.0.0.1:' + server.address().port + '/player_api.php?username=demo&password=demo&action=' + action)).json();
    const films = await ask('get_vod_streams');
    const first = (await ask('get_series')).find((series) => series.name.startsWith('Silent Fjord'));
    const episodes = Object.values((await ask('get_series_info&series_id=' + first.series_id)).episodes).flat();
    console.log(JSON.stringify({ films: films.length, avi: films.filter((f) => f.container_extension === 'avi').length,
      ac3: mock.AC3_EPISODES.size + episodes.filter((e) => e.info.audio.codec_name === 'ac3').length,
      first: episodes[0].container_extension }));
    server.close(); server.closeAllConnections();
  `], { encoding: 'utf8', env: { ...process.env, KEPULI_MOCK_REVIEW: review ? '1' : '' } }));
  const tests = catalogue(false), review = catalogue(true);
  check('the tests\' catalogue has its AVI films and its AC-3 episodes', [tests.avi > 0, tests.ac3 > 0], [true, true]);
  check('the reviewer\'s catalogue has the same films, none of them an AVI, no AC-3 episode, and Silent Fjord\'s first episode still an MKV',
    [review.films, review.avi, review.ac3, review.first], [tests.films, 0, 0, 'mkv']);
  // ios/release.mjs status tells the two apart by the AVI films (a demo
  // deployed without the switch passed its check), so the image that is
  // deployed sets the switch itself, and the gate reads what is served.
  const gate = readFileSync(new URL('../ios/release.mjs', import.meta.url), 'utf8');
  check('the hosted demo\'s image is the reviewer\'s catalogue, and the App Store gate refuses a demo that serves an AVI',
    [/^ENV .*\bKEPULI_MOCK_REVIEW=1\b/m.test(readFileSync(new URL('./mock/Dockerfile', import.meta.url), 'utf8')),
      /container_extension === 'avi'\)\.length;\n\s*if \(unplayable\) throw/.test(gate)], [true, true]);
  // The Finnish store texts are read for the player's own word for
  // recording (Tallenna, Tallenteet), not one it never uses.
  const finnish = new RegExp(/const UNTRUE_FI = \/(.+)\/i;/.exec(gate)?.[1] || '$^', 'i');
  check('the App Store gate knows recording in the player\'s Finnish',
    ['Tallenna suosikkiohjelmasi ja katso tallenteet myöhemmin.', 'Ajasta tallennus ohjelmaoppaasta.', 'Nauhoita ohjelma.', 'Katso kanavia ja elokuvia.'].map((line) => finnish.test(line)),
    [true, true, true, false]);
}

/* ---------------------------------------------------- js/picker.js */

{
  const { inSight } = await import('../js/picker.js');
  check('a list is placed in what a keyboard over a full window leaves in sight, and in the whole window otherwise',
    [inSight(1128, { height: 811, offsetTop: 0, scale: 1 }), inSight(778, { height: 436, offsetTop: 400, scale: 1 }), inSight(506, { height: 480, offsetTop: 354, scale: 1 }),
      inSight(800, { height: 400, offsetTop: 100, scale: 2 }), inSight(800, null)],
    [[0, 811], [342, 778], [0, 506], [0, 800], [0, 800]]);
}

/* ----------------------------------------------------- js/toast.js */

{
  // dom.js looks the page's elements up as it loads, so the module is
  // read for its one pure function, not imported.
  const source = readFileSync(new URL('../js/toast.js', import.meta.url), 'utf8');
  const swipedAway = new Function(`return ${/export const swipedAway = ([^;]+);/.exec(source)[1]}`)();
  check('the message strip leaves on a swipe sideways or downwards, not on a slip or upwards',
    [[60, 0], [-60, 0], [0, 30], [10, 5], [0, -80], [47, 23]].map(([dx, dy]) => swipedAway(dx, dy)), [true, true, true, false, false, false]);
}

/* ------------------------------------------- dev/edge-publish.mjs */

{
  // Partner Center warns of a description that names another browser, so
  // the sentence sending a phone's owner to Orion and Firefox is left out
  // for that store; nothing else of the Chrome text is.
  const sample = 'First line.\n\n\nGET STARTED\n\nClick the icon, and your list appears. On an iPhone, install it in Orion; on an Android phone, in Firefox.\n\n\nSEE IT IN ACTION\n\nA tour: https://youtu.be/x';
  check('the Edge description drops the sentence about other browsers, and the video section',
    edgeDescription(sample), 'First line.\n\nGET STARTED\n\nClick the icon, and your list appears.');
  check('what follows that sentence stays',
    edgeDescription('First line.\n\nYour list appears. On an iPhone, install it in Orion from its store. On Android there is an app.'), 'First line.\n\nYour list appears. On Android there is an app.');
  check('a description without that sentence is left whole', edgeDescription('One.\n\nTwo. Three.'), 'One.\n\nTwo. Three.');
  const edge = readListings().filter((l) => !CHROME_UNSUPPORTED.includes(l.locale));
  check('no language\'s Edge description names another browser, and each is within the store\'s limits',
    edge.filter((l) => { const text = edgeDescription(l.detailed); return otherBrowsers(text).length || text.length < 250 || text.length > 10000; }).map((l) => l.locale), []);
  check('every language of the Chrome package has its name in Partner Center', edge.filter((l) => !LANGUAGE_NAMES[l.locale]).map((l) => l.locale), []);

  const record = 'before\n=== NOTES ===\nServer: <DEMO HOST>. Port: 443.\n=== END ===\nafter';
  check('the notes for certification take the demo\'s host', certificationNotes(record, 'https://demo.example.test/'), 'Server: demo.example.test. Port: 443.');
  check('notes that need the demo are refused without it', (() => { try { certificationNotes(record, ''); return 'sent'; } catch { return 'refused'; } })(), 'refused');
  check('the record in the repository has its notes, and no host in them',
    /<DEMO HOST>/.test(readFileSync(new URL('../store/edge-dashboard.txt', import.meta.url), 'utf8').match(/^=== NOTES ===\n([\s\S]*?)\n=== END ===$/m)?.[1] || ''), true);

  check('an operation is read from a bare Location and from a path',
    [operationId('11111111-2222-3333-4444-555555555555'), operationId('/v1/products/p/submissions/operations/66666666-2222-3333-4444-555555555555'), operationId(null), operationId('https://example.test/')],
    ['11111111-2222-3333-4444-555555555555', '66666666-2222-3333-4444-555555555555', '', '']);
  check('an operation in progress is waited for, a finished one is done', [outcome({ status: 'InProgress' }).state, outcome({ status: 'Succeeded', message: 'ok' })], ['wait', { state: 'done', message: 'ok' }]);
  check('a failed operation says the store\'s code and words',
    outcome({ status: 'Failed', errorCode: 'ModuleStateUnPublishable', message: 'Not valid.', errors: [{ message: 'Invalid module : Listing' }] }),
    { state: 'failed', message: 'ModuleStateUnPublishable: Not valid.: Invalid module : Listing' });
  check('an answer without a status is a failure too', outcome({ id: 'x', message: 'An error occurred while processing the request.' }).state, 'failed');
}

{
  // An encoder that gives its pictures out of the order they are shown in
  // (B pictures), written a few at a time: each must be decoded just after
  // the one before it, over the cuts too. Cut anywhere, the times went back
  // there, and Firefox on Linux threw away what came up to the next key
  // picture (CI, December 2026).
  const { Compressor, wholeCuts } = await import('../js/compress.js');
  const { decodeTimes, durations } = await import('../js/mp4.js');
  const TICK = 3600;
  const orders = { plain: [0, 1, 2, 3], 'B pictures': [1, 0, 3, 2], pyramid: [3, 1, 0, 2] };
  for (const [name, order] of Object.entries(orders)) {
    const sent = Array.from({ length: 200 }, (_, i) => ({ pts: (4 * Math.floor(i / 4) + order[i % 4]) * TICK, key: false }));
    let worst = 0;
    for (const size of [1, 2, 3, 5, 7, 24]) {
      const comp = Object.assign(Object.create(Compressor.prototype), { pictures: [], app: null, copy: false, tick: TICK });
      const written = [];
      const long = [];
      for (let at = 0; at < sent.length; at += size) {
        comp.pictures.push(...sent.slice(at, at + size));
        const take = comp.ready(at + size >= sent.length);
        const { dts } = decodeTimes(comp.pictures.map((p) => p.pts));
        const lasts = durations(dts, TICK);
        written.push(...dts.slice(0, take));
        long.push(...lasts.slice(0, take).filter((x) => x !== TICK));
        comp.pictures = comp.pictures.slice(take);
        worst = Math.max(worst, comp.pictures.length);
      }
      check(`${name}, ${size} at a time: decoded one after another without a break`, written.length === sent.length && written.every((dts, i) => dts === i * TICK), true);
      // Lasting over a picture still to come, a fragment lay over the next one's beginning, with the same end.
      check(`${name}, ${size} at a time: none lasts longer than one picture`, long, []);
    }
    check(`${name}: few pictures are held (${worst})`, worst <= 8, true);
    const cuts = wholeCuts(sent.slice(0, 40).map((p) => p.pts / TICK));
    check(`${name}: cut only where all before is shown before all after`, cuts.every((cut, i) => cut === (i === 0
      || Math.max(...sent.slice(0, i).map((p) => p.pts)) < Math.min(...sent.slice(i, 40).map((p) => p.pts)))), true);
  }
}

/* ---------------------------------------- Safari on the Mac: no recording */

{
  // The App Store's rules leave recording out there, and the page knows
  // Safari by its address: a module read afresh with that address in place.
  const had = Object.getOwnPropertyDescriptor(globalThis, 'location');
  const told = [];
  for (const protocol of ['safari-web-extension:', 'chrome-extension:', 'moz-extension:']) {
    Object.defineProperty(globalThis, 'location', { value: { protocol, search: '' }, configurable: true });
    told.push((await import(`../js/platform.js?${protocol}`)).safari);
  }
  if (had) Object.defineProperty(globalThis, 'location', had); else delete globalThis.location;
  check('the extension knows Safari from the other browsers', told, [true, false, false]);
  const text = readFileSync(new URL('../store/macappstore.txt', import.meta.url), 'utf8');
  const fields = [...text.matchAll(/^=== (?!END)(.+?) ===\n([\s\S]*?)\n=== END ===/gm)];
  check('the Mac App Store\'s texts promise no recording and name no other browser',
    [fields.length > 8, fields.filter(([, , body]) => /\brecord\w*|tallen(?!net)|tallenteet|nauhoi|Chrome|Firefox|Edge\b|Android/i.test(body)).map(([, name]) => name)], [true, []]);
}

/* ------------------------------------------------------------------ done */

console.log(failed ? `${failed} of ${count} cases failed` : `PASS: ${count} cases`);
process.exit(failed ? 1 : 0);
