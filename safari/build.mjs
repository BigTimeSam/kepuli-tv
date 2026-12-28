#!/usr/bin/env node
// The Safari extension for the Mac, built from the shared source.
//
//   node safari/build.mjs              the extension's files, the Xcode project and the app, for this Mac
//   node safari/build.mjs --project    … without building the app
//   node safari/build.mjs --take-over  … after taking away a copy that another checkout registered
//   node safari/build.mjs --store      the Mac App Store's: a Release archive in dist/safari/, unsigned
//   node safari/build.mjs --unregister every registered copy taken away, and nothing built
//
// Safari takes a web extension only inside an app: Apple's converter
// (xcrun safari-web-extension-converter) wraps the extension's directory in
// an Xcode project with an app and an extension target, and Xcode builds
// the app whose launch registers the extension with Safari. Nothing
// generated is committed; it all goes to safari/dist/, as firefox/dist/ is
// Firefox's:
//   1. extension/   firefox/dist/ (firefox/build.mjs, which also refuses when the two
//                   manifests disagree), with the manifest rewritten for Safari
//   2. project/     the converter's Xcode project, the extension's files copied into it, and
//                   the app's own window (safari/app/) in place of the converter's
//   3. build/       xcodebuild's products: build/Build/Products/Debug/Kepuli-TV.app
//
// The package is Firefox's, not Chrome's: in WebKit a manifest with
// background.service_worker never starts its background and reports no
// error (measured for the iOS app, ios/build.mjs).
//
// SIGNING. With a development team the app is signed by Xcode with the
// team's Apple Development certificate, which a free Apple account gives
// (Xcode, Settings, Apple Accounts, the team, Manage Certificates): Safari
// then takes the extension as it takes any other. The team's identifier is
// read from KEPULI_APPLE_TEAM or ~/.config/kepuli-tv/safari/team, never
// from the repository. Without one the app is signed ad hoc ("-"), and
// Safari loads it only while "Allow unsigned extensions" is on in its
// Developer settings, which it turns off when it quits and asks the
// user's password to turn on again.
//
// THE STORE'S ARCHIVE (--store) is made apart from the copy this Mac's
// Safari runs, in dist/safari/, and leaves that copy alone. It is
// unsigned: it proves that the Release app builds with the version, the
// category and the icon the store asks for. Its signing is not written yet.
//
// ONE COPY. macOS keeps a register of the extensions Safari may load, by
// the path of each built app. Two apps with this extension's identifier in
// it (another checkout's build, or a worktree's) are what Safari crashed
// with, twice, as it turned the extension on (safari/AGENTS.md). So the
// build looks first: a copy registered from anywhere but this checkout
// stops it, and --take-over takes that copy away (out of the register, and
// its generated safari/dist/build deleted, so that nothing finds it
// again) before building here. A rebuild in place is the same copy; turn
// the extension off in Safari first, which `node safari/drive.mjs reload`
// does.
//
// No dependencies beyond Xcode.

import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LPROJ } from '../ios/build.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const STORE = process.argv.includes('--store');
const DIST = STORE ? join(ROOT, 'dist', 'safari') : join(HERE, 'dist');
const EXTENSION = join(DIST, 'extension');
const PROJECT = join(DIST, 'project');
const BUILD = join(DIST, 'build');
const NAME = 'Kepuli-TV';
// The app's identifier, and the extension's under it: macOS refuses an
// embedded extension whose identifier does not begin with its app's, and
// the converter, given one identifier, names the two apart.
const APP_ID = 'io.github.bigtimesam.kepulitv.safari';
const EXTENSION_ID = `${APP_ID}.Extension`;

const fail = (message) => { console.error(message); process.exit(1); };
const run = (command, args, options = {}) => {
  const done = spawnSync(command, args, { encoding: 'utf8', ...options });
  if (done.status !== 0) fail(`${command} ${args.slice(0, 3).join(' ')} … failed:\n${(done.stdout || '') + (done.stderr || '')}`.trimEnd());
  return (done.stdout || '') + (done.stderr || '');
};

/* 0. One copy only. */
const LSREGISTER = '/System/Library/Frameworks/CoreServices.framework/Versions/Current/Frameworks/LaunchServices.framework/Versions/Current/Support/lsregister';
/** The .appex paths macOS has registered for this extension's identifier. */
function registered() {
  const listed = spawnSync('pluginkit', ['-mAvvv', '-p', 'com.apple.Safari.web-extension'], { encoding: 'utf8' }).stdout || '';
  return listed.split(/\n\s*\n/).filter((entry) => entry.includes(`${EXTENSION_ID}(`))
    .map((entry) => (entry.match(/^\s*Path = (.+)$/m) || [])[1]).filter(Boolean);
}
/** A copy out of the register; its built app deleted when it is a safari/dist/build of some checkout. */
function unregister(appex) {
  const app = resolve(appex, '..', '..', '..');
  spawnSync('pluginkit', ['-r', appex]);
  spawnSync(LSREGISTER, ['-u', app]);
  const generated = app.match(/^(.*\/safari\/dist\/build)\//);
  if (generated) rmSync(generated[1], { recursive: true, force: true });
  console.log(`taken away: ${app}${generated ? ', and its build deleted' : ''}`);
}
if (process.argv.includes('--unregister')) {
  const copies = registered();
  copies.forEach(unregister);
  console.log(copies.length ? `${copies.length} copy(ies) of the extension unregistered; Safari no longer has it` : 'no copy of the extension is registered');
  process.exit(0);
}
const elsewhere = STORE ? [] : registered().filter((appex) => !appex.startsWith(BUILD + sep));
if (elsewhere.length) {
  if (!process.argv.includes('--take-over')) {
    fail(`a copy of the extension built elsewhere is registered with macOS:\n  ${elsewhere.join('\n  ')}\n`
      + 'Two copies are what Safari crashed with. Turn the extension off in Safari (node safari/drive.mjs off), then run\n'
      + '  node safari/build.mjs --take-over\nwhich takes that copy away and builds this one.');
  }
  elsewhere.forEach(unregister);
}

/* 1. The extension's files. */
execFileSync(process.execPath, [join(ROOT, 'firefox', 'build.mjs')], { stdio: 'ignore' });
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
cpSync(join(ROOT, 'firefox', 'dist'), EXTENSION, { recursive: true });
const manifestPath = join(EXTENSION, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
// Firefox's own keys mean nothing to Safari.
delete manifest.browser_specific_settings;
// Safari has no `notifications` permission (the converter says so): asked
// for, it can never be granted. A reminder there is the player's own.
manifest.optional_permissions = (manifest.optional_permissions || []).filter((name) => name !== 'notifications');
if (!manifest.optional_permissions.length) delete manifest.optional_permissions;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${relative(ROOT, EXTENSION)}  version ${manifest.version}`);

/* 2. The Xcode project. */
const said = run('xcrun', ['safari-web-extension-converter', EXTENSION, '--project-location', PROJECT, '--app-name', NAME,
  '--bundle-identifier', APP_ID, '--swift', '--macos-only', '--copy-resources', '--no-open', '--no-prompt']);
const warning = said.match(/Warning:[^\n]*\n((?:\t[^\n]*\n?)+)/);
if (warning) console.log(`the converter warns of manifest keys Safari does not know: ${warning[1].trim().split(/\s+/).join(', ')}`);
const projectDir = join(PROJECT, NAME);
const pbx = join(projectDir, `${NAME}.xcodeproj`, 'project.pbxproj');
if (!existsSync(pbx)) fail(`the converter left no project at ${pbx}:\n${said}`);
// The two identifiers, whatever the converter chose: the extension's are
// the ones that end in ".Extension".
writeFileSync(pbx, readFileSync(pbx, 'utf8').replace(/PRODUCT_BUNDLE_IDENTIFIER = "?([^";]+)"?;/g,
  (line, id) => `PRODUCT_BUNDLE_IDENTIFIER = ${/\.Extension$/.test(id) ? EXTENSION_ID : APP_ID};`));
// The app's window is ours: the converter's is in English alone, quits when
// it opens Safari's settings, and has a Help menu with nothing behind it.
const shell = (...path) => join(projectDir, NAME, ...path);
for (const [file, ...to] of [['AppDelegate.swift'], ['ViewController.swift'], ['Script.js', 'Resources'], ['Style.css', 'Resources'], ['Main.html', 'Resources', 'Base.lproj']]) {
  if (!existsSync(shell(...to, file))) fail(`the converter no longer writes ${[...to, file].join('/')}: its window has changed`);
  cpSync(join(HERE, 'app', file), shell(...to, file));
}
// Its words, by language, and the list of languages: what macOS chooses the
// window's language from, and what the App Store says the app speaks.
const { LANGUAGES, loadLanguage, setLanguage, t } = await import('../js/i18n.js');
const words = {};
for (const lang of Object.keys(LANGUAGES)) {
  await loadLanguage(lang);
  setLanguage(lang);
  words[LPROJ[lang] || lang] = Object.fromEntries(['on', 'off', 'open', 'quit'].map((name) => [name, t(`safari.${name}`)]));
}
const info = shell('Info.plist');
run('plutil', ['-replace', 'KepuliWords', '-json', JSON.stringify(words), info]);
run('plutil', ['-replace', 'CFBundleLocalizations', '-json', JSON.stringify(Object.keys(words)), info]);
console.log(`${relative(ROOT, PROJECT)}    the Xcode project`);
if (process.argv.includes('--project')) process.exit(0);

/* 3. The app's settings, for both builds. */
// The oldest macOS is the one whose WebKit is that of the iPhone app's
// oldest iOS: no older Safari has been tried. The build number rises
// with the version, as the iPhone app's does (ios/build.mjs).
const [major, minor, patch] = manifest.version.split('.').map(Number);
const settings = {
  MARKETING_VERSION: manifest.version,
  CURRENT_PROJECT_VERSION: `${major * 10000 + minor * 100 + patch}.1`,
  MACOSX_DEPLOYMENT_TARGET: '26.0',
  INFOPLIST_KEY_LSApplicationCategoryType: 'public.app-category.entertainment',
  INFOPLIST_KEY_ITSAppUsesNonExemptEncryption: 'NO',
};
const given = Object.entries(settings).map(([key, value]) => `${key}=${value}`);

/* 4. The store's archive. */
if (STORE) {
  // The converter's icon is the 128 px one drawn large; the store asks for 1024.
  const icons = join(projectDir, NAME, 'Assets.xcassets', 'AppIcon.appiconset');
  const master = join(DIST, 'icon-1024.png');
  run('xcrun', ['swift', join(ROOT, 'ios', 'icon.swift'), join(ROOT, 'brand', 'tv-master-1024.png'), master]);
  for (const file of readdirSync(icons)) {
    const [, points, scale] = /-(\d+)@(\d)x\.png$/.exec(file) || [];
    if (points) run('sips', ['-z', `${points * scale}`, `${points * scale}`, master, '--out', join(icons, file)]);
  }
  const archive = join(DIST, `${NAME}-${manifest.version}.xcarchive`);
  run('xcodebuild', ['-project', join(projectDir, `${NAME}.xcodeproj`), '-scheme', NAME, '-configuration', 'Release', '-derivedDataPath', BUILD,
    '-destination', 'generic/platform=macOS', '-archivePath', archive, 'CODE_SIGNING_ALLOWED=NO',
    ...given, 'archive'], { maxBuffer: 1 << 28 });
  const plist = (path, key) => run('plutil', ['-extract', key, 'raw', path]).trim();
  const made = join(archive, 'Products', 'Applications', `${NAME}.app`, 'Contents');
  for (const [key, want] of [['CFBundleShortVersionString', settings.MARKETING_VERSION], ['CFBundleVersion', settings.CURRENT_PROJECT_VERSION],
    ['LSMinimumSystemVersion', settings.MACOSX_DEPLOYMENT_TARGET], ['LSApplicationCategoryType', settings.INFOPLIST_KEY_LSApplicationCategoryType]]) {
    const got = plist(join(made, 'Info.plist'), key);
    if (got !== want) fail(`the archive's ${key} is ${got}, not ${want}`);
  }
  // A second registered copy is what Safari crashed with.
  registered().filter((appex) => appex.startsWith(DIST + sep)).forEach((appex) => spawnSync('pluginkit', ['-r', appex]));
  console.log(`${relative(ROOT, archive)}  version ${settings.MARKETING_VERSION} (${settings.CURRENT_PROJECT_VERSION}), unsigned`);
  process.exit(0);
}

/* 5. The app. */
const teamFile = join(homedir(), '.config', 'kepuli-tv', 'safari', 'team');
const team = process.env.KEPULI_APPLE_TEAM || (existsSync(teamFile) ? readFileSync(teamFile, 'utf8').trim() : '');
run('xcodebuild', ['-project', join(projectDir, `${NAME}.xcodeproj`), '-scheme', NAME, '-configuration', 'Debug', '-derivedDataPath', BUILD, ...given,
  ...(team ? ['-allowProvisioningUpdates', 'CODE_SIGN_STYLE=Automatic', `DEVELOPMENT_TEAM=${team}`]
    : ['CODE_SIGN_IDENTITY=-', 'CODE_SIGNING_REQUIRED=NO', 'DEVELOPMENT_TEAM=']), 'build']);
const app = join(BUILD, 'Build', 'Products', 'Debug', `${NAME}.app`);
const appex = join(app, 'Contents', 'PlugIns');
if (!existsSync(app) || !readdirSync(appex).some((name) => name.endsWith('.appex'))) fail(`no app with its extension at ${app}`);
console.log(`safari/dist/build      ${app}${team ? ', signed for the development team' : ', signed ad hoc'}`);
