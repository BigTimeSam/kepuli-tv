# dev/: tools, tests and looking at the result

Every tool is a single Node 22+ script with no dependencies (Python ones run
with `uv run` and declare their own); each starts with a comment that says
what it does and how to run it. Read that header before using one.

## The tools

| Area | Scripts |
| --- | --- |
| Development loop | `dev.mjs` (the owner's Chrome loop, port 9222: do not run it as an agent), `screenshot.mjs` (Chrome helpers: `ensureChrome`, `openPlayer`, `session`, `capture`) |
| Tests | `unitcheck.mjs`, `playcheck.mjs`, `uicheck.mjs`, `visualcheck.mjs` (the five views in both themes and the narrow channels against `visual/`), and per-area `demuxcheck`, `audiocheck`, `audiofactscheck`, `mediafilterscheck`, `ratingcheck`, `searchnamescheck`, `titlelinkscheck`, `moviedurationcheck` |
| Mock provider | `mock/` (see `mock/AGENTS.md`) |
| Real accounts | `livesoak.mjs`: two live channels side by side for N minutes against the accounts in `~/.config/kepuli-tv/soak-accounts.json`, with every stall, reconnection and give-up timed; the owner's throwaway accounts only, and nothing of them in the repository |
| Translations and texts | `translations.mjs`, `listings.mjs`, `glossarycheck.mjs` (each language's term for the core concepts, `store/i18n-glossary.json`), `translationreview.mjs` (Codex cross-check, see `js/locales/AGENTS.md`), `site.mjs` (README → `docs/index.html`, `docs/pages/*.md` → a guide page each, `docs/pages/<lang>/` → the same in every language, `docs/sitemap.xml`, the bar of the hand-written `docs/privacy/`, `docs/terms/` and `docs/licences/`; `--try <lang>`, `--stale`, `--mark`; a guide with `stores: none` has no store buttons and one with `listed: no` is left out of the lists, the sitemap and the search engines) |
| Packaging | `package.mjs` (allowlist packages from git HEAD; `--zip`, `--worktree`, `--check`: the manifests agree and ask only for the permissions in its `APPROVED`, each with its reason; `--zip` moves older zips from the root into `dist/releases/`), `release.mjs` (is this commit ready to release: every check in one run), `releasenotes.mjs` (a draft of the GitHub release notes from the commits since the last tag, printed for the owner to edit) |
| Stores | `cws-publish.mjs`, `cws-listing-fill.mjs`, `cws-screenshots.mjs`, `cws-auth.mjs`, `amo-publish.mjs`, `amo-screenshots.mjs`, `edge-publish.mjs` (the Chrome package to the Edge Add-ons store, and its descriptions for Partner Center's form) (see `store/AGENTS.md`); `play-publish.mjs` for the Android apps through the Play Console (`android/AGENTS.md`) and `play-api.mjs` for the same through Play's API, once the owner has made its service account (not yet run against Play); `stores.mjs`: the table of which version each store has, and `release --version X.Y.Z`, which takes the release commit to every store with these tools, each only where the store lacks the version, so it is run again after a store that was not ready |
| Pictures and video | `store-screenshots.mjs`, `site-screenshots.mjs` (the website's pictures of the Android apps, into `docs/img/android/`), `demo-video.mjs`, `demo-music.py`, `logos.mjs` (regenerates `js/logoindex.js`) |
| Refactoring | `splitsection.py`: one section of `js/app.js` into a module of its own, imports and exports rewired (see `js/AGENTS.md`) |
| The apps' players | `parity.mjs`: who plays what, the page or an app's own player (Media3, AVPlayer), feature by feature with the files and the scenario of each; `--check` holds the table to what exists, `--changed [REF]` names a change to the page's player since the last tag that an app's player did not follow, and `release.mjs` prints it. A feature that gains a second implementation gets a row |
| Guides | `docscheck.mjs`: every file and command the guides name exists, every tool and module is described, every AGENTS.md has its CLAUDE.md, every relative link lands |
| Safety | `secretcheck.mjs`: run on the staged changes before every commit; `namecheck.mjs`: every name and import in `js/` resolves (TypeScript's checker via npx, names and modules only); `typecheck.mjs`: the typed modules (`// @ts-check` and JSDoc, listed in it and in `js/AGENTS.md`) have no type error at all, with the script-tag globals declared in `types/globals.d.ts`; `htmlcheck.mjs`: markup is written only from icon constants, nothing evaluates a string; `vendorcheck.mjs`: every file in `vendor/` has the SHA-256 and upstream version listed in `vendor/CHECKSUMS` (`--update` after a deliberate upgrade); `freshcheck.mjs`: what is pinned by hand (the players in `vendor/`, FFmpeg, the Cast SDK for iOS, the CI's Chrome and its installer) against its maker's latest release, failing once a newer one that reads a provider's data has been out for 45 days; run nightly in CI |
| Decoders built from FFmpeg | `wasm/` (`build.sh` builds `vendor/ffaudio` and `vendor/ffvideo` from FFmpeg, `verify.mjs` and `verifyvideo.mjs` compare them with ffmpeg itself; see `vendor/AGENTS.md`) |
| iPhone and iPad app | not here: `ios/build.mjs`, `ios/sim.mjs`, `ios/simcheck.mjs` (the app's scenarios in its simulators), `ios/screenshots.mjs` (the App Store's pictures), `ios/release.mjs` (packages, and `status`: what is missing before the App Store) and `ios/vendor.mjs` live with the app (see `ios/AGENTS.md`); its page side is tested here by `playcheck.mjs iosapp` and `unitcheck.mjs` |

When you add a tool: one file, a header comment with its usage lines, no
dependencies, credentials only from `~/.config/kepuli-tv/` (mode 600) or the
environment, and a line in the table above.

Nothing here needs a real provider: the mock server in `dev/mock/` invents a
whole Xtream catalogue (countries, channels with programme data and archive,
films, series with MKV episodes and subtitles, an M3U playlist and a Stalker
portal). Real accounts are for the owner's manual testing only.

## Browsers, ports and profiles

| Port | Who | Profile | Touch? |
| --- | --- | --- | --- |
| 9222 | the owner's development Chrome (`dev/dev.mjs`) | `~/.cache/kepuli-tv-dev` | **no**, read-only probes at most |
| 2828 | the owner's development Firefox (`firefox/dev.mjs`) | `~/.cache/kepuli-tv-firefox` | **no** |
| 9333 (suggested) | your test Chrome | a scratch directory | yes, if free: another agent's session may hold it, and the tools then attach to that browser (`lsof -nP -iTCP:9333 -sTCP:LISTEN`; take another port) |
| 2838 (suggested) | your test Firefox | a scratch directory | yes |
| 9341 | `dev/uicheck.mjs` (`KEPULI_UI_PORT`) | temporary | yes |
| 9370 | `dev/demo-video.mjs` (`KEPULI_VIDEO_PORT`) | temporary | yes |
| 9444 | the Chrome Web Store dashboard Chrome | `~/.config/kepuli-tv/cws-chrome` (signed in) | only through the store tools |
| 8790 / 8791 | mock server / second mock account | | one run at a time |
| 8841 / 8842 | the mock server for the iOS simulators (`KEPULI_MOCK_PORT`; see `ios/AGENTS.md`) | | yes, if free; stop it when done |

Every Chrome tool reads `KEPULI_DEV_PORT` and `KEPULI_DEV_PROFILE` (and
`KEPULI_CHROME` for another browser binary: CI uses Chrome for Testing with
`KEPULI_LOAD_EXTENSION=1`, as branded Chrome on Linux leaves an unpacked
extension's pages blank); Firefox
tools `KEPULI_FIREFOX_PORT` and `KEPULI_FIREFOX_PROFILE`. So a test run that
leaves the owner's browsers alone is:

```
export KEPULI_DEV_PORT=9333 KEPULI_DEV_PROFILE=/tmp/kepuli-agent-profile KEPULI_HEADLESS=1
node dev/playcheck.mjs
```

**Microsoft Edge** runs the Chrome package and the same tools:

```
export KEPULI_CHROME="/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" KEPULI_LANGUAGES=en-GB,en-US,en
export KEPULI_DEV_PORT=9358 KEPULI_DEV_PROFILE=/tmp/kepuli-edge-profile KEPULI_HEADLESS=1
node dev/playcheck.mjs && node dev/uicheck.mjs
```

`KEPULI_LANGUAGES` is what `navigator.languages` says in a profile the
tools create (it is written into the profile before the first start; one
that exists is left alone). Edge needs it: on a Mac set to English
(Finland) Edge says `en-FI` where Chrome says `en-GB`, the player takes
Finland for the viewer's country, and the scenarios that expect the mock's
first country (catchup, listerror, iosapp, the UI check) fail for that
alone. Every scenario passes in Edge 157 with it (2026-11-18).

A Chromium browser on macOS does not look for Cast devices until its Cast
dialog is opened: `watchAvailability` says false before that, in a new
profile above all. The DevTools protocol's `Cast.enable` starts the search
and reports the devices (`Cast.sinksUpdated`), `Cast.setSinkToUse` chooses
one for the next `remote.prompt()`, and `Cast.stopCasting` ends it: that is
how a cast is tested without the dialog. Casting takes over somebody's
television: ask first.

The suite resets the extension's settings and lists in that profile to demo
data, so never point it at a profile someone uses.

## The checks

- `node dev/unitcheck.mjs`: pure functions in Node, a few seconds. Run it
  after every change.
- `node dev/typecheck.mjs`: every error TypeScript finds in the modules
  under `js/` (all of them: each begins with `// @ts-check`), all kinds
  counted. A few seconds; run it after changing a module or its JSDoc.
- `node dev/namecheck.mjs`: undefined names, missing imports and exports,
  use before declaration: what would be a `ReferenceError` or a module that
  does not load. Two seconds; run it after moving or renaming anything.
- `node dev/playcheck.mjs [scenario …]`: about 150 browser scenarios (playback,
  recovery, guide, accounts, recording, the start page…), each against a fresh
  mock server. Run the scenarios near your change while working, and the full
  suite before a release. The scenario list and what each asserts is at the top
  of the file and in `SCENARIOS` at its end; the scenarios themselves are in
  `dev/scenarios/`, a file an area (`playback`, `live`, `recording`,
  `accounts`, `guide`, `browse`, `ui`, `apps`), with what more than one
  area uses in `shared.mjs`. `iosapp` is the page as the
  iPhone and iPad app shows it: it opens `player.html?ios=1`, attaches a
  fake native port to `js/host.js`, and holds when what the app does not
  offer is hidden, the help speaks of an app, `awake`, the reminders and
  the notification switch go over the port, the whole cast course runs
  against the fake (hand-over, a device that fails, what cannot be cast,
  a session that ends, the film the device failed on taking its connection
  back, a stream left during the hand-over stopped once the device has it,
  a film marked seen by the device's "finished" alone and one by its
  place, what ended while the phone slept starting nothing here, one
  failing channel leaving its server's others castable, what the device
  says of the stream before leaving a channel just chosen alone, the Cast
  mark in sight with nothing playing, a page loaded during a session
  keeping the session's words and showing them in a window of one pane, a
  channel chosen as the session ends playing here, an episode that ended
  on the device followed by the next, a server the device failed on at
  once keeping its next channel here, a stream left during a hand-over
  that was then refused, or while its server was still asked about), a
  reminder said in the strip going when its notification is tapped, the
  reminders handed over again at a change of language, a touch on a
  dialog's button with a field in the focus pressing it once, a cancelled
  file picker leaving Settings alone, an account whose address changed
  taking its notifications with it, the subtitles' look
  opens under a finger with no picker in the focus and the text stays
  inside a small picture, the help says what a finger does and folds the keys
  away where nothing hovers, the picture's button, `f`, Escape and a swipe down
  ask the app for full screen with `screen.full` and never the browser,
  the app's `screen` event lays the picture's box clear of the strips it
  names, a lifted finger leaves the button its time, a refused first
  reminder leaves its message standing, the message strip fits a window
  390 px wide, and the layout holds in a phone's window on its
  side (750 × 380, 870 × 400, and 750 × 170 with a keyboard up, where a
  field that had the focus before the window shrank is brought back into
  it; Settings' subtitle preview lying down, and Settings measured again
  when the window is turned upright under it). It fails
  when the `ios` branches are taken out.
  `touchsizes` loads the page under a finger (touch emulation) in a
  tablet's window, an upright phone's and a phone's lying down and
  measures everything that takes a press, view by view: nothing under
  40 × 40 px. `polish` holds the small things a hands-on round found
  (where Settings opens, a port that cannot be one, an account added
  twice, an empty guide, the older days' menu, the picture's box in a
  narrow pane, the bar under the picture).
- `node dev/uicheck.mjs`: layout and navigation regressions, headless,
  temporary profile.
- `node dev/visualcheck.mjs`: the five store views in the dark theme, the
  same five in the light theme (`visual/light-*`) and the channels at 600 px
  wide, the player's pane and the list's (`visual/narrow-*`), taken with the mock
  server's and the page's clocks set to one moment (`KEPULI_MOCK_NOW`,
  `player.html?testnow=`, `js/testclock.js`), compared pixel by pixel with
  `dev/visual/*.png`; what moves by itself (picture, subtitles, progress bars,
  now line) is masked. A failure prints the views and keeps difference images
  (changes in red). When a change to the views is meant, look at the
  differences, run `--update`, and commit the new references with the change.
  The references are macOS renderings; on another system make local ones and
  do not commit them. A view that fails is taken again from the references'
  own commit, checked out in a worktree and run on the same machine; if this
  run matches that one, the machine's rendering drifted rather than the
  code (it did, 2026-11-07), the view passes and the check says to refresh
  the references (`--no-rerun` skips the second run, which doubles the time). The further views come from `store-screenshots.mjs`'s
  `KEPULI_SHOTS_THEME`, `KEPULI_SHOTS_WIDTH` and `KEPULI_SHOTS_VIEWS`;
  without them it takes the store pictures as before. About two minutes;
  pass your own `KEPULI_DEV_PORT` (its default is 9351). It stops when a
  browser already answers on that port, as the playcheck one stays running:
  that one's pictures differ in every view.
- `KEPULI_BROWSER=firefox node dev/playcheck.mjs [scenario]`: the same in
  Firefox through Marionette (opens a window). It runs a test copy of the
  package (`firefox/dist-test/`) whose page loads one module more, so that
  a scenario's `import('./js/…')` reaches the player's own modules (without
  it Marionette got a second, empty copy of each); the add-on has no such
  module. `a11y` reads Chrome's accessibility tree and says SKIP there
  (`CHROME_ONLY`); every other scenario runs in both.
- `node dev/vendorcheck.mjs`: `vendor/` is exactly the third-party code
  listed in `vendor/CHECKSUMS`, hash and upstream version; under a second.
- Smaller checks for one area each: `dev/demuxcheck.mjs`, `dev/audiocheck.mjs`,
  `dev/mediafilterscheck.mjs`, `dev/ratingcheck.mjs`, `dev/searchnamescheck.mjs`,
  `dev/titlelinkscheck.mjs`, `dev/moviedurationcheck.mjs`.

`sh dev/mock/media.sh` must have run once (needs ffmpeg) before anything plays.

Mock behaviour is switched by environment variables read per request, e.g.
`KEPULI_MOCK_LIVE_TS=1` (live as MPEG-TS, needed for recording),
`KEPULI_MOCK_THROTTLE`, `KEPULI_MOCK_BAD_GATEWAY`, `KEPULI_MOCK_FILM_FAILS`, `KEPULI_MOCK_LIMIT`; grep
`process.env.KEPULI_MOCK` in `dev/mock/server.mjs` for the full set, and add
one there when a scenario needs a new kind of misbehaving server.

### Performance

The `perf` scenario serves 50,000 films more (`KEPULI_MOCK_BULK`) and
measures the list's load, the scroll (95th-percentile frame), a search
from the middle of the catalogue and the page's heap, against bounds well
above this machine's numbers (on 2026-11-04: 320 ms, 17 ms, 456 ms, 53 MB;
19 rows in the DOM). It fails on a regression, a list that stops being
virtual, a search that walks the DOM or a leak, and reports the numbers
every run: compare them with these before and after a change to the lists,
search or rows.

`perflive` does the same for 100,000 channels more, dealt to every country
(`KEPULI_MOCK_BULK_LIVE`), under All, and opens a country of some 1,700 in
the guide; `perfplaylist` reads the same channels as a 21 MB playlist file
(201,560 lines) into a new account. On 2026-11-07 in Chrome: the list
1.1 s, a scroll frame 17 ms, a search 227 ms, the guide 28 ms, 55 MB; the
file read and connected in 0.96 s, All in 0.5 s, 58 MB. Firefox has no
`performance.memory`, so its heap reads 0.

The `startup` scenario opens the player three times with the catalogue cache
dropped and three times with it kept, and takes the time from the
navigation to the first channel rows drawn, noted in the page itself (bounds
5 s cold, 3 s warm; on 2026-11-04 the medians were 108 ms cold and 108 ms
warm against the mock's catalogue, so the bounds catch a start that has
begun to wait on something, not a slow day). It also checks that a cold start
really asked the server for the channels.

The `soak` scenario (about four minutes) zaps a channel every 20 s for three
minutes, plays a film with eight seeks, and returns to the first channel;
the JavaScript heap is read after a garbage collection at the start and the
end, in the same state. It fails on more than 20 MB of growth, 300 event
listeners or 3,000 DOM nodes, or a median zap over 8 s. On 2026-11-04: heap
5.1 MB at the start, 6.6 after the zaps, 6.6 after the film, 6.7 at the end
(growth 1.6 MB); DOM nodes 2,877 → 2,884, listeners 344 → 344; zap to
picture 109 ms median, 310 ms at most (polled every 200 ms). A planted leak
of 3 MB a zap failed it at 32 MB of growth. The heap is the page's
JavaScript only: media buffers and decoders live outside it and are not
counted.

### CI

Five workflows in `.github/workflows/`, none with a secret; a token only
reads, but for the two jobs that open an issue, the one that writes
the dependency graph and the one that puts up the site. Every action is pinned to a commit (Dependabot
raises them), and what jobs share is a composite action in
`.github/actions/`: `setup` (Node, the mock server's media from the
cache), `scenarios` (`playcheck` on a virtual screen, with the result on
the run's page), `report` (the issue of a red scheduled run, closed by
the next green one).

| Workflow | What | When |
| --- | --- | --- |
| `.github/workflows/ci.yml` (CI) | the tests, below | every push and pull request, nightly, on demand |
| `.github/workflows/freshness.yml` (Freshness) | `dev/freshcheck.mjs` and `android/enginecheck.mjs`: what is pinned by hand against its maker's latest; an issue when it has fallen behind | nightly, on demand |
| `.github/workflows/dependency-graph.yml` (Dependency graph) | what the Android packages carry (the release runtime classpath, with what each library brings along) told to GitHub, for Dependabot's alerts; the build's own tools are left out, as nothing here can raise a library inside the Android Gradle Plugin | a push to main that changes `android/` |
| `.github/workflows/pages.yml` (Pages) | `docs/` as it is, put on GitHub Pages; in place of GitHub's own build of the branch, whose runner and actions could not be pinned (the repository's Pages source is "GitHub Actions") | a push to main that changes `docs/`, on demand |
| `.github/workflows/codeql.yml` (CodeQL) | static analysis, below | a push to main, pull requests, weekly |

The jobs of CI:

| Job | Runs |
| --- | --- |
| `static` | the Node-only checks: unit, names, types, markup, area checks, listings, translations, the Pages page, the manifests, `vendor/`'s checksums, secrets |
| `chrome` | `uicheck`, and `playcheck` in Chrome for Testing (a pinned build, cached): a smoke set on a push (the general views and each app's page: `iosapp`, `appback`, `appcast`, `remote`, `touchsizes`, `phone`); nightly and on demand every scenario, as three parts side by side (`KEPULI_SHARD=2/3` is every third scenario from the second) |
| `firefox` | `playcheck` in the runner's Firefox through `firefox/marionette.mjs`: a smoke set on a push; the whole suite in two parts, but the six scenarios named in the workflow, which are red in that Firefox and green in a laptop's (`KEPULI_SKIP` leaves scenarios out of a run, and says so) |
| `android` | both Android packages built, the phone's JUnit tests, the packages' permissions |
| `android-emulator` | the phone's app in an emulator with its own player against the mock (`android/emucheck.mjs`): only with the whole suite on demand, not nightly, and not among what `passed` waits for |
| `ios` | the iPhone and iPad app built for the simulator and its XCTest target, on a macOS runner (the app's scenarios, `ios/simcheck.mjs`, stay a laptop's) |
| `passed` ("CI passed") | green only when every job above is: the one check main's branch rule requires, as the browser jobs' parts change name with the kind of run |
| `report` | an issue opened, or added to, when the nightly run is red, and closed when it is green; a run red only because GitHub gave a job no machine (the macOS one, twice in three nights) says nothing either way |

A newer push cancels the run of the one before it. A run on demand is
`gh workflow run CI`, or `-f scenarios="phone focusrings"` for chosen
scenarios, on any branch with `--ref`; `dev/release.mjs` wants the full
run green on the release commit. Keep new checks runnable there: no
secrets, no provider, the mock server only. Look at a red run with
`gh run list` and `gh run view --log-failed`; what failed in the
scenarios is also on the run's page, under each browser job's summary.
A value typed for a run on demand reaches a script through the
environment, never inside its text.

`.github/workflows/codeql.yml` analyses the JavaScript, the Android apps'
Java and the workflows themselves weekly and on what changes main
(`.github/codeql.yml` leaves out `vendor/` and the generated tables); its
findings are under Security > Code scanning. `.github/dependabot.yml`
watches the GitHub Actions and `android/`'s Gradle build; a pull request
of its for the engine or the Cast library is taken as `android/AGENTS.md`
says, not by the merge button alone. `SECURITY.md` is the policy a
reporter reads.

The scenarios run there in a window on a virtual screen (Xvfb with
openbox), not headless. A headless Chrome on the runner has no pointing
device and says `(hover: none)`, so the page gave it a finger's sizes
(`css/last.css`) and ten scenarios that measure a desktop failed there and
passed on a laptop; the virtual screen has a mouse. Neither a launch flag
(`--blink-settings=primaryHoverType…`, which no emulation of touch can then
undo) nor `Emulation.setEmulatedMedia` (which does not move `hover`) was a
way round. `KEPULI_NO_POINTER=1` starts the test browser as such a
pointerless machine, for finding on a laptop what fails only there; what
fails with it is not always what failed on the runner, so a red scenario
is settled by a run of it there.

### Known flakes, not bugs

- After `reminders` nothing went full screen again in the runner's
  Chrome, so `remote` and `remotescrub` failed a hundred scenarios later
  in every full run and passed alone and on a laptop. Found by a run on
  demand that repeated `remote` after each chunk of the suite, then after
  each scenario of the chunk. What the scenario leaves is the window's and
  is not known (not the question about notifications: answered for the
  page, the failure stayed; closing the tab did not help either); a new
  window for the player does help, and a scenario asks the runner for one
  with `newWindowAfter`. When a scenario fails only late in the full run,
  look for what an earlier one left in the browser, this way.
- `uicheck` timed out waiting for the series' covers after "All series"
  in two nightly runs (2026-12-08, 2026-12-17) and once in 45 runs on a
  laptop, with 15 seconds to wait in: not slowness, a list that had no
  covers. Not explained. The failure now says what the page showed (the
  tab, the groups, the list's class and its first row): read it.
- `livebuffering` showed "Playback failed" 37 ms after the press in CI's
  full run of the 1.18.2 commit (Chrome, the first scenario of the second
  part) and passed in the same job run again; three runs as the first
  scenario of a new profile on a laptop passed. Not explained. A failure
  now carries the failure's own sentence: read it before running again.
- `secondpicture` timed out waiting for its first picture twice on
  2026-12-18 (once after several scenarios, once alone) and passed at the
  next try each time. Not explained; the account of one connection may
  still have been counted as taken. A failure now says what the page said
  and what the server counted and refused.
- `record`'s plan step timed out twice around midnight (2026-11-04 00:05) and
  passed at 00:15 on the same code; not explained yet. If it fails, run it
  again, and if it fails away from midnight, it is a real failure.
- Scenarios that fail together with `EADDRINUSE`: a stray mock server holds
  8790 or 8791. Find it with `lsof -nP -iTCP:8790 -sTCP:LISTEN` and stop it if
  it is yours.

## Writing a scenario

Copy the shape of a neighbour in its area's file under `dev/scenarios/`: an
`export async function name(page)` that drives the page with `evaluate`,
`click`, `waitFor`, asserts with a message that says what was seen, returns
`{ ok: true, detail }`, and is imported into `dev/playcheck.mjs` and added
last to `SCENARIOS` there. A helper two areas need goes to
`dev/scenarios/shared.mjs`. Clean up what it changed (settings, storage) in a `finally`.
A regression test must fail without the fix: run it once on the old code.

Interaction details that have mattered:

- Use real input events (`Input.dispatchMouseEvent`) when timing matters;
  `element.click()` skips mousedown and double-click behaviour.
- `userGesture: true` on `Runtime.evaluate` for anything that needs a gesture
  (fullscreen, playback, permissions).
- Fullscreen swallows the second click of a double click; the `clickpause`
  scenario shows how to test it.

## Looking at UI changes

Take screenshots in your own headless Chrome rather than trusting the code:

```
KEPULI_DEV_PORT=9333 KEPULI_DEV_PROFILE=/tmp/kepuli-agent-profile KEPULI_HEADLESS=1 \
KEPULI_SHOTS_DIR=/tmp/kepuli-shots node dev/store-screenshots.mjs
```

gives the five store views at 1280×800 from the mock catalogue. For other
views, write a short driver with `dev/screenshot.mjs`'s `ensureChrome`,
`openPlayer`, `session` and `capture` (store-screenshots.mjs is the example),
set up the state through `chrome.storage.local`, and capture. Check:
alignment of icons and labels, text overflow in the long languages (German,
Finnish, Hungarian), both themes, and a narrow window (600 px) when layout
changed. For text widths, `node dev/playcheck.mjs pseudo` measures the main
views with every string 40 % longer (`player.html?pseudo=1`, see
`js/locales/AGENTS.md`); `KEPULI_OVERFLOW_LANG=de` runs it in a real
language and `KEPULI_PSEUDO_SHOTS=<dir>` keeps the pictures.

Before telling the owner a UI change is done, look at the picture.
