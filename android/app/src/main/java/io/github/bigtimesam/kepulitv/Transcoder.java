package io.github.bigtimesam.kepulitv;

import android.content.Context;
import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.transformer.Composition;
import androidx.media3.transformer.DefaultEncoderFactory;
import androidx.media3.transformer.EditedMediaItem;
import androidx.media3.transformer.ExportException;
import androidx.media3.transformer.ExportResult;
import androidx.media3.transformer.Transformer;
import androidx.media3.transformer.VideoEncoderSettings;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * The device's own video encoder, lent to the page.
 *
 * A recording is compressed by the page (js/compress.js) with the
 * browser's decoder and encoder, and the engine here has neither. The
 * device does: Media3's Transformer decodes a piece of video and encodes
 * it again with the hardware. The page cuts a recording's picture into
 * pieces at its key pictures, each a small MP4 of the stream's own
 * pictures, and asks for each to be made smaller; what comes back is an
 * MP4 of the same stretch, which the page lays into the recording with the
 * sound it kept as it was.
 *
 * The pieces go over HTTP on the device's own loopback address, as bytes:
 * the line between the page and the app carries text, and a recording is
 * megabytes a second. The port is the system's choice and a request is
 * answered only with the word the page was given over that line, so
 * another app on the device gets nothing from it.
 *
 *   POST /video?token=…&codec=h264|hevc&bitrate=…&to=…
 *     the body an MP4 piece; `to` in microseconds is where the stretch
 *     wanted of it ends, 0 for its end (a piece holds a little more than
 *     its stretch, for the pictures that lean on the next key picture).
 *     The stretch begins at the piece's time nought: Media3 will not
 *     start elsewhere in a file it cannot seek in. Answered with an MP4
 *     of that stretch, picture only, starting at time nought.
 */
final class Transcoder {
    private static final String TAG = "KepuliTranscoder";

    private final Context context;
    private final ServerSocket server;
    private final String token;
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile boolean closed;

    Transcoder(Context context) throws IOException {
        this.context = context.getApplicationContext();
        byte[] random = new byte[16];
        new SecureRandom().nextBytes(random);
        StringBuilder word = new StringBuilder();
        for (byte b : random) word.append(String.format("%02x", b));
        token = word.toString();
        server = new ServerSocket(0, 4, InetAddress.getByName("127.0.0.1"));
        Thread thread = new Thread(this::serve, "kepuli-transcoder");
        thread.setDaemon(true);
        thread.start();
    }

    int port() { return server.getLocalPort(); }

    String token() { return token; }

    /** The formats the device has an encoder for, by the page's names. */
    static List<String> formats() {
        List<String> out = new ArrayList<>();
        boolean avc = false, hevc = false;
        for (MediaCodecInfo info : new MediaCodecList(MediaCodecList.REGULAR_CODECS).getCodecInfos()) {
            if (!info.isEncoder()) continue;
            for (String type : info.getSupportedTypes()) {
                if (type.equalsIgnoreCase(MimeTypes.VIDEO_H264)) avc = true;
                if (type.equalsIgnoreCase(MimeTypes.VIDEO_H265)) hevc = true;
            }
        }
        if (avc) out.add("h264");
        if (hevc) out.add("hevc");
        return out;
    }

    void close() {
        closed = true;
        try { server.close(); } catch (IOException e) { /* closed already */ }
    }

    private void serve() {
        while (!closed) {
            try (Socket socket = server.accept()) {
                socket.setSoTimeout(30000);
                answer(socket);
            } catch (IOException | RuntimeException e) {
                // Whatever one request does, the next is still answered: any
                // app on the device can connect, and a request made to throw
                // (a length that is no number) must not end the service.
                if (!closed) Log.w(TAG, "a request was not answered", e);
            }
        }
    }

    /** One request at a time: the encoder is one, and the page asks for its pieces in turn. */
    private void answer(Socket socket) throws IOException {
        InputStream in = socket.getInputStream();
        OutputStream out = socket.getOutputStream();
        // The request line and the headers, up to the empty line.
        ByteArrayOutputStream head = new ByteArrayOutputStream();
        int state = 0, b;
        while (state < 4 && (b = in.read()) >= 0) {
            head.write(b);
            state = (b == '\r' && (state == 0 || state == 2)) || (b == '\n' && (state == 1 || state == 3)) ? state + 1 : (b == '\r' ? 1 : 0);
            if (head.size() > 16384) break;
        }
        String[] lines = head.toString("ISO-8859-1").split("\r\n");
        String[] first = lines.length > 0 ? lines[0].split(" ") : new String[0];
        if (first.length < 2) { reply(out, 400, "text/plain", "not a request".getBytes(StandardCharsets.UTF_8)); return; }
        // A page of the extension asks from another origin: the browser asks first whether it may.
        if (first[0].equals("OPTIONS")) { reply(out, 204, null, new byte[0]); return; }
        // The word first: nothing else of a request is read from one who does not know it.
        Uri uri = Uri.parse("http://127.0.0.1" + first[1]);
        if (!token.equals(uri.getQueryParameter("token"))) { reply(out, 403, "text/plain", "no".getBytes(StandardCharsets.UTF_8)); return; }
        long length = 0;
        try {
            for (String line : lines) {
                if (line.regionMatches(true, 0, "content-length:", 0, 15)) length = Long.parseLong(line.substring(15).trim());
            }
        } catch (NumberFormatException e) {
            reply(out, 400, "text/plain", "no length".getBytes(StandardCharsets.UTF_8));
            return;
        }
        if (!first[0].equals("POST") || !"/video".equals(uri.getPath()) || length <= 0 || length > 512L * 1024 * 1024) {
            reply(out, 404, "text/plain", "nothing here".getBytes(StandardCharsets.UTF_8));
            return;
        }
        File dir = new File(context.getCacheDir(), "transcode");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("no room for the piece");
        File piece = new File(dir, "in.mp4"), made = new File(dir, "out.mp4");
        try {
            try (FileOutputStream to = new FileOutputStream(piece)) {
                byte[] buffer = new byte[64 * 1024];
                long left = length;
                while (left > 0) {
                    int n = in.read(buffer, 0, (int) Math.min(buffer.length, left));
                    if (n < 0) throw new IOException("the piece ended early");
                    to.write(buffer, 0, n);
                    left -= n;
                }
            }
            socket.setSoTimeout(0);
            String failed = encode(piece, made,
                    "hevc".equals(uri.getQueryParameter("codec")) ? MimeTypes.VIDEO_H265 : MimeTypes.VIDEO_H264,
                    number(uri, "bitrate", 2_000_000), number(uri, "from", 0), number(uri, "to", 0));
            if (failed != null) { reply(out, 500, "text/plain", failed.getBytes(StandardCharsets.UTF_8)); return; }
            head(out, 200, "video/mp4", made.length());
            try (FileInputStream from = new FileInputStream(made)) {
                byte[] buffer = new byte[64 * 1024];
                int n;
                while ((n = from.read(buffer)) > 0) out.write(buffer, 0, n);
            }
            out.flush();
        } finally {
            piece.delete();
            made.delete();
        }
    }

    private static long number(Uri uri, String name, long otherwise) {
        try {
            String value = uri.getQueryParameter(name);
            return value == null ? otherwise : Long.parseLong(value);
        } catch (NumberFormatException e) {
            return otherwise;
        }
    }

    /**
     * The stretch of a piece decoded and encoded again. Transformer is the
     * main thread's; this one waits for it. Null when it is done, or why
     * it was not.
     */
    private String encode(File piece, File made, String type, long bitrate, long fromUs, long toUs) {
        CountDownLatch done = new CountDownLatch(1);
        String[] failed = { null };
        Transformer[] running = { null };
        main.post(() -> {
            try {
                MediaItem.ClippingConfiguration.Builder stretch = new MediaItem.ClippingConfiguration.Builder().setStartPositionUs(fromUs);
                if (toUs > fromUs) stretch.setEndPositionUs(toUs);
                MediaItem item = new MediaItem.Builder().setUri(Uri.fromFile(piece)).setClippingConfiguration(stretch.build()).build();
                Transformer transformer = new Transformer.Builder(context)
                        .setVideoMimeType(type)
                        // Settings asked for are also what makes it encode at all, where it could have copied.
                        .setEncoderFactory(new DefaultEncoderFactory.Builder(context)
                                .setRequestedVideoEncoderSettings(new VideoEncoderSettings.Builder()
                                        .setBitrate((int) bitrate)
                                        // A constant rate: asked for a variable one, a
                                        // Galaxy Tab S8+'s encoder gave 7.9 megabits a
                                        // second where 2.5 were asked; told to hold the
                                        // rate it gave 2.49.
                                        .setBitrateMode(MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_CBR)
                                        // A key picture this often: where a player can seek to.
                                        .setiFrameIntervalSeconds(4f)
                                        .build())
                                .build())
                        .addListener(new Transformer.Listener() {
                            @Override
                            public void onCompleted(Composition composition, ExportResult result) {
                                done.countDown();
                            }

                            @Override
                            public void onError(Composition composition, ExportResult result, ExportException error) {
                                failed[0] = String.valueOf(error.getMessage()) + (error.getCause() != null ? ": " + error.getCause().getMessage() : "");
                                done.countDown();
                            }
                        })
                        .build();
                running[0] = transformer;
                transformer.start(new EditedMediaItem.Builder(item).setRemoveAudio(true).build(), made.getPath());
            } catch (RuntimeException e) {
                failed[0] = String.valueOf(e.getMessage());
                done.countDown();
            }
        });
        try {
            if (!done.await(15, TimeUnit.MINUTES)) {
                main.post(() -> { if (running[0] != null) running[0].cancel(); });
                return "the encoder did not finish";
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return "interrupted";
        }
        return failed[0];
    }

    private static void head(OutputStream out, int status, String type, long length) throws IOException {
        Map<Integer, String> words = new HashMap<>();
        words.put(200, "OK"); words.put(204, "No Content"); words.put(400, "Bad Request");
        words.put(403, "Forbidden"); words.put(404, "Not Found"); words.put(500, "Internal Server Error");
        String text = "HTTP/1.1 " + status + " " + words.get(status) + "\r\n"
                + "Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Headers: *\r\nAccess-Control-Allow-Methods: POST, OPTIONS\r\n"
                + (type != null ? "Content-Type: " + type + "\r\n" : "")
                + "Content-Length: " + length + "\r\nConnection: close\r\n\r\n";
        out.write(text.getBytes(StandardCharsets.ISO_8859_1));
    }

    private static void reply(OutputStream out, int status, String type, byte[] body) throws IOException {
        head(out, status, type, body.length);
        out.write(body);
        out.flush();
    }
}
