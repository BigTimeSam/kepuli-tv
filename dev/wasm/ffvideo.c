// FFmpeg's H.264 and MPEG-2 decoders behind a wasm interface.
//
// A recording is compressed by decoding its picture and encoding it again
// (js/compress.js), and the decoding is the browser's own (WebCodecs)
// wherever that reads the stream. Chrome's does not read an interlaced
// channel sent as fields, which every real interlaced channel measured
// is: the graphics card's decoder refuses it and the browser's own gives
// up after a picture or two. FFmpeg's decoder reads those streams, so it
// is taken in for them. MPEG-2, which older channels still send, no
// browser decodes at all; the same library has that decoder too.
//
// A packet in is a whole picture as the stream carries it (Annex B, both
// fields of a picture sent as fields), with its time. A picture out is
// planar 4:2:0 at 8 bits, which is all that is handed on: its three planes
// stay in the decoder's own memory until the next call, and the caller
// copies them out. Pictures come out in the order they are shown.

#include <stdlib.h>
#include <string.h>

#include <emscripten.h>
#include <libavcodec/avcodec.h>
#include <libavutil/frame.h>
#include <libavutil/log.h>
#include <libavutil/mem.h>
#include <libavutil/pixfmt.h>

typedef struct {
    AVCodecContext *dec;
    AVPacket *pkt;
    AVFrame *frame;
    int have;            // a picture is waiting in `frame`
} Ctx;

// The codecs that can be decoded. The numbers belong to this interface,
// not to FFmpeg.
enum { FV_H264 = 0, FV_MPEG2 = 1 };

EMSCRIPTEN_KEEPALIVE
Ctx *fv_open(int which) {
    av_log_set_level(AV_LOG_QUIET);
    const AVCodec *codec = avcodec_find_decoder(which == FV_MPEG2 ? AV_CODEC_ID_MPEG2VIDEO : AV_CODEC_ID_H264);
    if (!codec) return NULL;
    Ctx *c = av_mallocz(sizeof(*c));
    if (!c) return NULL;
    c->dec = avcodec_alloc_context3(codec);
    c->pkt = av_packet_alloc();
    c->frame = av_frame_alloc();
    if (!c->dec || !c->pkt || !c->frame) goto fail;
    // One thread: the module is built without threads, and a decoder that
    // waits for a picture's second field in another thread is what the
    // browser's own gets wrong.
    c->dec->thread_count = 1;
    if (avcodec_open2(c->dec, codec, NULL) < 0) goto fail;
    return c;
fail:
    avcodec_free_context(&c->dec);
    av_packet_free(&c->pkt);
    av_frame_free(&c->frame);
    av_free(c);
    return NULL;
}

EMSCRIPTEN_KEEPALIVE
void fv_close(Ctx *c) {
    if (!c) return;
    avcodec_free_context(&c->dec);
    av_packet_free(&c->pkt);
    av_frame_free(&c->frame);
    av_free(c);
}

// One picture of the stream in. The time is carried through to the picture
// that comes of it; a double holds the stream's 33 bits whole. Negative
// when the decoder would not take it.
EMSCRIPTEN_KEEPALIVE
int fv_send(Ctx *c, const uint8_t *data, int size, double pts) {
    av_packet_unref(c->pkt);
    // The decoder reads a little past the end of what it is given.
    if (av_new_packet(c->pkt, size) < 0) return -1;
    memcpy(c->pkt->data, data, size);
    c->pkt->pts = (int64_t)pts;
    int r = avcodec_send_packet(c->dec, c->pkt);
    av_packet_unref(c->pkt);
    return r < 0 ? -1 : 0;
}

// The stream has ended: what the decoder still holds comes out after this.
EMSCRIPTEN_KEEPALIVE
void fv_drain(Ctx *c) {
    avcodec_send_packet(c->dec, NULL);
}

// The next picture, if one is ready: 1, and its planes are read with the
// calls below until the next fv_receive. 0 when the decoder wants more of
// the stream first, negative when it failed.
EMSCRIPTEN_KEEPALIVE
int fv_receive(Ctx *c) {
    c->have = 0;
    av_frame_unref(c->frame);
    int r = avcodec_receive_frame(c->dec, c->frame);
    if (r == AVERROR(EAGAIN) || r == AVERROR_EOF) return 0;
    if (r < 0) return -1;
    c->have = 1;
    return 1;
}

EMSCRIPTEN_KEEPALIVE int fv_width(Ctx *c) { return c->frame->width; }
EMSCRIPTEN_KEEPALIVE int fv_height(Ctx *c) { return c->frame->height; }
EMSCRIPTEN_KEEPALIVE double fv_pts(Ctx *c) { return (double)c->frame->pts; }
EMSCRIPTEN_KEEPALIVE uint8_t *fv_plane(Ctx *c, int i) { return c->frame->data[i]; }
EMSCRIPTEN_KEEPALIVE int fv_stride(Ctx *c, int i) { return c->frame->linesize[i]; }

// Whether the picture is 4:2:0 at 8 bits, the one form handed on.
EMSCRIPTEN_KEEPALIVE
int fv_plain(Ctx *c) {
    return c->frame->format == AV_PIX_FMT_YUV420P || c->frame->format == AV_PIX_FMT_YUVJ420P;
}

// Whether the picture's two fields were taken apart in time.
EMSCRIPTEN_KEEPALIVE
int fv_interlaced(Ctx *c) {
    return (c->frame->flags & AV_FRAME_FLAG_INTERLACED) != 0;
}

// The shape of a pixel, as two numbers: an SD picture's are not square.
EMSCRIPTEN_KEEPALIVE int fv_sar_num(Ctx *c) { return c->frame->sample_aspect_ratio.num; }
EMSCRIPTEN_KEEPALIVE int fv_sar_den(Ctx *c) { return c->frame->sample_aspect_ratio.den; }

// The picture's colours as the stream names them (H.273's numbers), and
// whether its range is the full one.
EMSCRIPTEN_KEEPALIVE int fv_primaries(Ctx *c) { return c->frame->color_primaries; }
EMSCRIPTEN_KEEPALIVE int fv_transfer(Ctx *c) { return c->frame->color_trc; }
EMSCRIPTEN_KEEPALIVE int fv_matrix(Ctx *c) { return c->frame->colorspace; }
EMSCRIPTEN_KEEPALIVE
int fv_full_range(Ctx *c) {
    return c->frame->color_range == AVCOL_RANGE_JPEG || c->frame->format == AV_PIX_FMT_YUVJ420P;
}
