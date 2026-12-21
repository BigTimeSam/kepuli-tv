#!/usr/bin/env node
// Who plays what: the page everywhere, or an app's own player in its place.
//
//   node dev/parity.mjs                 the table
//   node dev/parity.mjs --check         every file and scenario the table names exists
//   node dev/parity.mjs --changed [REF] what changed since REF (the last tag by default), by
//                                       feature: which of its implementations were touched and
//                                       which were not
//
// One page runs in every browser and in the three apps, so most changes
// reach them all by themselves. Playback is the exception: the apps play
// what they can in a player of their own (Media3 in the Android apps,
// AVPlayer on the iPhone and the iPad), and a change to the page's player
// does not touch those. 1.18.2 let a live channel be wound back in the
// page, and the apps' players still had nowhere to wind it: nothing said
// so until it was looked for. This table says, per feature, where each
// app's implementation lives and which scenario proves it, and --changed
// names the implementations a change left alone, to be looked at before a
// release (dev/release.mjs prints it).
//
// A cell is 'page' (the shared page does it there as in a browser), a
// native implementation's files, or 'none' with the reason. Add a row
// when a feature gains a second implementation, and a file when one moves.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const JAVA = 'android/app/src/main/java/io/github/bigtimesam/kepulitv/';
const SWIFT = 'ios/App/Player/';
const ANDROID_PLAYER = [`${JAVA}NativePlayer.java`, `${JAVA}PlayerControls.java`];
const IOS_PLAYER = [`${SWIFT}NativePlayer.swift`, `${SWIFT}NativePlayerView.swift`];
/** The page's side of both apps' players: what is handed over, and what comes back. */
const BRIDGE = ['js/nativeplayer.js'];

/**
 * @typedef {{ files: string[], proof: string[] } | 'page' | { none: string }} Cell
 * @type {{ feature: string, page: { files: string[], proof: string[] }, android: Cell, tv: Cell, ios: Cell }[]}
 * A proof is `<tool>:<scenario>`: playcheck (dev/playcheck.mjs, the page with the app's side played by
 * the scenario), emucheck (android/emucheck.mjs, Media3 itself in an emulator) or simcheck
 * (ios/simcheck.mjs, AVPlayer itself in a simulator).
 */
export const TABLE = [
  {
    feature: 'A live HLS channel plays',
    page: { files: ['js/playback.js'], proof: ['playcheck:m3u'] },
    android: { files: [...ANDROID_PLAYER, ...BRIDGE], proof: ['playcheck:androidplayer', 'emucheck:live'] },
    tv: { files: [...ANDROID_PLAYER, ...BRIDGE, 'js/remote.js'], proof: ['playcheck:androidplayer'] },
    ios: { files: [...IOS_PLAYER, ...BRIDGE], proof: ['simcheck:player'] },
  },
  {
    feature: 'A live channel whose playlist lists hours is wound back',
    page: { files: ['js/playback.js'], proof: ['playcheck:relinker'] },
    android: { files: [...ANDROID_PLAYER, ...BRIDGE], proof: ['playcheck:androidplayer', 'emucheck:wound'] },
    tv: { files: [...ANDROID_PLAYER, ...BRIDGE, 'js/remote.js'], proof: [] },
    ios: { files: [...IOS_PLAYER, ...BRIDGE], proof: ['simcheck:player'] },
  },
  {
    feature: 'A channel behind a relinker plays',
    page: { files: ['js/playback.js', 'js/streamhub.js'], proof: ['playcheck:relinker'] },
    android: 'page',
    tv: 'page',
    ios: 'page',
  },
  {
    feature: 'A film plays (MP4, and Matroska)',
    page: { files: ['js/playback.js', 'js/mp4play.js', 'js/mkv.js', 'js/remux.js'], proof: ['playcheck:resumemkv'] },
    android: { files: [...ANDROID_PLAYER, ...BRIDGE], proof: ['playcheck:androidplayer', 'emucheck:film'] },
    tv: { files: [...ANDROID_PLAYER, ...BRIDGE, 'js/remote.js'], proof: ['playcheck:androidplayer', 'playcheck:remotescrub'] },
    ios: { files: [...IOS_PLAYER, ...BRIDGE], proof: ['simcheck:player', 'simcheck:mkv'] },
  },
  {
    feature: 'A channel\'s archive (catch-up) plays',
    page: { files: ['js/playback.js', 'js/recordingsui.js'], proof: ['playcheck:catchup'] },
    android: { files: [...ANDROID_PLAYER, ...BRIDGE], proof: ['playcheck:androidplayer'] },
    tv: { files: [...ANDROID_PLAYER, ...BRIDGE], proof: ['playcheck:androidplayer'] },
    ios: 'page',
  },
  {
    feature: 'A DASH channel plays',
    page: { files: ['js/playback.js'], proof: ['playcheck:dash'] },
    android: { files: [...ANDROID_PLAYER, 'android/app/build.gradle'], proof: [] },
    tv: { files: [...ANDROID_PLAYER, 'android/app/build.gradle'], proof: [] },
    ios: 'page',
  },
  {
    feature: 'A channel is recorded',
    page: { files: ['js/recorder.js', 'js/streamhub.js', 'js/recordingsui.js'], proof: ['playcheck:record', 'playcheck:relinker'] },
    android: 'page',
    tv: 'page',
    ios: { none: 'the App Store\'s rules do not let an app save a provider\'s video' },
  },
  {
    feature: 'A second picture beside the first',
    page: { files: ['js/playback.js'], proof: ['playcheck:secondpicture'] },
    android: { files: [...ANDROID_PLAYER, ...BRIDGE], proof: ['playcheck:appplayer'] },
    tv: { files: [...ANDROID_PLAYER, ...BRIDGE], proof: [] },
    ios: { files: [...IOS_PLAYER, ...BRIDGE], proof: ['playcheck:appplayer'] },
  },
];

const APPS = /** @type {const} */ (['android', 'tv', 'ios']);
const say = (/** @type {Cell} */ cell) => (cell === 'page' ? 'the page' : 'none' in cell ? `none: ${cell.none}` : `its own player${cell.proof.length ? '' : ' (no scenario)'}`);

/** Every file the table names is there, and every scenario is one of its tool's. */
export function problems() {
  // playcheck's scenarios are in dev/scenarios/, a file an area.
  const scenarios = readdirSync(join(ROOT, 'dev/scenarios')).map((name) => readFileSync(join(ROOT, 'dev/scenarios', name), 'utf8')).join('\n');
  const sources = { playcheck: scenarios, simcheck: readFileSync(join(ROOT, 'ios/simcheck.mjs'), 'utf8'), emucheck: readFileSync(join(ROOT, 'android/emucheck.mjs'), 'utf8') };
  const out = [];
  for (const row of TABLE) {
    for (const cell of [row.page, ...APPS.map((app) => row[app])]) {
      if (cell === 'page' || 'none' in cell) continue;
      for (const file of cell.files) if (!existsSync(join(ROOT, file))) out.push(`${row.feature}: ${file} is not there`);
      for (const proof of cell.proof) {
        const [tool, name] = proof.split(':');
        if (!sources[tool]?.includes(tool === 'emucheck' ? `  async ${name}(` : `async function ${name}(`)) out.push(`${row.feature}: ${tool} has no scenario ${name}`);
      }
    }
  }
  return out;
}

/**
 * The features a set of changed files touches, each with the
 * implementations that were touched and those left alone.
 * @param {string[]} changed
 */
export function touched(changed) {
  const hit = (/** @type {string[]} */ files) => files.some((file) => changed.includes(file));
  const out = [];
  for (const row of TABLE) {
    const sides = [['the page', row.page], ...APPS.map((app) => /** @type {[string, Cell]} */ ([app, row[app]]))]
      .filter(([, cell]) => cell !== 'page' && !('none' in /** @type {object} */ (cell)));
    const did = sides.filter(([, cell]) => hit(/** @type {{files: string[]}} */ (cell).files)).map(([name]) => name);
    // The page's change that an app's player did not follow is what goes
    // unseen: the apps' players share their files across features, so a
    // change to one of them alone would name every row.
    if (!did.includes('the page') || did.length === sides.length) continue;
    out.push({ feature: row.feature, changed: did, alone: sides.filter(([name]) => !did.includes(name)).map(([name]) => name) });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args[0] === '--check') {
    const found = problems();
    for (const line of found) console.error(line);
    console.log(found.length ? `${found.length} thing(s) the table names are missing` : `the table of who plays what holds (${TABLE.length} features)`);
    process.exit(found.length ? 1 : 0);
  } else if (args[0] === '--changed') {
    const git = (/** @type {string[]} */ a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
    const ref = args[1] || git(['describe', '--tags', '--abbrev=0']);
    const changed = [...new Set([...git(['diff', '--name-only', ref]).split('\n'), ...git(['ls-files', '--others', '--exclude-standard']).split('\n')])].filter(Boolean);
    const found = touched(changed);
    if (!found.length) console.log(`since ${ref}: no feature with a player of its own was changed in one place alone`);
    for (const f of found) console.log(`since ${ref}: "${f.feature}" changed in ${f.changed.join(', ')}; not in ${f.alone.join(', ')}: does the change belong there too?`);
  } else {
    for (const row of TABLE) {
      console.log(row.feature);
      console.log(`  browsers       the page (${row.page.proof.join(', ')})`);
      for (const app of APPS) console.log(`  ${app.padEnd(14)} ${say(row[app])}${row[app] !== 'page' && !('none' in row[app]) && row[app].proof.length ? ` (${row[app].proof.join(', ')})` : ''}`);
    }
  }
}
