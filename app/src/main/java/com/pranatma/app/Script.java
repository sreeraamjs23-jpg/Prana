package com.pranatma.app;

import java.util.ArrayList;
import java.util.List;

/** The timed cues of one session, as the page wrote them. Free of Android classes so tests can run it. */
final class Script {
    static final int RATE = 44100;
    private static final int LINES = 20000, PARTS = 8;

    /** One cue. Kind is s (say), f (feel), t (tone), n (noise), b (background opens to, seconds), v (recording, level)
     * or a (a breath: 0 in or 2 out, seconds, side, seconds of speech over it). */
    static final class Cue {
        final long at;
        final char kind;
        final String value;
        final float[][] parts;
        Cue(long at, char kind, String value, float[][] parts) {
            this.at = at;
            this.kind = kind;
            this.value = value;
            this.parts = parts;
        }
    }

    final List<Cue> cues = new ArrayList<>();
    /** Recipes for at most two background loops, and how loud they are. */
    String[] bed = {};
    float bedLevel;
    /** The shapes of a breath in and a breath out. Null when breaths are not to be heard. */
    Air[] airs;

    /** Lines read "milliseconds|kind|value" in time order. Returns null if any part is unknown or out of range. */
    static Script parse(String text) {
        if (text == null) return null;
        Script script = new Script();
        if (text.isEmpty()) return script;
        String[] lines = text.split("\n", LINES + 1);
        if (lines.length > LINES) return null;
        try {
            long before = 0;
            for (String line : lines) {
                String[] bits = line.split("\\|", 3);
                long at = Long.parseLong(bits[0]);
                String value = bits[2];
                char kind = bits[1].length() == 1 ? bits[1].charAt(0) : '?';
                if (at < before || at > 86400000L) return null;
                before = at;
                float[][] parts = null;
                if (kind == 'd') {
                    String[] loops = value.split("/", 4);
                    if (script.bed.length > 0 || loops.length < 2 || loops.length > 3) return null;
                    script.bedLevel = within(loops[0], 0, 1);
                    script.bed = java.util.Arrays.copyOfRange(loops, 1, loops.length);
                    for (String loop : script.bed) if (Bed.parse(loop) == null) return null;
                    continue;
                }
                if (kind == 'w') {
                    if (script.airs != null || (script.airs = Air.parse(value)) == null) return null;
                    continue;
                }
                if (kind == 'a') {
                    String[] four = value.split(",", 5);
                    if (script.airs == null || four.length != 4 || !four[0].equals("0") && !four[0].equals("2")) return null;
                    parts = new float[][] {{within(four[0], 0, 2), within(four[1], .1f, 60), within(four[2], -1, 1), within(four[3], 0, 60)}};
                } else if (kind == 'b' || kind == 'v') {
                    String[] pair = value.split(",", 3);
                    if (pair.length != 2 || kind == 'v' && !CLIP.matcher(pair[0]).matches()) return null;
                    parts = new float[][] {kind == 'b' ? new float[] {within(pair[0], 0, 1), within(pair[1], 0, 60)}
                        : new float[] {within(pair[1], 0, 1)}};
                    if (kind == 'v') value = pair[0];
                } else if (kind == 's') {
                    if (value.isEmpty() || value.length() > 40) return null;
                } else if (kind == 'f') {
                    if (Touch.of(value, false) == null) return null;
                } else if (kind == 't' || kind == 'n') {
                    parts = parts(value);
                    if (parts == null) return null;
                } else return null;
                script.cues.add(new Cue(at, kind, value, parts));
            }
        } catch (NumberFormatException | ArrayIndexOutOfBoundsException malformed) { return null; }
        return script;
    }

    private static final java.util.regex.Pattern CLIP = java.util.regex.Pattern.compile("(voice|sounds|sounds/chants)/[a-z_0-9]{1,32}\\.opus");
    private static float within(String text, float low, float high) {
        float n = Float.parseFloat(text);
        if (!(n >= low && n <= high)) throw new NumberFormatException();
        return n;
    }
    /** How far the background has opened by this moment. */
    double opening(long elapsed) {
        double open = .7;
        for (Cue cue : cues) {
            if (cue.at > elapsed) break;
            if (cue.kind == 'b') open = cue.parts[0][0];
        }
        return open;
    }

    private static final float[][] LIMITS = {{20, 6000}, {0, 3}, {.001f, 1.5f}, {.05f, 6.5f}, {0, .35f}, {-1, 1}};

    /** Each part is pitch, delay, attack, length, level and side. */
    private static float[][] parts(String text) {
        String[] voices = text.split(";", -1);
        if (voices.length > PARTS) return null;
        float[][] parts = new float[voices.length][];
        for (int i = 0; i < voices.length; i++) {
            String[] numbers = voices[i].split(",", -1);
            if (numbers.length != LIMITS.length) return null;
            parts[i] = new float[LIMITS.length];
            for (int k = 0; k < LIMITS.length; k++) {
                float n = Float.parseFloat(numbers[k]);
                if (!(n >= LIMITS[k][0] && n <= LIMITS[k][1])) return null;
                parts[i][k] = n;
            }
            if (parts[i][2] >= parts[i][3]) return null;
        }
        return parts;
    }

    /** True when this session has anything to hear. Vibration and words alone never quiet another app. */
    boolean sounds() {
        if (bed.length > 0) return true;
        for (Cue cue : cues) if ("atnv".indexOf(cue.kind) >= 0) return true;
        return false;
    }
    /** The breath that is under way at this moment, or null in a hold or a rest. */
    Cue breath(long elapsed) {
        Cue found = null;
        for (Cue cue : cues) {
            if (cue.at >= elapsed) break;
            if (cue.kind == 'a') found = cue;
        }
        return found != null && elapsed < found.at + found.parts[0][1] * 1000 ? found : null;
    }
    short[] air(Cue cue) {
        float[] p = cue.parts[0];
        return airs[p[0] > 0 ? 1 : 0].draw(p[1], p[2], p[3]);
    }

    /** The first cue that has not happened yet. */
    int next(long elapsed) {
        int i = 0;
        while (i < cues.size() && cues.get(i).at < elapsed) i++;
        return i;
    }

    /** The words that belong to this moment. */
    String words(long elapsed) {
        String words = "Breathe";
        for (Cue cue : cues) {
            if (cue.at > elapsed) break;
            if (cue.kind == 's') words = cue.value;
        }
        return words;
    }

    /** Draws one tone as interleaved stereo. It always starts and ends in silence. */
    static short[] draw(Cue cue) {
        float seconds = 0;
        for (float[] p : cue.parts) seconds = Math.max(seconds, p[1] + p[3]);
        int frames = (int) Math.ceil(seconds * RATE);
        float[] left = new float[frames], right = new float[frames];
        for (float[] p : cue.parts) {
            int from = (int) (p[1] * RATE), length = (int) (p[3] * RATE), attack = Math.max(1, (int) (p[2] * RATE));
            double floor = .0001, level = Math.max(floor * 2, p[4]);
            double rise = Math.pow(level / floor, 1.0 / attack), fall = Math.pow(floor / level, 1.0 / (length - attack));
            double gain = floor, turn = 2 * Math.PI * p[0] / RATE;
            double angle = (p[5] + 1) * Math.PI / 4;
            float toLeft = (float) Math.cos(angle), toRight = (float) Math.sin(angle);
            java.util.Random random = new java.util.Random(7);
            double low = 0, lower = 0, open = 1 - Math.exp(-turn * 2);
            for (int i = 0; i < length && from + i < frames; i++) {
                double wave;
                if (cue.kind == 'n') {
                    low += open * (random.nextDouble() * 2 - 1 - low);
                    lower += open * (low - lower);
                    wave = lower;
                } else wave = Math.sin(turn * i);
                left[from + i] += (float) (wave * gain * toLeft);
                right[from + i] += (float) (wave * gain * toRight);
                gain *= i < attack ? rise : fall;
            }
        }
        short[] pcm = new short[frames * 2];
        for (int i = 0; i < frames; i++) {
            pcm[i * 2] = clip(left[i]);
            pcm[i * 2 + 1] = clip(right[i]);
        }
        return pcm;
    }
    private static short clip(float x) {
        return (short) Math.round(Math.max(-1, Math.min(1, x)) * 32767);
    }
}
