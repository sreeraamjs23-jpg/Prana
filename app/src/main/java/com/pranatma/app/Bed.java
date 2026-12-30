package com.pranatma.app;

/** The background of a session, drawn from the recipe the page wrote. Repeats app/sounds.mts step for step. Free of Android classes so tests can run it. */
final class Bed {
    static final int LOOP = 12, RATE = 22050;
    private static final int LAYERS = 48;
    private static final double[][] TONE = {{20, 6000}, {0, 1}, {-1, 1}, {0, 12}, {0, 12}, {0, 12}, {0, 2}};
    private static final double[][] AIR = {{10, 6000}, {20, 10000}, {0, 1}, {-1, 1}, {0, 12}, {0, 1}, {0, 2}, {0, 200}};

    private Bed() {}

    /** Null if any number is missing or out of range. */
    static double[][] parse(String text) {
        String[] layers = text.split(";", -1);
        if (layers.length > LAYERS) return null;
        double[][] all = new double[layers.length][];
        try {
            for (int i = 0; i < layers.length; i++) {
                if (layers[i].isEmpty()) return null;
                char kind = layers[i].charAt(0);
                double[][] limits = kind == 'p' ? TONE : kind == 'a' ? AIR : null;
                String[] numbers = layers[i].substring(1).split(",", -1);
                if (limits == null || numbers.length != limits.length) return null;
                all[i] = new double[limits.length];
                for (int k = 0; k < limits.length; k++) {
                    double n = Double.parseDouble(numbers[k]);
                    if (!(n >= limits[k][0] && n <= limits[k][1])) return null;
                    all[i][k] = n;
                }
                double period = all[i][kind == 'p' ? 3 : 4];
                if (period > 0 && (period < 1 || kind == 'p' && (all[i][5] < .05 || all[i][6] < .005))) return null;
            }
        } catch (NumberFormatException malformed) { return null; }
        return all;
    }

    private static int seed;
    private static double chance() { return (seed = seed * 1664525 + 1013904223) / 2147483648.0; }

    /** One seamless loop as interleaved stereo, at the same level as the page draws it. */
    static synchronized short[] draw(String text) {
        double[][] layers = parse(text);
        if (layers == null) return null;
        int frames = LOOP * RATE;
        float[] left = new float[frames], right = new float[frames];
        seed = 7;
        for (double[] v : layers) {
            boolean tone = v.length == TONE.length;
            double side = (v[tone ? 2 : 3] + 1) * Math.PI / 4, toLeft = Math.cos(side), toRight = Math.sin(side);
            if (tone) {
                double turn = 2 * Math.PI * v[0] / RATE, twice = 2 * Math.cos(turn), a = 0, b = -Math.sin(turn), envelope = 0;
                double level = v[1], decay = v[5], attack = v[6];
                int span = (int) Math.round(v[3] * RATE), offset = (int) Math.round(v[4] * RATE);
                double fall = span > 0 ? Math.exp(-1 / (decay * RATE)) : 1;
                for (int i = 0; i < frames; i++) {
                    double gain = level;
                    if (span > 0) {
                        int at = (i - offset + frames) % span;
                        envelope = at == 0 || i == 0 ? Math.exp(-at / (decay * RATE)) : envelope * fall;
                        gain *= envelope * Math.min(1, at / (attack * RATE)) * (1 - (double) at / span);
                    }
                    left[i] += (float) (a * gain * toLeft);
                    right[i] += (float) (a * gain * toRight);
                    double next = twice * a - b;
                    b = a;
                    a = next;
                }
            } else {
                double open = 1 - Math.exp(-2 * Math.PI * v[1] / RATE), shut = 1 - Math.exp(-2 * Math.PI * v[0] / RATE);
                double period = v[4], depth = v[5], odds = v[7] / RATE, one = 0, two = 0, floor = 0, sum = 0;
                int over = RATE / 2;
                float[] air = new float[frames + over];
                for (int i = 0; i < air.length; i++) {
                    double x = chance();
                    if (odds > 0) x = Math.abs(x) < odds ? chance() * 30 : 0;
                    one += open * (x - one);
                    two += open * (one - two);
                    floor += shut * (two - floor);
                    double y = two - floor;
                    air[i] = (float) y;
                    sum += y * y;
                }
                double even = sum > 0 ? v[2] / Math.sqrt(sum / air.length) : 0;
                for (int i = 0; i < frames; i++) {
                    double y = air[i];
                    if (i < over) y = y * Math.sqrt((double) i / over) + air[frames + i] * Math.sqrt(1 - (double) i / over);
                    if (odds > 0 && even > 0) y = Math.tanh(y * even / v[2] / 4) * 4 * v[2] / even;
                    if (period > 0) y *= 1 - depth * (.5 - .5 * Math.cos(2 * Math.PI * ((double) i / RATE / period + v[6])));
                    left[i] += (float) (y * even * toLeft);
                    right[i] += (float) (y * even * toRight);
                }
            }
        }
        double peak = 0, sum = 0;
        for (int i = 0; i < frames; i++) {
            peak = Math.max(peak, Math.max(Math.abs(left[i]), Math.abs(right[i])));
            sum += (double) left[i] * left[i] + (double) right[i] * right[i];
        }
        double scale = peak > 0 ? Math.min(.5 / peak, .07 / Math.sqrt(sum / frames / 2)) * 32767 : 0;
        short[] pcm = new short[frames * 2];
        for (int i = 0; i < frames; i++) {
            pcm[i * 2] = (short) Math.round(left[i] * scale);
            pcm[i * 2 + 1] = (short) Math.round(right[i] * scale);
        }
        return pcm;
    }

    /** Mixes the loops a little at a time and lets them open and settle with the breath. */
    static final class Breath {
        private short[][] loops;
        private double open, target, pace = 1, fade, veilLeft, veilRight;
        private int at;
        volatile boolean leaving;

        Breath(double open) {
            this.open = this.target = open;
        }
        void use(short[][] loops) { this.loops = loops; }
        synchronized void toward(double target, double seconds) {
            this.target = target;
            pace = Math.max(.15, seconds / 2.5);
        }
        /** False once a farewell has faded to nothing. */
        synchronized boolean fill(short[] out, double level) {
            double share = loops.length > 1 ? .7 : 1, ease = 1 - Math.exp(-1 / (pace * RATE));
            double in = 1.0 / (1.2 * RATE), away = 1.0 / (.4 * RATE);
            double veil = 0;
            for (int i = 0; i < out.length; i += 2) {
                if (i % 128 == 0) veil = 1 - Math.exp(-2 * Math.PI * (500 + 5200 * open * open) / RATE);
                open += ease * (target - open);
                fade = leaving ? Math.max(0, fade - away) : Math.min(1, fade + in);
                double left = 0, right = 0;
                for (short[] loop : loops) {
                    left += loop[at];
                    right += loop[at + 1];
                }
                at = (at + 2) % loops[0].length;
                veilLeft += veil * (left - veilLeft);
                veilRight += veil * (right - veilRight);
                double gain = share * level * open * fade;
                out[i] = clip(veilLeft * gain);
                out[i + 1] = clip(veilRight * gain);
            }
            return !leaving || fade > 0;
        }
        private static short clip(double x) { return (short) Math.max(-32767, Math.min(32767, Math.round(x))); }
    }
}
