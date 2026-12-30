package com.pranatma.app;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** The one file Android's own backup may carry. The whole file changes at once or not at all. */
final class Kept {
    static final int LIMIT = 6000000;
    // Matches the only folder named in the backup rules.
    static final String FOLDER = "backup", NAME = "progress.json";

    private Kept() {}

    static synchronized boolean write(File files, String json) {
        if (json == null || json.length() > LIMIT || !json.startsWith("{")) return false;
        File folder = new File(files, FOLDER);
        if (!folder.isDirectory() && !folder.mkdirs()) return false;
        File draft = new File(files, "progress.tmp");
        try (FileOutputStream output = new FileOutputStream(draft)) {
            output.write(json.getBytes(StandardCharsets.UTF_8));
            output.getFD().sync();
        } catch (IOException e) {
            draft.delete();
            return false;
        }
        return draft.renameTo(new File(folder, NAME));
    }

    static synchronized String read(File files) {
        try (InputStream input = new FileInputStream(new File(new File(files, FOLDER), NAME))) {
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
