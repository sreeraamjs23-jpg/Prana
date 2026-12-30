package com.pranatma.app;

/**
 * What the home screen may know: a character, a day and a few counts. Never a note, a feeling,
 * a history entry or a name somebody typed. Pure Java, so tests can run it.
 */
final class WidgetState {
    static final String[] NAMES = {"Agni", "Sūrya", "Ekāgra", "Śānti", "Dhairya", "Ojas"};
    static final int FOLLOW_DAY = 0, LIGHT = 1, DARK = 2;
    static final int SMALL = 0, STANDARD = 1, TALL = 2;

    /** Every value is checked. One bad value refuses the whole update. An empty name means nobody yet. */
    static boolean valid(String name, String title, int day, int totalDays, int cycle, int activeDays, String accent, int look) {
        return (name != null && (name.isEmpty() || indexOf(name) >= 0))
                && title != null && title.length() <= 48 && title.matches("[\\p{L}\\p{M}\\p{N} ,.’'·-]*")
                && totalDays == 21 && day >= 1 && day <= totalDays
                && cycle >= 1 && cycle <= 999
                && activeDays >= 0 && activeDays <= 36600
                && accent != null && accent.matches("#[0-9a-fA-F]{6}")
                && look >= FOLLOW_DAY && look <= DARK;
    }

    static int indexOf(String name) {
        for (int i = 0; i < NAMES.length; i++) if (NAMES[i].equals(name)) return i;
        return -1;
    }

    /** Sizes in dp, as the launcher reports them. Zero means the launcher has not said. */
    static int kind(int width, int height) {
        if (width <= 0 || height <= 0) return STANDARD;
        if (width < 230 || height < 112) return SMALL;
        return height >= 240 ? TALL : STANDARD;
    }

    static boolean light(int look, int hour) {
        return look == LIGHT || (look == FOLLOW_DAY && hour >= 6 && hour < 18);
    }

    static int slot(int hour) {
        return hour < 5 || hour >= 18 ? 2 : hour < 12 ? 0 : 1;
    }

    static String days(int count) {
        return count == 1 ? "1 active day" : count + " active days";
    }

    private WidgetState() {}
}
