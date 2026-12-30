package com.pranatma.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.UUID;

/** Only a unique, explicitly granted URI can expose an invitation PNG. */
public final class CardProvider extends ContentProvider {
    private static final long LIFETIME = 86400000L;
    static Uri store(Context context, byte[] png) throws IOException {
        File dir = new File(context.getCacheDir(), "cards");
        if (!dir.mkdirs() && !dir.isDirectory()) throw new IOException();
        sweep(context, false);
        File file = new File(dir, UUID.randomUUID() + ".png");
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(png);
        }
        return new Uri.Builder().scheme("content").authority(context.getPackageName() + ".cards")
            .appendPath(file.getName()).build();
    }
    /** Cards name a character and a path day, so they never outlive their use. */
    static void sweep(Context context, boolean all) {
        File[] cards = new File(context.getCacheDir(), "cards").listFiles();
        if (cards != null) for (File f : cards) {
            if ((all || expired(f)) && !f.delete()) f.deleteOnExit();
        }
    }
    private static boolean expired(File file) {
        return System.currentTimeMillis() - file.lastModified() > LIFETIME;
    }
    private File resolve(Uri uri) {
        String name = uri.getLastPathSegment();
        if (name == null || uri.getPathSegments().size() != 1 || !name.matches("[a-f0-9-]{36}[.]png")) return null;
        File file = new File(new File(getContext().getCacheDir(), "cards"), name);
        return file.isFile() && !expired(file) ? file : null;
    }
    @Override public boolean onCreate() {
        new Thread(() -> sweep(getContext(), false)).start();
        return true;
    }
    @Override public String getType(Uri uri) { return "image/png"; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File file = resolve(uri);
        if (file == null || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] args, String order) {
        File file = resolve(uri);
        String[] columns = projection == null
            ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : projection;
        MatrixCursor cursor = new MatrixCursor(columns);
        if (file != null) {
            MatrixCursor.RowBuilder row = cursor.newRow();
            for (String key : columns) {
                if (OpenableColumns.DISPLAY_NAME.equals(key)) row.add("Prāṇātma.png");
                else if (OpenableColumns.SIZE.equals(key)) row.add(file.length());
                else row.add(null);
            }
        }
        return cursor;
    }
    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String selection, String[] args) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues values, String selection, String[] args) { throw new UnsupportedOperationException(); }
}
