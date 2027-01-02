package com.pranatma.app;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.VolumeShaper;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.*;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Carries a session while the app is out of sight or the screen is off. The page writes the cues once.
 * This service then keeps time, plays them and shows player controls until the person ends the session.
 */
public final class SessionService extends Service {
    private static final String CHANNEL = "session", TOGGLE = "com.pranatma.app.TOGGLE", END = "com.pranatma.app.END";
    private static final int NOTICE = 20, DONE = 21;
    private static final long LONGEST_OPEN = 2 * 3600000L, LONGEST_PAUSE = 3600000L, LATE = 400;

    /** What the page asked for. Kept here so that a slow service start loses nothing. All fields belong to the main thread. */
    private static Script script;
    private static String title = "";
    private static long length;
    private static float volume;
    private static long origin, held;
    private static boolean running;
    private static String state = "none";
    private static boolean away, aloud;
    /** The practice ended because nobody was there, not because someone chose to. */
    private static boolean lapsed;
    private static SessionService live;
    private static Runnable changed;

    private final Handler clock = new Handler(Looper.getMainLooper());
    private final Map<String, short[]> drawn = new LinkedHashMap<>(16, .75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, short[]> eldest) { return size() > 8; }
    };
    private HandlerThread hands;
    private Handler sound;
    private volatile AudioTrack track;
    /** A bowl and a voice may overlap. Two voices never do. */
    private final MediaPlayer[] clips = new MediaPlayer[2];
    private volatile Bed.Breath bed;
    private MediaSession media;
    private PowerManager.WakeLock awake;
    private android.graphics.Bitmap art;
    private int at;
    private long marked;
    private final BroadcastReceiver unplugged = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) { if (running && volume > 0) toggle(); }
    };

    /** Starts, replaces, pauses or resumes. Returns false when this phone will not allow it. */
    static boolean carry(Context context, String name, Script cues, long elapsed, long total, float loudness, boolean run, boolean anyway) {
        title = name;
        lapsed = false;
        script = cues;
        length = total;
        volume = loudness;
        aloud = anyway;
        held = elapsed;
        origin = SystemClock.elapsedRealtime() - elapsed;
        running = run;
        state = run ? "running" : "paused";
        if (live != null) {
            live.follow();
            return true;
        }
        try {
            context.startForegroundService(new Intent(context, SessionService.class));
            return true;
        } catch (RuntimeException refused) { // Android may refuse a start from the background.
            state = "none";
            running = false;
            return false;
        }
    }
    static void drop(Context context) {
        if ("done".equals(state)) { state = "none"; return; } // The closing notice stays until the app is opened.
        mark(context);
        state = "none";
        running = false;
        if (live != null) live.close();
    }
    static long elapsed() {
        long now = running ? SystemClock.elapsedRealtime() - origin : held;
        return length > 0 ? Math.min(now, length) : now;
    }
    static String report() { return state + " " + elapsed() + (lapsed ? " lapsed" : ""); }
    /** Writes the time down, so that it survives even if Android closes the whole app next. */
    private static void mark(Context context) {
        if ("running".equals(state) || "paused".equals(state)) Kept.mark(context.getFilesDir(), elapsed(), System.currentTimeMillis());
    }
    /** The page plays its own cues while it is on screen. */
    static void away(Context context, boolean left) {
        away = left;
        if (!left) context.getSystemService(NotificationManager.class).cancel(DONE);
        if (live != null && !left) live.quiet();
        if (live != null && left) live.background();
    }
    /** A silent phone keeps the guide quiet unless the person asked to hear it. Headphones disturb nobody. */
    static boolean heard(AudioManager audio, boolean anyway) {
        if (anyway || audio.getRingerMode() == AudioManager.RINGER_MODE_NORMAL) return true;
        for (AudioDeviceInfo out : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) switch (out.getType()) {
            case AudioDeviceInfo.TYPE_WIRED_HEADSET: case AudioDeviceInfo.TYPE_WIRED_HEADPHONES: case AudioDeviceInfo.TYPE_USB_HEADSET:
            case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP: case AudioDeviceInfo.TYPE_HEARING_AID: case AudioDeviceInfo.TYPE_BLE_HEADSET:
                return true;
            default:
        }
        return false;
    }
    static void listen(Runnable listener) { changed = listener; }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onCreate() {
        super.onCreate();
        live = this;
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Practice in progress", NotificationManager.IMPORTANCE_LOW);
        channel.setDescription("Pause, resume or end the practice you started.");
        channel.setShowBadge(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        channel.setSound(null, null);
        channel.enableVibration(false);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        hands = new HandlerThread("cues", android.os.Process.THREAD_PRIORITY_AUDIO);
        hands.start();
        sound = new Handler(hands.getLooper());
        awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "pranatma:session");
        awake.setReferenceCounted(false);
        int hour = java.time.LocalTime.now().getHour();
        art = Reminders.picture(this, hour < 12 ? 0 : hour < 18 ? 1 : 2, false);
        media = new MediaSession(this, "Prāṇātma");
        media.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { if (!running) toggle(); }
            @Override public void onPause() { if (running) toggle(); }
            @Override public void onStop() { end(); }
            @Override public void onCustomAction(String action, Bundle extras) { if (END.equals(action)) end(); }
        });
        media.setActive(true);
        IntentFilter noisy = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(unplugged, noisy, RECEIVER_NOT_EXPORTED);
        else registerReceiver(unplugged, noisy);
    }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        String action = intent == null ? null : intent.getAction();
        live = this;
        // Android expects every started service to show its notice, even one that is about to close.
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTICE, notice(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NOTICE, notice());
        } catch (RuntimeException refused) {
            state = "none";
            running = false;
            stopSelf();
            tell();
            return START_NOT_STICKY;
        }
        if (END.equals(action)) end();
        else if ("none".equals(state) || script == null) close();
        else if (TOGGLE.equals(action)) toggle();
        else follow();
        return START_NOT_STICKY;
    }

    /** Swiping the app away closes the page that keeps History, so the session ends with it. */
    @Override public void onTaskRemoved(Intent root) { lapse(); }

    @Override public void onDestroy() {
        clock.removeCallbacksAndMessages(null);
        quiet();
        unregisterReceiver(unplugged);
        media.release();
        awake.release();
        hands.quitSafely();
        if (live == this) live = null;
        super.onDestroy();
    }

    private void toggle() {
        if (running) {
            held = elapsed();
            running = false;
            state = "paused";
            quiet();
            mark(this);
        } else {
            origin = SystemClock.elapsedRealtime() - held;
            running = true;
            state = "running";
        }
        follow();
        tell();
    }
    private void lapse() {
        lapsed = true;
        end();
    }
    private void end() {
        mark(this);
        held = elapsed(); // The page keeps the minutes that were practised.
        state = "none";
        running = false;
        tell();
        close();
    }
    private void close() {
        if (live == this) live = null;
        clock.removeCallbacksAndMessages(null);
        quiet();
        awake.release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }
    private void tell() { if (changed != null) changed.run(); }

    /** Lines the timers up with the current state. Safe to call at any time. */
    private void follow() {
        clock.removeCallbacksAndMessages(null);
        if (script == null) return;
        show();
        if (!running) {
            quiet();
            awake.release();
            clock.postDelayed(this::lapse, LONGEST_PAUSE);
            return;
        }
        long left = (length > 0 ? length : LONGEST_OPEN) - elapsed();
        awake.acquire(Math.max(0, left) + 60000);
        at = script.next(elapsed());
        background();
        step();
    }
    private void step() {
        if (!running || script == null) return;
        // A phone call pauses the practice. The person resumes when ready.
        AudioManager audio = getSystemService(AudioManager.class);
        int mode = audio == null ? AudioManager.MODE_NORMAL : audio.getMode();
        if (away && (mode == AudioManager.MODE_RINGTONE || mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION)) {
            toggle();
            return;
        }
        long now = SystemClock.elapsedRealtime() - origin;
        if (Math.abs(now - marked) >= 5000) { marked = now; mark(this); }
        boolean said = false;
        while (at < script.cues.size() && script.cues.get(at).at <= now) {
            Script.Cue cue = script.cues.get(at++);
            if (cue.kind == 's') said = true;
            else if (cue.kind == 'b') {
                Bed.Breath breath = bed;
                if (breath != null) breath.toward(cue.parts[0][0], cue.parts[0][1]);
            }
            else if (away && now - cue.at < LATE) perform(cue);
        }
        if (length > 0 && now >= length) { complete(); return; }
        if (length == 0 && now >= LONGEST_OPEN) { toggle(); return; }
        // Nobody reads the notice while the screen is off.
        if (said && getSystemService(PowerManager.class).isInteractive()) show();
        long next = at < script.cues.size() ? script.cues.get(at).at : length > 0 ? length : now + 5000;
        if (length > 0) next = Math.min(next, length);
        clock.postDelayed(this::step, Math.max(1, Math.min(next - now, 5000)));
    }
    private void complete() {
        mark(this);
        held = length;
        running = false;
        state = "done";
        if (live == this) live = null; // A new session must start the service afresh.
        clock.removeCallbacksAndMessages(null);
        settle();
        if (away) {
            Notification.Builder note = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_pause_lotus).setColor(0xFFD99B52).setContentTitle("Practice complete")
                .setContentText(title + " · " + time(length)).setContentIntent(open()).setAutoCancel(true)
                .setVisibility(Notification.VISIBILITY_PUBLIC);
            try {
                getSystemService(NotificationManager.class).notify(DONE, note.build());
            } catch (SecurityException ignored) {
                // The practice is still saved.
            }
        }
        tell();
        // The closing vibration and bell need a moment before the phone may sleep.
        stopForeground(STOP_FOREGROUND_REMOVE);
        clock.postDelayed(this::stopSelf, 4000);
    }

    private void perform(Script.Cue cue) {
        if (cue.kind == 'f') {
            Buzz.play(this, cue.value);
            return;
        }
        AudioManager audio = getSystemService(AudioManager.class);
        if (volume <= 0 || audio == null || !heard(audio, aloud)) return;
        if (cue.kind == 'v') {
            sound.post(() -> recording(cue));
            return;
        }
        sound.post(() -> {
            try {
                String key = cue.kind + cue.value;
                short[] pcm = drawn.get(key);
                if (pcm == null) drawn.put(key, pcm = Script.draw(cue));
                AudioTrack next = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                    .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(Script.RATE).setChannelMask(AudioFormat.CHANNEL_OUT_STEREO).build())
                    .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.length * 2).build();
                next.write(pcm, 0, pcm.length);
                next.setVolume(volume);
                AudioTrack last = track;
                track = next;
                fade(last);
                next.play();
            } catch (RuntimeException ignored) {
                // Timing and vibration carry on without sound.
            }
        });
    }
    /** A bowl rings on under the next one instead of being cut. */
    private void fade(AudioTrack last) {
        if (last == null) return;
        try {
            last.createVolumeShaper(new VolumeShaper.Configuration.Builder().setDuration(500)
                .setCurve(new float[] {0, 1}, new float[] {1, 0}).build()).apply(VolumeShaper.Operation.PLAY);
            sound.postDelayed(last::release, 560);
        } catch (RuntimeException unsupported) { last.release(); }
    }
    private void recording(Script.Cue cue) {
        int lane = cue.value.startsWith("voice/") ? 1 : 0;
        if (clips[lane] != null) clips[lane].release();
        clips[lane] = null;
        try (android.content.res.AssetFileDescriptor file = getAssets().openFd(cue.value)) {
            MediaPlayer next = new MediaPlayer();
            clips[lane] = next;
            next.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            next.setDataSource(file.getFileDescriptor(), file.getStartOffset(), file.getLength());
            next.setVolume(volume * cue.parts[0][0], volume * cue.parts[0][0]);
            next.prepare();
            next.start();
        } catch (java.io.IOException | RuntimeException missing) {
            // A build without this recording stays silent here.
        }
    }

    private static final Map<String, short[]> LOOPS = new LinkedHashMap<>();
    private static short[][] loops(String[] texts) {
        synchronized (LOOPS) {
            LOOPS.keySet().retainAll(java.util.Arrays.asList(texts));
            short[][] all = new short[texts.length][];
            for (int i = 0; i < texts.length; i++) {
                all[i] = LOOPS.get(texts[i]);
                if (all[i] == null) LOOPS.put(texts[i], all[i] = Bed.draw(texts[i]));
            }
            return all;
        }
    }
    /** Draws the background while the app is still open, and plays it once the page is out of sight. */
    private void background() {
        Script mine = script;
        if (!running || mine == null || mine.bed.length == 0 || volume <= 0 || bed != null) return;
        AudioManager audio = getSystemService(AudioManager.class);
        boolean play = away && audio != null && heard(audio, aloud);
        float level = volume * mine.bedLevel;
        // The place is marked at once, so that a second call cannot start a second player.
        Bed.Breath next = play ? new Bed.Breath(mine.opening(elapsed())) : null;
        if (play) bed = next;
        Thread player = new Thread(() -> {
            AudioTrack out = null;
            try {
                short[][] loops = loops(mine.bed);
                if (next == null) return;
                android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_AUDIO);
                next.use(loops);
                int least = AudioTrack.getMinBufferSize(Bed.RATE, AudioFormat.CHANNEL_OUT_STEREO, AudioFormat.ENCODING_PCM_16BIT);
                out = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                    .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(Bed.RATE).setChannelMask(AudioFormat.CHANNEL_OUT_STEREO).build())
                    .setTransferMode(AudioTrack.MODE_STREAM).setBufferSizeInBytes(Math.max(least, 16384) * 2).build();
                out.play();
                short[] slice = new short[2048];
                while (next.fill(slice, level)) if (out.write(slice, 0, slice.length) < 0) break;
            } catch (RuntimeException | OutOfMemoryError ignored) {
                // Cues, timing and vibration carry on without a background.
            } finally {
                if (out != null) out.release();
            }
        }, "background");
        player.setDaemon(true);
        player.start();
    }
    private void settle() {
        Bed.Breath now = bed;
        bed = null;
        if (now != null) now.leaving = true;
    }
    private void quiet() {
        settle();
        sound.post(() -> {
            for (int lane = 0; lane < 2; lane++) {
                if (clips[lane] != null) clips[lane].release();
                clips[lane] = null;
            }
            AudioTrack last = track;
            track = null;
            if (last == null) return;
            last.setVolume(0);
            last.release();
        });
    }

    private void show() {
        try {
            getSystemService(NotificationManager.class).notify(NOTICE, notice());
        } catch (SecurityException ignored) {
            // The session carries on without a visible notice.
        }
    }
    private PendingIntent open() {
        return PendingIntent.getActivity(this, 60, new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private Notification.Action action(int icon, String label, String name) {
        PendingIntent tap = PendingIntent.getService(this, 0, new Intent(this, SessionService.class).setAction(name),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this, icon), label, tap).build();
    }
    private static String time(long ms) {
        long seconds = (ms + 999) / 1000;
        return seconds / 60 + ":" + (seconds % 60 < 10 ? "0" : "") + seconds % 60;
    }
    private Notification notice() {
        long now = elapsed();
        String words = running ? script == null ? "Breathe" : script.words(now)
            : "Paused" + (length > 0 ? " · " + time(length - now) + " left" : "");
        MediaMetadata.Builder about = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, title).putString(MediaMetadata.METADATA_KEY_ARTIST, words)
            .putLong(MediaMetadata.METADATA_KEY_DURATION, length > 0 ? length : -1);
        if (art != null) about.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
        media.setMetadata(about.build());
        media.setPlaybackState(new PlaybackState.Builder()
            .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP)
            .addCustomAction(END, "End practice", R.drawable.ic_end)
            .setState(running ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, now, running ? 1 : 0).build());
        Notification.Builder note = new Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_pause_lotus).setColor(0xFFD99B52).setLargeIcon(art)
            .setContentTitle(title).setContentText(words).setContentIntent(open())
            .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_TRANSPORT)
            .addAction(running ? action(R.drawable.ic_pause, "Pause", TOGGLE) : action(R.drawable.ic_play, "Resume", TOGGLE))
            .addAction(action(R.drawable.ic_end, "End practice", END))
            .setStyle(new Notification.MediaStyle().setMediaSession(media.getSessionToken()).setShowActionsInCompactView(0, 1));
        if (Build.VERSION.SDK_INT >= 31) note.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return note.build();
    }
}
