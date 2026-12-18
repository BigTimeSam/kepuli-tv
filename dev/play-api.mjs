#!/usr/bin/env node
// The Android apps' bundles to Google Play through its Developer API (v3).
//
//   node dev/play-api.mjs check                 the bundles, the testers' note and the key; nothing sent
//   node dev/play-api.mjs status                each track's releases: name, state, version codes
//   node dev/play-api.mjs [--tracks internal,alpha]
//                                               the phone's and the television's bundle of the current
//                                               version uploaded and released on those tracks (both by
//                                               default), with the testers' note, in one edit
//
// dev/play-publish.mjs drives the Play Console in a browser and only
// uploads: the release's name and note, its publishing, the promotion to
// the closed track and the sending for review were pressed by hand over
// the DevTools protocol at every release (1.18.2 the last). The API does
// the same in one edit that either goes through whole or not at all.
//
// It wants a service account, which is the owner's to make, once:
//   1. Google Cloud console: a project, "Google Play Android Developer API"
//      enabled, a service account, a JSON key for it.
//   2. Play Console, Users and permissions: invite the service account's
//      address, with "Release apps to testing tracks" for this app.
//   3. The key file as ~/.config/kepuli-tv/play.json (mode 600), or its
//      path in KEPULI_PLAY_KEY. Never in the repository.
//
// The bundles are dist/android/kepuli-tv-android-<mobile|tv>-<version>.aab
// and the note dist/android/play/whatsnew-<version>.txt (its <en-GB>
// block), as the release procedure in android/AGENTS.md makes them.
//
// NOT YET RUN AGAINST PLAY: written from Google's reference on 2026-12-18
// with no service account to try it with. Read what it prints the first
// time, `status` before anything is sent; the console remains the way
// round (dev/play-publish.mjs).

import { createSign } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = 'io.github.bigtimesam.kepulitv';
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}`;
const UPLOAD = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PACKAGE}`;
const KEY = process.env.KEPULI_PLAY_KEY || join(homedir(), '.config', 'kepuli-tv', 'play.json');
const version = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8')).version;
const bundles = ['mobile', 'tv'].map((kind) => join(ROOT, 'dist', 'android', `kepuli-tv-android-${kind}-${version}.aab`));
const notePath = join(ROOT, 'dist', 'android', 'play', `whatsnew-${version}.txt`);

/** Whether a service account's key is there to use. */
export const hasKey = () => existsSync(KEY);

/** What is missing before a publish, as sentences; empty when nothing is. */
export function missing() {
  const out = bundles.filter((file) => !existsSync(file)).map((file) => `${file} is not built`);
  if (!existsSync(notePath)) out.push(`${notePath} is not written`);
  if (!hasKey()) out.push(`no service account key at ${KEY} (see this tool's header)`);
  return out;
}

const b64 = (/** @type {string | Buffer} */ data) => Buffer.from(data).toString('base64url');

/**
 * An access token for the service account: a signed assertion exchanged at
 * Google's token address. RS256 is the one signature Google takes for a
 * service account's assertion; the key is Google's, made in its console.
 */
async function token() {
  const key = JSON.parse(readFileSync(KEY, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3000 }));
  const signature = createSign('RSA-SHA256').update(`${head}.${claim}`).sign(key.private_key).toString('base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${signature}` }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Google refused the service account: ${body.error_description || body.error || res.status}`);
  return body.access_token;
}

/** One call of the API; its answer as JSON, or an error with Google's own words. */
async function call(access, method, url, body, type = 'application/json') {
  const res = await fetch(url, { method, headers: { authorization: `Bearer ${access}`, ...(body ? { 'content-type': type } : {}) }, body: body && type === 'application/json' ? JSON.stringify(body) : body });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url.replace(API, '').replace(UPLOAD, '')}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}

/**
 * Each track's releases as Play has them.
 * @returns {Promise<{ track: string, releases: { name: string, status: string, versionCodes: string[] }[] }[]>}
 */
export async function tracks() {
  const access = await token();
  const edit = await call(access, 'POST', `${API}/edits`, {});
  try {
    return ((await call(access, 'GET', `${API}/edits/${edit.id}/tracks`)).tracks || []).map((t) => ({ track: t.track, releases: t.releases || [] }));
  } finally {
    await call(access, 'DELETE', `${API}/edits/${edit.id}`).catch(() => {});
  }
}

/** The testers' note: the <en-GB> block of the note file. */
const note = () => (readFileSync(notePath, 'utf8').match(/<en-GB>\n?([\s\S]*?)<\/en-GB>/)?.[1] ?? readFileSync(notePath, 'utf8')).trim();

/** Both bundles uploaded and released on the tracks named, in one edit. */
export async function publish(names = ['internal', 'alpha']) {
  const lacking = missing();
  if (lacking.length) throw new Error(lacking.join('; '));
  const access = await token();
  const edit = await call(access, 'POST', `${API}/edits`, {});
  const codes = [];
  for (const file of bundles) {
    console.log(`uploading ${file} (${Math.round(statSync(file).size / 1e6)} MB)…`);
    const up = await call(access, 'POST', `${UPLOAD}/edits/${edit.id}/bundles?uploadType=media`, readFileSync(file), 'application/octet-stream');
    codes.push(String(up.versionCode));
  }
  const release = { name: version, versionCodes: codes, status: 'completed', releaseNotes: [{ language: 'en-GB', text: note() }] };
  for (const track of names) await call(access, 'PUT', `${API}/edits/${edit.id}/tracks/${track}`, { track, releases: [release] });
  await call(access, 'POST', `${API}/edits/${edit.id}:commit`);
  console.log(`Play has ${version} (${codes.join(', ')}) on ${names.join(' and ')}; a closed track goes out once Google has reviewed it.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    if (args[0] === 'check') {
      const lacking = missing();
      for (const line of lacking) console.log(line);
      console.log(lacking.length ? `${lacking.length} thing(s) missing: nothing can be sent` : `${version}: both bundles, the note and the key are there`);
      process.exit(lacking.length ? 1 : 0);
    } else if (args[0] === 'status') {
      for (const t of await tracks()) for (const r of t.releases) console.log(`${t.track.padEnd(12)} ${String(r.name).padEnd(10)} ${r.status.padEnd(11)} ${(r.versionCodes || []).join(', ')}`);
    } else {
      const at = args.indexOf('--tracks');
      await publish(at >= 0 ? args[at + 1].split(',') : undefined);
    }
  } catch (err) {
    console.error(`play-api: ${err.message}`);
    process.exit(1);
  }
}
