package com.pranatma.app;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * Progress as plain files. Android's own backup may carry the one in `backup`. The rest stay on this phone:
 * rescue copies, and the practice that is open now. A whole file changes at once or not at all.
 */
final class Kept {
    static final int LIMIT = 6000000;
    // Matches the only folder named in the backup rules.
    static final String FOLDER = "backup", NAME = "progress.json";

    /** Rescue copies: the last change, a day ago, and just before an update. */
    private static final java.util.List<String> SLOTS = java.util.Arrays.asList("latest", "day", "update");
    private static final String RESCUE = "rescue", OPEN = "open", SESSION = "session.json", CLOCK = "clock";

    private Kept() {}

    static boolean slot(String name) { return SLOTS.contains(name); }
    static boolean keep(File files, String slot, String json) { return slot(slot) && write(files, RESCUE, slot + ".json", json); }
    static String rescue(File files, String slot) { return slot(slot) ? read(files, RESCUE, slot + ".json") : ""; }

    /** Notes the open practice. Nothing, or an empty text, means there is none. */
    static synchronized void open(File files, String json) {
        File folder = new File(files, OPEN);
        new File(folder, CLOCK).delete();
        if (json == null || json.isEmpty()) new File(folder, SESSION).delete();
        else if (json.length() <= 200000) write(files, OPEN, SESSION, json);
    }
    /** How far the open practice has come, and when that was. Small enough to write while the app is closing. */
    static synchronized void mark(File files, long elapsed, long now) {
        File folder = new File(files, OPEN);
        if (!new File(folder, SESSION).exists()) return;
        File draft = new File(folder, CLOCK + ".tmp");
        try (FileOutputStream output = new FileOutputStream(draft)) {
            output.write((elapsed + " " + now).getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) { return; }
        draft.renameTo(new File(folder, CLOCK));
    }
    /** The practice the app was closed on, then the last mark on the next line. */
    static synchronized String opened(File files) {
        String session = read(files, OPEN, SESSION);
        return session.isEmpty() ? "" : session + "\n" + read(files, OPEN, CLOCK);
    }

    static boolean write(File files, String json) { return write(files, FOLDER, NAME, json); }
    static String read(File files) { return read(files, FOLDER, NAME); }

    private static synchronized boolean write(File files, String place, String name, String json) {
        if (json == null || json.length() > LIMIT || !json.startsWith("{")) return false;
        File folder = new File(files, place);
        if (!folder.isDirectory() && !folder.mkdirs()) return false;
        File draft = new File(files, "progress.tmp");
        try (FileOutputStream output = new FileOutputStream(draft)) {
            output.write(json.getBytes(StandardCharsets.UTF_8));
            output.getFD().sync();
        } catch (IOException e) {
            draft.delete();
            return false;
        }
        return draft.renameTo(new File(folder, name));
    }

    private static synchronized String read(File files, String place, String name) {
        try (InputStream input = new FileInputStream(new File(new File(files, place), name))) {
            return text(input);
        } catch (IOException e) {
            return "";
        }
    }

    /** Reads a file someone chose. Anything longer than a real copy is refused. */
    static String text(InputStream input) throws IOException {
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        byte[] buffer = new byte[16384];
        for (int n; (n = input.read(buffer)) != -1;) {
            all.write(buffer, 0, n);
            if (all.size() > LIMIT * 3) throw new IOException("Too long");
        }
        return new String(all.toByteArray(), StandardCharsets.UTF_8);
    }
}
