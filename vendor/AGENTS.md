# vendor/: third-party code, shipped as it is

| Path | What | Licence |
| --- | --- | --- |
| `hls.js` | HLS playback | Apache-2.0 |
| `mpegts.js` | MPEG-TS live playback | Apache-2.0 |
| `ffaudio/ffaudio.js`, `ffaudio.wasm` | AC-3, E-AC-3 and DTS decoders and the AAC encoder built from FFmpeg n7.1.1 with Emscripten | LGPL-2.1+ (`COPYING.LGPLv2.1`, `LICENSE`) |
| `ffvideo/ffvideo.js`, `ffvideo.wasm` | the H.264 and MPEG-2 decoders built from the same FFmpeg, for a picture the browser's own decoders do not read, compressed in a recording or played (`js/ffvideo.js`) | LGPL-2.1+ (`COPYING.LGPLv2.1`, `LICENSE`) |

## Rules

- **Keep them current.** These libraries read a provider's streams, and
  nothing updates a file dropped in by hand: `node dev/freshcheck.mjs`
  (nightly, the Freshness workflow) fails once a newer release of hls.js, mpegts.js or of
  FFmpeg's release line has been out for 45 days. An upgrade is a commit of
  its own, with the playback scenarios in both browsers.
- **Do not edit these files.** They are minified builds; a change is a new
  upstream version dropped in whole, with its licence, and noted in the commit.
- **`CHECKSUMS` lists every file here** with its SHA-256 and the upstream
  version it is (read from the file's own version string; for `ffaudio` from
  `dev/wasm/build.sh`). `node dev/vendorcheck.mjs` fails on a changed hash, a
  missing file or one that is not listed, and runs in CI and in
  `node dev/release.mjs`. After a deliberate upgrade run
  `node dev/vendorcheck.mjs --update` and commit `CHECKSUMS` with the files; a
  new library also needs a rule in the tool's `VERSIONS` that reads its
  version. `CHECKSUMS` stays out of the packages, as the guides do.
- `ffaudio` and `ffvideo` are rebuilt only with `dev/wasm/build.sh` (the
  wrappers are `dev/wasm/ffaudio.c` and `dev/wasm/ffvideo.c`, the checks
  `dev/wasm/verify.mjs` and `dev/wasm/verifyvideo.mjs`; `KEPULI_WASM_WHAT`
  builds one of the two). LGPL 2.1 §6 requires
  that a user can relink it, which is why the build is reproducible from the
  repo and why `firefox/amo-source.mjs` puts the full FFmpeg source in the
  AMO source archive. After a rebuild, run `node dev/vendorcheck.mjs --update`,
  `dev/audiocheck.mjs` in both
  browsers and update `firefox/AMO-BUILD.md` and the reviewer notes if the
  build changed.
- A new library needs a reason the stores accept (AMO reviews minified code
  against its source), its licence in `vendor/`, a line in the README's
  Licence section, its line in `CHECKSUMS`, and the allowlist in `dev/package.mjs`.
