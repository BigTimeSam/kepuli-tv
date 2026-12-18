#!/usr/bin/env node
// Every place the player is published, in one table and one command.
//
//   node dev/stores.mjs                      which version each store has, and what waits in review
//   node dev/stores.mjs release --version X.Y.Z [--only github,amo,chrome,edge,play]
//                                            the release commit taken to every store: packages,
//                                            tag and GitHub release, AMO, Chrome Web Store, Edge
//                                            Add-ons, the Android packages and Google Play; then
//                                            the table
//
// A release was a dozen commands typed in order, and a store was left
// behind when one was forgotten or failed (Edge twice, Play built by hand
// each time). `release` runs the same tools the steps under "Release" in
// AGENTS.md name, each only where its store does not have the version
// yet, so it can be run again after a store that was not ready: a store
// that fails is named at the end and does not stop the others.
//
// It releases, so it is run only on the owner's go in the current
// conversation (AGENTS.md, rule 2), and it wants the version typed out:
// --version must be manifest.json's. It refuses a checkout with changes,
// a commit that is not pushed, and missing release notes
// (dist/release-notes.md; for Play dist/android/play/whatsnew-X.Y.Z.txt).
// `node dev/release.mjs` is the question before it: is this commit ready.
//
// What it cannot do is said in the table: the App Store has no release
// yet (ios/RELEASE.md), Edge's API cannot cancel a certification in
// progress, and Play goes through its API only with a service account's
// key (dev/play-api.mjs); without one the bundles are built and the
// console is left to dev/play-publish.mjs.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasKey, publish as playPublish, tracks as playTracks } from './play-api.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8')).version;
/** A tool's output, whatever its exit code: the stores' tools say what they found on both streams. */
const out = (cmd, args, cwd = ROOT) => { const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); return `${r.stdout || ''}${r.stderr || ''}`.trim(); };
const tool = (script, ...args) => out(process.execPath, [join(ROOT, 'dev', script), ...args]);
/** A step shown as it runs; true when it ended well. */
const run = (cmd, args, cwd = ROOT, env = process.env) => spawnSync(cmd, args, { cwd, stdio: 'inherit', env }).status === 0;

/** What each store has: [store, the version users get, what waits]. */
async function table() {
  const rows = [];
  rows.push(['GitHub', out('gh', ['release', 'view', '--json', 'tagName', '-q', '.tagName']).replace(/^v/, '') || 'not known', '']);
  const amo = tool('amo-publish.mjs', 'status').split('\n').map((line) => line.trim().split(/\s+/)).filter((p) => /^\d+\.\d+\.\d+$/.test(p[0]));
  rows.push(['Firefox (AMO)', amo.find((p) => p[1] === 'public')?.[0] || 'not known', amo.filter((p) => p[1] !== 'public' && p[1] !== 'disabled').map((p) => `${p[0]} ${p[1]}`).join(', ')]);
  const cws = tool('cws-publish.mjs', 'status');
  const submitted = cws.match(/submitted:\s+(.*)/)?.[1] ?? '';
  rows.push(['Chrome Web Store', cws.match(/published:\s+\S+ \(([\d.]+)\)/)?.[1] || 'not known', submitted === 'nothing' ? '' : submitted]);
  // Edge's API reads nothing of the store: the package it serves is the one answer there is.
  const edge = tool('edge-publish.mjs', 'verify').match(/the store serves ([\d.]+)/)?.[1];
  rows.push(['Edge Add-ons', edge || 'not known', edge && edge !== version ? `${version} in certification or still a draft: Partner Center says which` : '']);
  if (hasKey()) {
    try {
      for (const t of await playTracks()) rows.push([`Google Play, ${t.track}`, t.releases.filter((r) => r.status === 'completed').map((r) => r.name).join(', ') || 'nothing', t.releases.filter((r) => r.status !== 'completed').map((r) => `${r.name} ${r.status}`).join(', ')]);
    } catch (err) { rows.push(['Google Play', 'not known', err.message.slice(0, 80)]); }
  } else rows.push(['Google Play', 'not known', 'no service account key (dev/play-api.mjs): the Play Console says']);
  rows.push(['App Store', 'not in the store', 'ios/RELEASE.md says what is missing']);
  const wide = Math.max(...rows.map((r) => r[0].length));
  console.log(`\nKepuli-TV ${version} is the checkout's version.\n`);
  for (const [store, has, waits] of rows) console.log(`${store.padEnd(wide)}  ${String(has).padEnd(18)}${has === version ? 'up to date' : ''}${waits ? `${has === version ? '; ' : ''}${waits}` : ''}`);
  return rows;
}

async function release(args) {
  const asked = args[args.indexOf('--version') + 1];
  if (!args.includes('--version') || asked !== version) throw new Error(`say the version being released: --version ${version} (the manifest's)`);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : ['github', 'amo', 'chrome', 'edge', 'play'];
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
  if (git('status', '--porcelain')) throw new Error('the checkout has changes: a release is of a commit');
  git('fetch', '-q');
  if (git('rev-list', '--count', '@{u}..HEAD') !== '0') throw new Error('the commit is not pushed');
  const notes = join(ROOT, 'dist', 'release-notes.md');
  if (!existsSync(notes)) throw new Error('dist/release-notes.md is not written (node dev/releasenotes.mjs drafts it)');
  const zips = ['chrome', 'firefox', 'firefox'].map((store, i) => join(ROOT, `kepuli-tv-${store}-${version}${i === 2 ? '-amo-source' : ''}.zip`));
  const failed = [];
  /** One store's step: skipped when the store has the version, noted when it fails. */
  const step = (name, has, fn) => {
    if (!only.includes(name)) return;
    if (has) { console.log(`\n== ${name}: has ${version} already`); return; }
    console.log(`\n== ${name}`);
    if (!fn()) failed.push(name);
  };

  if (!zips.every(existsSync) || !existsSync(join(ROOT, `kepuli-tv-edge-${version}.zip`))) {
    console.log('\n== packages');
    if (!run(process.execPath, ['dev/package.mjs', '--zip', '--edge']) || !run(process.execPath, ['firefox/amo-source.mjs'])) throw new Error('the packages were not made');
  }
  step('github', out('gh', ['release', 'view', `v${version}`, '--json', 'tagName', '-q', '.tagName']) === `v${version}`, () => {
    if (!git('tag', '--list', `v${version}`)) { git('tag', `v${version}`); git('push', '-q', 'origin', `v${version}`); }
    return run('gh', ['release', 'create', `v${version}`, ...zips, '--title', `Kepuli-TV – IPTV Player ${version}`, '--notes-file', notes]);
  });
  step('amo', new RegExp(`^${version.replaceAll('.', '\\.')}\\s`, 'm').test(tool('amo-publish.mjs', 'status')), () => run(process.execPath, ['dev/amo-publish.mjs']));
  step('chrome', tool('cws-publish.mjs', 'status').includes(`(${version})`), () => run(process.execPath, ['dev/cws-publish.mjs']));
  // Edge says nothing of a version in certification: sent again, it answers that one is in progress, which is said as it is.
  step('edge', tool('edge-publish.mjs', 'verify').includes(`the store serves ${version}`), () => run(process.execPath, ['dev/edge-publish.mjs']));
  if (only.includes('play')) {
    console.log('\n== play');
    const android = join(ROOT, 'android');
    const built = ['mobile', 'tv'].every((kind) => existsSync(join(ROOT, 'dist', 'android', `kepuli-tv-android-${kind}-${version}.aab`)));
    const env = { ...process.env, ANDROID_HOME: process.env.ANDROID_HOME || join(homedir(), 'Library', 'Android', 'sdk') };
    if (!built) {
      const ok = run('./gradlew', ['bundleMobileRelease', 'assembleMobileRelease', 'bundleTvRelease', 'assembleTvRelease', '-q'], android, env);
      if (ok) for (const kind of ['mobile', 'tv']) {
        const from = join(android, 'app', 'build', 'outputs');
        for (const [file, as] of [[`bundle/${kind}Release/app-${kind}-release.aab`, '.aab'], [`apk/${kind}/release/app-${kind}-arm64-v8a-release.apk`, '-arm64.apk'], [`apk/${kind}/release/app-${kind}-armeabi-v7a-release.apk`, '-arm32.apk']]) {
          execFileSync('cp', [join(from, file), join(ROOT, 'dist', 'android', `kepuli-tv-android-${kind}-${version}${as}`)]);
        }
      } else failed.push('play (the Android build)');
    }
    if (!failed.some((f) => f.startsWith('play'))) {
      if (hasKey()) await playPublish().catch((err) => { console.error(err.message); failed.push('play'); });
      else { console.log('The bundles are in dist/android/. No service account key: node dev/play-publish.mjs upload mobile, then tv, and the Play Console for the rest.'); failed.push('play (by hand: no service account key)'); }
    }
  }
  await table();
  console.log(failed.length ? `\nNot done: ${failed.join('; ')}. Run the same command again once it can be: what is published is left alone.` : '\nEvery store has been sent the version.');
  process.exitCode = failed.length ? 1 : 0;
}

try {
  if (process.argv[2] === 'release') await release(process.argv.slice(3));
  else await table();
} catch (err) {
  console.error(`stores: ${err.message}`);
  process.exit(1);
}
