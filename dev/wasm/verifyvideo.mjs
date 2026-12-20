#!/usr/bin/env node
// vendor/ffvideo against ffmpeg itself: the same pictures, byte for byte.
//
//   node dev/wasm/verifyvideo.mjs      (dev/wasm/build.sh --test runs it)
//
// Four streams are made with ffmpeg (which must be installed, with
// libx264): a progressive one, an interlaced one, one with B-pictures,
// whose pictures come out in another order than they are sent, and an
// interlaced MPEG-2 one. Each is
// decoded by the wasm module, a picture of the stream at a time as
// js/compress.js gives them, and every picture's three planes are
// checksummed and compared with ffmpeg's own (`-f framemd5`). MPEG-2's
// arithmetic is not laid down to the bit (its inverse transform may round
// either way, and ffmpeg's own build uses the processor's vector code for
// it): there the pictures are compared sample by sample, and must be
// within one step of each other on average.
//
// x264 writes an interlaced picture as one access unit. A channel that
// sends each field as a picture of its own, which is what the module is
// for, cannot be made here: that was checked by hand against two recorded
// channels (1,082 of 1,101 pictures identical to ffmpeg's, the rest those
// right after the stream was joined mid-way).

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { TsDemuxer, pictureInfo } = await import(join(ROOT, 'js', 'tsdemux.js'));
const m = await (await import(join(ROOT, 'vendor', 'ffvideo', 'ffvideo.js'))).default();

const CASES = [
  ['progressive', ['-vf', 'format=yuv420p'], ['-c:v', 'libx264', '-preset', 'veryfast', '-bf', '0']],
  ['with B-pictures', ['-vf', 'format=yuv420p'], ['-c:v', 'libx264', '-preset', 'medium', '-bf', '3']],
  ['interlaced', ['-vf', 'tinterlace=interleave_top,fieldorder=tff,format=yuv420p', '-r', '25'], ['-c:v', 'libx264', '-preset', 'veryfast', '-flags', '+ilme+ildct', '-x264opts', 'tff=1']],
  ['MPEG-2, interlaced', ['-vf', 'tinterlace=interleave_top,fieldorder=tff,format=yuv420p', '-r', '25'], ['-c:v', 'mpeg2video', '-b:v', '3M', '-bf', '2', '-flags', '+ilme+ildct']],
];
const dir = mkdtempSync(join(tmpdir(), 'kepuli-ffvideo-'));
let failed = 0;
try {
  for (const [name, filter, encoder] of CASES) {
    const file = join(dir, 'case.ts');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=50', '-t', '4', ...filter, ...encoder, '-g', '25', '-f', 'mpegts', file]);
    const reference = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-pix_fmt', 'yuv420p', '-f', 'framemd5', '-'], { encoding: 'utf8' })
      .split('\n').filter((line) => line && !line.startsWith('#')).map((line) => line.split(',').pop().trim());
    const demux = new TsDemuxer();
    const units = [...demux.push(new Uint8Array(readFileSync(file))), ...demux.flush()];
    const video = demux.tracks.find((t) => t.kind === 'video');
    const pid = video.pid;
    const ctx = m._fv_open(video.codec === 'mpeg2' ? 1 : 0);
    const sums = [];
    const loose = video.codec === 'mpeg2';
    // For the loose comparison: ffmpeg's pictures as they are, and how far each of ours is from its own.
    const raw = loose ? execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-pix_fmt', 'yuv420p', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }) : null;
    const apart = [];
    const take = () => {
      while (m._fv_receive(ctx) === 1) {
        const w = m._fv_width(ctx), h = m._fv_height(ctx);
        const hash = createHash('md5');
        let at0 = sums.length * (w * h + 2 * (w >> 1) * (h >> 1)), off = 0;
        for (let p = 0; p < 3; p++) {
          const at = m._fv_plane(ctx, p), stride = m._fv_stride(ctx, p), pw = p ? w >> 1 : w, ph = p ? h >> 1 : h;
          for (let y = 0; y < ph; y++) {
            const row = m.HEAPU8.subarray(at + y * stride, at + y * stride + pw);
            hash.update(row);
            if (raw) for (let x = 0; x < pw; x += 3) off += Math.abs(row[x] - raw[at0 + x]);
            at0 += pw;
          }
        }
        if (raw) apart.push(off / ((w * h * 1.5) / 3));
        sums.push(hash.digest('hex'));
      }
    };
    const seq = {};
    let started = false;
    for (const unit of units) {
      if (unit.pid !== pid) continue;
      if (!started && !pictureInfo(unit.data, video.codec, seq).key) continue;
      started = true;
      const ptr = m._malloc(unit.data.length);
      m.HEAPU8.set(unit.data, ptr);
      m._fv_send(ctx, ptr, unit.data.length, unit.pts);
      m._free(ptr);
      take();
    }
    m._fv_drain(ctx);
    take();
    m._fv_close(ctx);
    const worst = apart.length ? Math.max(...apart) : 0;
    const same = sums.length === reference.length && (loose ? worst < 1 : sums.every((sum, i) => sum === reference[i]));
    console.log(`${same ? 'PASS' : 'FAIL'}  ${name}: ${sums.length} pictures, ffmpeg ${reference.length}${loose ? `, the furthest ${worst.toFixed(3)} of a step from ffmpeg's on average` : same ? ', each the same' : `, ${sums.filter((sum, i) => sum === reference[i]).length} the same`}`);
    if (!same) failed++;
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
