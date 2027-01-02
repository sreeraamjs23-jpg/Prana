package com.pranatma.app;

/** The sound of one breath, drawn from noise for exactly the seconds it has. Shapes come from app/sounds.mts. Free of Android classes so tests can run it. */
final class Air {
    static final int RATE = 22050;
    static final double Q = 1.5, SPAN = .97, HUSHED = .3;
    private static final int BANDS = 8, POINTS = 11;

    /** How the pitch glides, the airflow over time, and bands of pitch, level and fade. */
    final double[] glide, flow;
    final double[][] bands;
    private Air(double[] glide, double[] flow, double[][] bands) {
        this.glide = glide;
        this.flow = flow;
        this.bands = bands;
    }

    /** The breath in and the breath out. Null if any number is missing or out of range. */
    static Air[] parse(String text) {
        String[] both = text.split("/", -1);
        if (both.length != 2) return null;
        Air[] airs = new Air[2];
        try {
            for (int i = 0; i < 2; i++) {
                String[] parts = both[i].split(";", -1);
                if (parts.length < 3 || parts.length > BANDS + 2) return null;
                double[][] bands = new double[parts.length - 2][];
                for (int k = 0; k < bands.length; k++) bands[k] = numbers(parts[k + 2], new double[][] {{100, 7000}, {0, 1}, {.2, 4}});
                double[][] unit = new double[POINTS][];
                java.util.Arrays.fill(unit, new double[] {0, 1});
                double[] flow = numbers(parts[1], unit);
                if (flow[0] != 0 || flow[POINTS - 1] != 0) return null;
                airs[i] = new Air(numbers(parts[0], new double[][] {{.5, 1.5}, {.5, 1.5}}), flow, bands);
            }
        } catch (NumberFormatException malformed) { return null; }
        return airs;
    }
    private static double[] numbers(String text, double[][] limits) {
        String[] bits = text.split(",", -1);
        if (bits.length != limits.length) throw new NumberFormatException();
        double[] all = new double[bits.length];
        for (int i = 0; i < bits.length; i++) {
            all[i] = Double.parseDouble(bits[i]);
            if (!(all[i] >= limits[i][0] && all[i] <= limits[i][1])) throw new NumberFormatException();
        }
        return all;
    }
    private double airflow(double at) {
        double x = Math.min(1, at / SPAN) * (flow.length - 1);
        int i = Math.min(flow.length - 2, (int) x);
        return flow[i] + (flow[i + 1] - flow[i]) * (x - i);
    }

    /** Interleaved stereo. A spoken word keeps the breath low until `hush` seconds have passed. */
    short[] draw(double seconds, double side, double hush) {
        int frames = (int) Math.round(seconds * RATE), block = 64;
        double[] left = new double[frames], right = new double[frames], noiseLeft = new double[frames], noiseRight = new double[frames];
        java.util.Random random = new java.util.Random(11);
        for (int i = 0; i < frames; i++) {
            double shared = random.nextDouble() * 2 - 1;
            noiseLeft[i] = .8 * shared + .6 * (random.nextDouble() * 2 - 1);
            noiseRight[i] = .8 * shared + .6 * (random.nextDouble() * 2 - 1);
        }
        for (double[] band : bands) {
            double a = 0, c = 0, d = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0;
            double gain = 0, step = 0;
            for (int i = 0; i < frames; i++) {
                if (i % block == 0) {
                    double at = (double) i / frames, turn = 2 * Math.PI * band[0] * (glide[0] + (glide[1] - glide[0]) * at) / RATE;
                    double alpha = Math.sin(turn) / (2 * Q);
                    a = alpha / (1 + alpha);
                    c = 2 * Math.cos(turn) / (1 + alpha);
                    d = (1 - alpha) / (1 + alpha);
                    step = (band[1] * Math.pow(airflow(Math.min(1, at + (double) block / frames)), band[2]) - gain) / block;
                }
                double y = a * (noiseLeft[i] - x2) + c * y1 - d * y2, v = a * (noiseRight[i] - u2) + c * v1 - d * v2;
                x2 = x1; x1 = noiseLeft[i]; y2 = y1; y1 = y;
                u2 = u1; u1 = noiseRight[i]; v2 = v1; v1 = v;
                gain += step;
                left[i] += y * gain;
                right[i] += v * gain;
            }
        }
        short[] pcm = new short[frames * 2];
        double duck = hush > 0 ? HUSHED : 1, rise = 1 - Math.exp(-1 / (.15 * RATE));
        for (int i = 0; i < frames; i++) {
            if (i >= hush * RATE) duck += rise * (1 - duck);
            // The same balance a browser gives a stereo sound that leans to one side.
            double l = left[i], r = right[i], x = (side <= 0 ? side + 1 : side) * Math.PI / 2;
            pcm[i * 2] = clip((side <= 0 ? l + r * Math.cos(x) : l * Math.cos(x)) * duck);
            pcm[i * 2 + 1] = clip((side <= 0 ? r * Math.sin(x) : r + l * Math.sin(x)) * duck);
        }
        return pcm;
    }
    private static short clip(double x) { return (short) Math.round(Math.max(-1, Math.min(1, x)) * 32767); }
}
