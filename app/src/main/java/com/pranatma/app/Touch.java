package com.pranatma.app;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Named vibration patterns. The web page can choose one, but can never supply timings. Free of Android classes so tests can run it. */
final class Touch {
    private static final Pattern NAME = Pattern.compile(
        "(?:(inhale|exhale)(?::(spark|giant|alchemist|sentinel|architect|vessel))?|(hold|pause|step|turn|complete|tap|tick|notch|bronze|silver|gold))(?:-(soft|strong))?");
    private static final int SHORTEST = 45, LONGEST = 80, RAMP = 4;
    final long[] timings;
    final int[] levels;

    private Touch(long[] timings, int[] levels) {
        this.timings = timings;
        this.levels = levels;
    }

    /** Silences between the pulses of an inhale. The exhale plays them backwards. */
    private static int[] gaps(String character) {
        if (character == null) return new int[]{90, 90};
        switch (character) {
            case "spark": return new int[]{45, 45, 45};       // quick and light
            case "giant": return new int[]{190};              // two slow steps
            case "alchemist": return new int[]{180, 60};      // scattered, then gathered
            case "sentinel": return new int[]{50, 160, 50};   // paired like a heartbeat
            case "architect": return new int[]{120, 120};     // evenly spaced
            default: return new int[]{30, 30};                // vessel, one long wave
        }
    }

    /** Returns null for anything that is not an exact, known name. */
    static Touch of(String name, boolean amplitudeControl) {
        Matcher m = name == null ? null : NAME.matcher(name);
        if (m == null || !m.matches()) return null;
        boolean soft = "soft".equals(m.group(4)), strong = "strong".equals(m.group(4));
        double scale = soft ? .6 : strong ? 1.6 : 1;
        int peak = soft ? 95 : strong ? 255 : 175;
        String breath = m.group(1);
        if (breath == null) {
            switch (m.group(3)) {
                case "hold": return beats(scale, peak, amplitudeControl, new int[]{50, 110, 35}, new double[]{.6, .4});
                case "pause": return beats(scale, peak, amplitudeControl, new int[]{45}, new double[]{.45});
                case "turn": return beats(scale, peak, amplitudeControl, new int[]{55, 110, 55}, new double[]{.7, .7});
                case "complete": return beats(scale, peak, amplitudeControl, new int[]{60, 130, 80}, new double[]{.7, 1});
                // A new shield: light steps climbing to one firm landing. Each tier adds a step.
                case "bronze": return beats(scale, peak, amplitudeControl, new int[]{22, 178, 60}, new double[]{.35, .8});
                case "silver": return beats(scale, peak, amplitudeControl, new int[]{20, 160, 26, 174, 66}, new double[]{.3, .45, .9});
                case "gold": return beats(scale, peak, amplitudeControl, new int[]{18, 142, 22, 158, 28, 172, 78}, new double[]{.25, .4, .55, 1});
                // A dial clicks lightly on each step and firmly on whole numbers.
                case "tick": return beats(scale, peak, amplitudeControl, new int[]{14}, new double[]{.55});
                case "notch": return beats(scale, peak, amplitudeControl, new int[]{24}, new double[]{.9});
                default: return beats(scale, peak, amplitudeControl, new int[]{45}, new double[]{.7}); // step, tap
            }
        }
        boolean out = "exhale".equals(breath);
        int[] gaps = gaps(m.group(2));
        int pulses = gaps.length + 1;
        int steps = amplitudeControl ? RAMP : 1;
        long[] timings = new long[pulses * steps + gaps.length + 1];
        int[] levels = new int[timings.length];
        int at = 1; // Waveforms open with a silent slot.
        for (int i = 0; i < pulses; i++) {
            int rank = out ? pulses - 1 - i : i;
            if (i > 0) timings[at++] = gaps[out ? gaps.length - i : i - 1];
            long length = Math.round((SHORTEST + (LONGEST - SHORTEST) * (double) rank / (pulses - 1)) * scale);
            for (int k = 0; k < steps; k++) {
                // Motors with amplitude control climb through every pulse. Others only lengthen it.
                double progress = (i * steps + k) / (double) (pulses * steps - 1);
                timings[at] = length / steps;
                levels[at++] = amplitudeControl ? (int) Math.round(peak * (.25 + .75 * (out ? 1 - progress : progress))) : 255;
            }
        }
        return new Touch(timings, levels);
    }

    /** Alternating pulse and silence lengths, with one relative level for each pulse. */
    private static Touch beats(double scale, int peak, boolean amplitudeControl, int[] lengths, double[] weights) {
        long[] timings = new long[lengths.length + 1];
        int[] levels = new int[timings.length];
        for (int i = 0; i < lengths.length; i++) {
            boolean pulse = i % 2 == 0;
            timings[i + 1] = pulse ? Math.round(lengths[i] * scale) : lengths[i];
            if (pulse) levels[i + 1] = amplitudeControl ? (int) Math.round(peak * weights[i / 2]) : 255;
        }
        return new Touch(timings, levels);
    }
}
