# js/: the player's runtime

Plain ES modules loaded by `player.html` (`<script type="module" src="js/app.js">`)
and run as they are in Chrome and Firefox. No build, no transpiling, no npm
packages; third-party code is only what `vendor/` holds. The root
`AGENTS.md` rules apply; this file is the map of the modules and how code is
written here.

## The modules, by area

**The application**

| Module | Role |
| --- | --- |
| `app.js` (~2,100 lines, being split) | state, the connection, the account in this tab, the address (`#/live/...`), the sidebar, rows, the list's keys and Chromecast, and the start-up wiring. One `state` object near the top; sections are marked `/* ---- name */`. Find with `grep -n "^/\* -" js/app.js` and read the section you change |
| `rows.js`, `vlist.js`, `listnavigation.js` | list rows (built on every scroll frame: keep them light), the virtualised list, cursor and return positions by item, and which tile an arrow leads to in a strip |
| `listorder.js` | each list's order (channels, favourites, films, series, history): the choices, the setting each is kept in, the marks at the list's foot and the films' orders by year, rating and date added |
| `tilekeys.js` | the keys on a strip of tiles (related titles, the empty player's cards): arrows between the tiles, `s` and Delete on the tile with the focus, not the list's row |
| `remote.js` | a television's remote control, on when the page is opened as `player.html?tv=1` (the Android TV app, `android/`): the arrows carry the focus to the nearest control that way (`towards` in `listnavigation.js`), the list, the sidebar, the guide and a field keep their own arrows up to their edge, OK held down opens the row's menu, Back is Escape and steps out, and in full screen the arrows change the channel and seek. A new control needs nothing; a new part with arrows of its own gets a zone there |
| `picker.js`, `modal.js`, `rowmenu.js`, `poster.js`, `clearfield.js` | shared UI parts: the cross that empties any text field with words in it (the top bar's search has its own), every drop-down, dialog closing (a dialog opened by a finger takes the focus itself, not its cross; a file picker's `cancel` is not the dialog's), the row menu, covers with fallback. Reuse them |
| `playerlayout.js`, `theme.js`, `route.js` | narrow-window panes (the list, the player, and in the player's pane the start page when the logo asks for it and a cast session the page found on the device), colour theme (`applyTheme`; chosen in Settings), the address (`#/live/...`) and tab title |
| `channelchoices.js` | the Filter countries / Filter categories dialog (`CountryPicker.show({ mode, onSave, texts })`: all, the favourite ones, or those chosen) and hidden channels |
| `cataloguesearch.js`, `programmesearch.js`, `name.js` | catalogue search, guide search, name tidying and accent-folding search keys |
| `display.js` | a provider's name as the player shows it (`present(name)`, `presentGroup`, `presentTopic`, `nameParts`, `splitTags`): letters set as superscripts are the picture's quality and become the name's tags in ordinary letters (a channel row sets them after the name in `.row-quality`, one line of text ends with them), ornaments go, and a name in capitals throughout is set as names are written, a short word staying in capitals unless it is a listed common word. Every list's tidier ends with it (`nameCleanerFor`, `tidyName` in `coversui.js`), groups and topics through `lib.label` and `topicLabel`; the name an item is kept, found and searched by is never changed |
| `grouplabel.js` | a group's name in the viewer's language (`groupLabels`, asked through `lib.label(type, name)`): a country or a language named by a code or in the provider's language is shown in the interface's ("FI" and "Finland" are "Suomi"), a code read against what the group's topics say, never against who the provider is; a subject is named too, in a group's name and in a topic's (`topicName`): twenty words of its own table ("Weather", "Shop", "Legislative"), and the genres of `genres.js` ("Kids", "News"); the group is still kept, starred and filtered by the provider's name, so show `lib.label`, store `group.name` |
| `titlemeta.js` | what a film's name and its list say beyond the name: the year a title repeats, which copy of a film is which, the other parts of a series of films, what the provider added lately, one card a title (`oneCopyEach`, the starred copy first) |
| `genres.js` | a title's genres in the viewer's language: thirty genres (TMDb's, which providers mostly use) named in every language of the interface, a name recognised in whichever of them it was written (and in Arabic), an unknown one shown as written; the table is whole in the module, not in `js/locales`, as recognising takes every language at once (`genreName`, `genreNames`) |
| `mediafilters.js` (also `filterChip`, `resetButton` for both folds), `titleinfo.js`, `titlelinks.js`, `rating.js`, `format.js` | film/series filters and facts, details strip, IMDb/YouTube links (known services only), ratings, Intl formatters |

**Providers**: each answers the same questions (account, categories,
lists, series info, stream URL) for its kind:

| Module | Kind |
| --- | --- |
| `api.js`, `xtream.js` | Xtream Codes `player_api.php`, URL building |
| `m3u.js`, `m3usource.js`, `filmlist.js`, `fetchtext.js` | M3U parsing, a playlist as a catalogue, films from an address of their own (M3U or JSON), streamed and gunzipped downloads |
| `streamheaders.js` | the User-Agent and Referer a playlist names for a stream, and an account's own User-Agent, set by `declarativeNetRequest` session rules |
| `stalker.js` | Stalker/Ministra portals (MAC in a cookie set by a `declarativeNetRequest` session rule) |
| `library.js` | the lazy data layer over them: load as little as possible, as late as possible |
| `permissions.js` | optional host permissions, asked for per provider host; `forcedToHttps`: whether the browser turned an `http://` address into an HTTPS that does not work, by the domain's DNS |

**Programme data**: `epg.js` (per channel, lazily), `guide.js` + `xmltv.js`
(an M3U's XMLTV), `epggrid.js` (the guide grid), `picks.js` (the start page's
"on your channels now and soon"), `international.js`, `logos.js` +
`logoindex.js` (generated by `dev/logos.mjs`: do not edit).

**Playback**

| Module | Role |
| --- | --- |
| `playback.js` | engine choice (native, hls.js, mpegts.js, MSE, DASH), life cycle, reconnection, error wording |
| `liveloader.js` | mpegts.js's loader for live channels: asks again at once when the server closes the connection, and leaves out the burst the new one repeats |
| `wakelock.js` | the screen kept on while a picture plays (Screen Wake Lock; on the iPhone asked from a tap) |
| `probe.js`, `ebml.js` | reading file headers: what the container really holds; the ranged downloads `remux.js` and `mp4play.js` share (`fetchRange`, `within`) |
| `remux.js`, `mkv.js`, `mp4.js` | MKV unpacked into fMP4 for MediaSource, seeking included |
| `mp4file.js`, `mp4play.js` | MP4 through MediaSource for Firefox (http media upgrade problem); `audioSpecificConfig` in `mp4file.js` unwraps the whole ES_Descriptor that WebKit's AAC encoder reports as its configuration (`transcode.js`) |
| `audio.js`, `ffaudio.js`, `transcode.js` | audio track choice, AC-3/E-AC-3/DTS decoding (wasm), re-encoding for MSE |
| `subs.js`, `subdisplay.js`, `lang.js` | subtitle tracks, the app-drawn subtitle layer, language names |
| `cast.js`, `external.js` | Chromecast (the Remote Playback API in a browser; `NativeCast`, the face of the apps' own sender (the iPhone's and the iPad's, Android's on a phone or a tablet), with `castMedia` saying what a device can be handed), hand-off to VLC and others |
| `castui.js` | the cast session in the apps: a stream handed to the device and taken back, the overlay with its two buttons (`redrawCasting(true)` keeps the empty player's page from writing over it, `sessionFound` tells the layout of a session found after a new start), what cannot be cast said and played here (`castOrPlay`, called by `startPlayback` in `playing.js`), the device's place and its end noted as the picture's own are (`notePlace`, `noteEnded` in `nextepisode.js`), a failing channel kept apart from its server, what the device says of a stream the viewer has left ignored (`shownHere`), or of one this page has just told it to stop (`stopAsked`: no session is found in those words), the stream taken back for another player at the device's place (`castTaken`, for VLC), the session's words written again after a change of language (`redrawCasting`), an episode that ended on the device followed by the next one's countdown (`startAutoNext` in `nextepisode.js`), and what ended while the phone slept starting nothing (`lostAsleep`) |
| `nativeplayer.js` | the app's own player in the iPhone and iPad app and in the Android apps (Media3's ExoPlayer there, `android/…/NativePlayer.java` under `PlayerControls`; the box is also said in the window with the screen's pixels to one of the page's and whether it fills the screen, the Android controls' full screen comes back as `player.command {what: 'full'}`, `js/androidapp.js` tells the app what is on from the app's own word of its picture, and on a television the app has the picture alone (`controls: false`), the remote's pause and seek going to it (`nativeToggle`, `nativeSeek`) and the page's own marks in the picture said as holes): what AVPlayer plays by itself (what `castMedia` gives, without WebM) is handed to the app with `player.load` and shown by the app over the picture's box, said with `player.frame` together with what of the page lies over the box (an open menu, a dialog, a toast: found with `elementFromPoint` on a grid and cut out of the app's view); the viewer's choice of the stream's own subtitles or sound track comes back as `player.track` and the language is kept; the app's `player.state` keeps the saved place and ends the film as the page's own picture does; what the app fails on, and everything else, plays in the page under the same controls: the app is told with `player.load {page: true}` and no address, WebKit's controls come off the `<video>`, the page says its picture's place with `player.page` and does what the controls ask in `player.command` (`nativeOrPlay`, `nativeLeft`, `nativePlace`); the second of two pictures side by side has the app's second slot the same way (`secondOrPlay`, `secondLeft`, every message with `slot: 2`), the sound said to both with `player.sound`, and the presses of its bar (sound, swap, close) done by `js/secondui.js` (`onSecondPicture`) |
| `dash.js` | live channels sent as MPEG-DASH (`.mpd`): the manifest read (`parseMpd`: a live Period, `SegmentTemplate` by the clock or by a `SegmentTimeline`), the largest picture track or the one picked, and the sound fed to MediaSource (`DashPlayer`, the engine `dash` of `playback.js`), and the same reading for the recorder; no protected tracks |
| `quality.js` | a stream sent in several picture sizes: the list for the selector (`qualitiesOf`) and which one plays (`QualityKeeper`: the best, a size down when it does not keep up, or the viewer's own), the same for hls.js, `dash.js` and the apps' player |
| `streamfacts.js` | what a stream is made of, in everyday words: a codec's name however it is written, a recording's codecs, size and frame rate read from the file itself (TS or fragmented MP4), and the pieces of a saved file's name |
| `compress.js`, `tsdemux.js` | a recording compressed behind the recorder: each part of the stream read back from the disk, the picture decoded and encoded again with WebCodecs (H.264, H.265, VP9, AV1) into fragmented MP4 and the part deleted, the sound's frames copied as they are, the state kept with the recording so that a closed tab's work is gone on with; `tsdemux.js` takes the transport stream apart (the programme's table, PES, what a picture and a sound frame say of themselves). What is kept as broadcast, and why, is at the top of `compress.js` |
| `appcodec.js` | the device's encoder borrowed in the Android apps, whose engine has no WebCodecs: the app says where its encoder listens (`app.codec`: a port on the device itself, a word to say with every request, the formats), `compress.js` cuts the picture at its key pictures into pieces of ten seconds, each an MP4 (`videoPiece`), posts it (`askApp`) and lays the answer's pictures into the recording (`madePictures`). The app's side is `android/…/Transcoder.java`; `node dev/playcheck.mjs appcodec` plays it with ffmpeg |
| `softplay.js` | a live channel the browser does not show (an interlaced one sent as fields and one with AC-3 sound alone in Chrome, MPEG-2 anywhere) played all the same: its stream through `compress.js` in its playing mode (FFmpeg's decoder, the browser's H.264 encoder, one sound track the browser plays) and the fragments into MediaSource; the engine `soft` of `playback.js`, tried after the MPEG-TS engine when the stream came and drew nothing, first for a channel that needed it before |
| `ffvideo.js`, `ffvideoworker.js` | FFmpeg's H.264 and MPEG-2 decoders (`vendor/ffvideo`, wasm) for a picture that the browser's own decoders do not read, an interlaced channel in Chrome above all, when a recording is compressed and when such a channel is played: `SoftDecoder` has the shape of WebCodecs' `VideoDecoder` as far as `compress.js` uses it, and the decoding runs in the worker |
| `streamhub.js`, `recorder.js`, `hlssound.js` | one shared live connection; recording to the origin private file system; an HLS channel's sound that has a playlist of its own joined to the picture in a recording (MPEG-TS, packed AAC, fragmented MP4), nothing decoded |
| `playing.js`, `tracksui.js`, `nextepisode.js` | starting playback and what the overlay says while it waits or fails (the account's connections, the player's other tabs); the subtitle and audio selectors, the subtitles' look, the picture's size and leaving playback; the saved place, the next episode and the stream's figures (moved out of `app.js`) |
| `setupui.js` | Settings and Account & data: the form and its account kinds, sync, the storage used, the update, resetting everything, and their wiring (moved out of `app.js`) |
| `recordingsui.js` | the recording UI: Record button and reminder, the list, plans from the guide, catch-up playback (moved out of `app.js`) |
| `accountsui.js`, `remindersui.js`, `infostrip.js` | the account list in Settings and switching to another account; programme reminders; the details strip under the picture (moved out of `app.js`) |
| `coversui.js`, `seriesui.js`, `guideui.js`, `picksui.js`, `topicbar.js`, `externalui.js` | covers or rows; a series' page; the guide in the player (grid, column, search, favourites); the start page's picks; the topic chips and their bar; the external player hand-off (moved out of `app.js`) |
| `secondui.js` | the second picture: another live channel beside the one playing, a `Playback` of its own on `#video2`, offered where `secondAccounts` (`config.js`) finds a connection for it; sound from one picture at a time |
| `sidescroll.js` | a row that scrolls sideways with its ‹ and › (the start page's covers, a film's related rows, the guide's days, the narrow window's tabs, Settings' sections); `reveal` brings an item into its row whole and clear of the arrows, for the one that takes the focus and the one chosen without it; a row given `follow` keeps its marked item so by itself (the guide's day in view) |
| `appnotice.js` | the start page's card about the Android app's test, in the browsers only, from the third day of use until it is answered |
| `idlehome.js` | the empty player's page (continue watching, the viewer's channels, the picks' carousel) and the note of programmes the viewer stays with (moved out of `app.js`); `paintIdleStars` after a favourite changes |
| `collections.js`, `playercontrols.js`, `progressdialog.js`, `help.js`, `languageui.js` | Favourites and History and favourite categories; the ☰ menu, full screen (the browser's, or in the iOS app the app's own: `screen.full` asked of it, its `screen` event setting `.full` on the wrapper and sending `fullscreenchange`; `pictureFull()` answers for both) and media keys; the list-loading strip; the help dialog; switching language and the empty player's title (moved out of `app.js`) |
| `topmenu.js` | the top bar's hamburger: below the width at which the bar fits on one row (measured, as tab names differ by language), Refresh, Help, the theme, full screen and Settings go into its menu |
| `listfilters.js` | the list's filter folds: "Filter channels" with the topics and "Show only favourites" (`filterChannels`), both folds' stored state wired in `wireListFilters`; the parts are moved, not rebuilt |
| `scrollhint.js` | a thin bar of the page's own over the player's details (`SCROLLERS`) when they hold more than they show, where the browser's bar fades away (Firefox on Android and macOS); lists and dialogs keep the browser's own |
| `svg.js` | an icon as an element from SVG markup written in the source (`svg(inner, viewBox)`): every icon goes through it, never innerHTML, and `dev/htmlcheck.mjs` reads each call |
| `toast.js` | the message strip (`toast`) and copying a stream address: import `toast` from here |
| `dom.js` | `$` and `el`, the page's elements looked up once: import them from here |
| `state.js` | the player's `state`, the list's constants and the parts app.js builds and hands over with `provide()` (the list, the sidebar, the address, the connection): what a feature module takes from the player it takes from here |

**Storage and settings**

| Module | Role |
| --- | --- |
| `config.js` | settings, accounts, and the per-account lists (favourites, recents, resume, reminders, channels, interests) |
| `channelprefs.js` | personal presentation: hidden, order, countries, `movieCategories`, `seriesCategories` |
| `db.js` | IndexedDB cache of provider data, with TTLs |
| `sync.js` | sync between computers through `storage.sync` |
| `browser.js` | the extension API namespace (`chrome`/`browser`) and the engine |
| `platform.js` | which app is around the page, read once from its address: `ios` (`player.html?ios=1`, the app for the iPhone and the iPad), `inApp` (`?app=1`, the Android app on a phone or a tablet), `remote` (`?tv=1`, the Android TV app's remote control) and `native` (`ios` or `inApp`: an app with a Cast sender of its own). All false in a browser and in Node. What differs in an app is a branch on one of these in the module concerned, and the `.ios`, `.app` and `.tv` rules of `css/last.css`: a new difference goes there, not into a new copy of anything |
| `host.js` | the one port between the page and the native side of the iPhone and iPad app and of the Android phone app: `send`, `request` (answered by `{ re, ok }`), `on` (the last of each type is kept for a late listener), and `attach` (a test hands it a fake port). The page says `hello` to the iPhone and iPad app as soon as the port is attached, since the app can greet it only once it has spoken |
| `iosapp.js` | what the page does in the app for the iPhone and the iPad beyond the branches on `ios`: sets `html.ios`, tells the app the backdrop of an open modal dialog (`screen.shade`, for the strips around the web view), keeps a focused field in sight when the window changes under it, tells the stylesheets of a keyboard (`html.kb`, `html.kb-tall`, `--vvh`, `--vvt`), and makes the press of a finger lifted on a dialog's button while a field has the keyboard up, which WebKit drops. Two pure rules live here for the tests: `reminderItems` (the reminders the app schedules) and `pausedByLeaving` (WebKit's pause of a picture that left the front, told from the viewer's own; `playercontrols.js` answers the first with `play()`). `ios/MEASURED.md` has the measurements. `theme.js` says the theme setting to the app (`screen.theme`) |
| `androidapp.js` | what the page does in the Android app on a phone or a tablet: sets `html.app`; Back (sent by the app as Escape) closes what is open, leaves the player's pane for the list, and from the list leaves the app; and the page's words with the app over `host.js` (`talkWithApp`), every one of a type: it says `app.now` (what is on, for the playback notification), `app.shape` and `app.art` (the logo or the cover as a small PNG the page itself read), and hears `app.pip` (the picture alone when the app is a small window, `html.pip`), `app.press` (the notification's buttons) and `app.watch` (a reminder's channel when its notification started the app). `android/AGENTS.md` has the app's side |
| `nohover.js` | where nothing hovers (a touch screen), `:hover` is taken out of the stylesheets' selectors when the page loads: a tap leaves the hover on what it touched, and every hover style then read as a state (a white star, a red cross, a grey fold). A new `:hover` rule needs nothing |
| `caret.js` | whether a field may take the caret unasked (`caretWelcome`): not on a touch screen, where it opens the on-screen keyboard, or a picker's menu, nor with a television's remote control |
| `testclock.js` | the visual check's clock: `player.html?testnow=<ms>` starts `Date` at that moment; nothing without the parameter. Keep it the first import of `app.js` |
| `i18n.js`, `locales/` | the interface language, see `locales/AGENTS.md`; `player.html?pseudo=1` pseudo-localises every string (inert without it) |

## Splitting app.js

`app.js` is being split section by section into feature modules
(`recordingsui.js` was the first), with `uv run dev/splitsection.py
"<heading>" js/<module>.js "<header>"` (`--dry` first: it names what
crosses and refuses what cannot). A moved module imports `$` and `el`
from `./dom.js`, and the player's `state` and what app.js builds from
`./state.js`: app.js hands its parts over with `provide()` before the
player starts, so no module imports app.js and app.js is in no import
cycle. The feature modules still import one another (twenty of them form
one strongly connected group), which ES modules resolve as long as nothing
in a module runs while the modules load. Rules for the next ones: move a
whole section (both `/* ---- */` and `/* ==== */` headings bound one, and
nothing in the module may use a `state.js` binding app.js provides while the modules load —
build such objects from `dom.js` only); a variable the other side assigns cannot cross
(give it a function, as `newPlayRun()` for `playRun` and `startReset()` for
`resetting`, or move consecutive sections together so that the variable
stays on one side: `uv run dev/splitsection.py` takes one section, so the
headings in between were masked for the move and put back after it); check every import
form (`import * as store` too), run `node dev/namecheck.mjs` (it finds
exactly that kind of miss), then make sure the module loads at all (a duplicate export is a
SyntaxError that stops the whole player: every scenario then fails at "the
connection"), play a channel, a film and an episode
with the console open and run the scenarios of that feature. A
`ReferenceError` at runtime is the typical miss.

## How code is written here

- **Every module is typed.** Each file here begins with `// @ts-check`
  and carries JSDoc types, and `node dev/typecheck.mjs` checks all of
  them and must report nothing. The shared shapes are typedefs: `Config`,
  `Settings`, `ListItem` in `config.js`; `CatalogueItem`, `Category`,
  `Programme`, `RequestOptions`, `StreamOptions` in `api.js`; `Provider`,
  `Group` in `library.js`; `PlaySpec`, `LoadInfo` in `playback.js`. A cast
  is written `/** @type {T} */ (expr)`, with a comment saying why the
  declared type is wrong unless it only names what an element is; no `any`
  where the shape is known. An element looked up by id and read as what it
  is comes from `dom.js`: `$input`, `$select`, `$dialog`, `$button`. A
  class names its fields in its constructor (not `Object.assign(this, …)`,
  which the checker cannot follow).
- **Extension APIs through `browser.js`** (`api.storage…`), never a bare
  `chrome.` in shared code: Firefox runs the same file.
- **Per-account lists only through `config.js`**: `updatePersonal` takes a
  browser lock so two open tabs do not undo each other's favourites and
  history. Keys are `<name>:<scheme>://<host>:<port>/<user>`. Do not write
  `storage.local` for lists directly.
- **Settings defaults** live in `config.js`; a new setting gets its default
  there, a control in `player.html` (Settings), wiring in `setupui.js`, strings in
  all languages, and a line in `docs/user-guide.md`.
- **Text through `t()`**; static markup through `data-i18n*` attributes.
- **Provider data is untrusted**: names, URLs, EPG text and metadata are
  shown as text (`textContent`, `el()`); markup is written only from icon
  constants (`dev/htmlcheck.mjs` enforces it, and `eval`/`new Function` are
  refused); credentials never appear in what is shown or logged (the
  `noleak` scenario looks), links are built only to
  known services (`titlelinks.js`), and a provider URL is never navigated to.
- **No new permissions** without a reason the stores will accept; the AMO
  reviewer notes (`firefox/reviewer-notes.txt`) must then explain it, and the
  store texts and privacy policy may need a line.
- **Performance**: lists can hold 55,000 items. Anything per row runs on scroll
  frames; cache Intl instances (`format.js`); fetch lazily (`library.js`).
- **Comments explain why** in full sentences, as the surrounding code does.
  Comments are in English.

## Testing a change here

Pure functions (parsers, name tidying, filters, formatters, sync merge) get
cases in `dev/unitcheck.mjs`. Anything that needs the page gets a scenario in
`dev/playcheck.mjs` against `dev/mock/server.mjs`; see `dev/AGENTS.md`.
Playback, storage and permission changes are run in Firefox as well.
