import { airs } from '../app/sounds.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { characters } from '../app/discovery.mts'

const read = (file) => readFileSync(file, 'utf8')

test('Android build uses generated web assets, same CLI and CI project', () => {
  const gradle = read('app/build.gradle')
  const workflow = read('.github/workflows/build.yml')
  assert.match(gradle, /assets.srcDirs.*build\/web/)
  assert.match(gradle, /dependsOn.*buildWeb/)
  assert.match(workflow, /npm run check/)
  assert.doesNotMatch(workflow, /cat > proj|gradle-version:/)
})

test('Android bridge exposes bounded pulse and routine methods and blocks external navigation', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.equal(src.match(/@JavascriptInterface/g)?.length, 26)
  assert.match(src, /void saveHistory[\s\S]*?length\(\) > 6000000/)
  assert.match(src, /private void writeHistory[\s\S]*?"content"\.equals\(target\.getScheme\(\)\)/)
  assert.match(src, /Intent.ACTION_SEND[\s\S]*Intent.EXTRA_STREAM[\s\S]*Intent.EXTRA_TEXT/)
  assert.match(src, /FLAG_GRANT_READ_URI_PERMISSION/)
  assert.match(read("app/src/main/AndroidManifest.xml"), /CardProvider[\s\S]*android:exported="false"[\s\S]*android:grantUriPermissions="true"/)
  assert.match(read("app/src/main/java/com/pranatma/app/CardProvider.java"), /MODE_READ_ONLY/)
  assert.match(src, /boolean pulse\(String/)
  assert.doesNotMatch(src, /JSONArray/)
  assert.match(src, /setAllowFileAccess\(false\)/)
  assert.match(src, /setAllowContentAccess\(false\)/)
  assert.match(src, /setBlockNetworkLoads\(true\)/)
  assert.match(src, /shouldOverrideUrlLoading[\s\S]*?request\.hasGesture\(\)[\s\S]*?matches\(OUTSIDE\)[\s\S]*?return true/)
  const outside = new RegExp('^(?:' + JSON.parse(src.match(/String OUTSIDE = (".*")/)[1]) + ')$')
  for (const link of ['https://pranatma.com/privacy/', 'https://www.youtube.com/watch?v=H7g1BMalpdw']) assert.match(link, outside)
  for (const link of ['https://www.youtube.com/@channel', 'https://www.youtube.com/watch?v=H7g1BMalpdw&x=1', 'http://www.youtube.com/watch?v=H7g1BMalpdw', 'https://www.youtube.com.evil.example/watch?v=H7g1BMalpdw', 'https://pranatma.com/']) assert.doesNotMatch(link, outside)
  const manifest = read('app/src/main/AndroidManifest.xml')
  assert.deepEqual(
    [...manifest.matchAll(/uses-permission android:name="([^"]+)"/g)].map((m) => m[1]),
    ['android.permission.VIBRATE', 'android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.WAKE_LOCK', 'android.permission.FOREGROUND_SERVICE', 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'com.android.vending.BILLING'],
  )
  for (const name of ['INTERNET', 'ACCESS_NETWORK_STATE']) assert.match(manifest, new RegExp('uses-permission tools:node="remove" android:name="android.permission.' + name + '"'))
})

test('a yearly plan or one payment: Google Play keeps the record, and an unclear answer never takes anything away', () => {
  const shop = read('app/src/main/java/com/pranatma/app/Shop.java')
  assert.match(shop, /LIFETIME = "lifetime_paths"/)
  assert.match(shop, /YEARLY = "premium_yearly", YEARLY_PLAN = "yearly"/)
  assert.doesNotMatch(shop, /consumeAsync/)
  assert.deepEqual(shop.match(/https?:[^"]+/g), ['https://play.google.com/store/account/subscriptions?sku='])
  assert.match(shop, /acknowledgePurchase\(/)
  assert.match(shop, /PurchaseState\.PENDING\) waiting = true/)
  assert.match(shop, /if \(mine \|\| complete\) remember\(/)
  // Only a debuggable build may open the paths without Google Play.
  assert.match(shop, /FLAG_DEBUGGABLE\) != 0\) \{\s*if \(checking\) return;\s*if \("buy"/)
  assert.equal(shop.match(/putBoolean\("owned"/g).length, 1)
  assert.equal(shop.match(/ remember\(/g).length, 5)
  const gradle = read('app/build.gradle')
  assert.match(gradle, /exclude group: 'com\.google\.android\.datatransport'/)
})

test('new and legacy Back handlers coexist, and only the progress copy joins an Android backup', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.match(src, /registerOnBackInvokedCallback\([\s\S]+?this::handleBack/)
  assert.match(src, /SDK_INT < 33\) handleBack\(\)/)
  const manifest = read('app/src/main/AndroidManifest.xml')
  // One small file may travel. The web view's own storage, prepared pictures and preferences never do.
  assert.match(manifest, /allowBackup="true"/)
  assert.match(manifest, /fullBackupContent="@xml\/backup_rules"/)
  assert.match(manifest, /dataExtractionRules="@xml\/data_extraction_rules"/)
  const rules = (path) => [...read('app/src/main/res/' + path).matchAll(/<(include|exclude|cloud-backup|device-transfer) ?([^>]*?)\s*\/?>/g)].map((m) => (m[1] + ' ' + m[2]).trim())
  const one = 'include domain="file" path="backup/progress.json"'
  assert.deepEqual(rules('xml/data_extraction_rules.xml'), ['cloud-backup disableIfNoEncryptionCapabilities="true"', one, 'device-transfer', one])
  assert.deepEqual(rules('xml-v28/backup_rules.xml'), [one + ' requireFlags="clientSideEncryption"', one + ' requireFlags="deviceToDeviceTransfer"'])
  assert.deepEqual(rules('xml/backup_rules.xml'), ['root', 'file', 'database', 'sharedpref', 'external'].map((d) => `exclude domain="${d}" path="."`))
  const kept = read('app/src/main/java/com/pranatma/app/Kept.java')
  assert.match(kept, /FOLDER = "backup", NAME = "progress\.json"/)
  assert.match(src, /void readCopy[\s\S]*?"content"\.equals\(source\.getScheme\(\)\)/)
})
test('the phone keeps one whole copy, replaces it in one step, and refuses anything else', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kept-'))
  try {
    writeFileSync(join(dir, 'Try.java'), `package com.pranatma.app;
public class Try { public static void main(String[] a) throws Exception {
  java.io.File files = new java.io.File(a[0]);
  System.out.println("[" + Kept.read(files) + "]");
  System.out.println(Kept.write(files, "{\\"note\\":\\"शांत 🌙\\"}") + " " + Kept.read(files).equals("{\\"note\\":\\"शांत 🌙\\"}"));
  System.out.println(Kept.write(files, null) + " " + Kept.write(files, "[]") + " " + Kept.write(files, "{" + " ".repeat(Kept.LIMIT)) + " " + Kept.read(files).length());
  System.out.println(Kept.write(files, "{}") + " " + Kept.read(files) + " " + String.join(",", files.list()));
  System.out.println(Kept.keep(files, "latest", "{\\"a\\":1}") + " " + Kept.rescue(files, "latest") + " " + Kept.keep(files, "../shop", "{}") + " [" + Kept.rescue(files, "../backup/progress") + "]");
  Kept.mark(files, 5, 6); System.out.println("[" + Kept.opened(files) + "]");
  Kept.open(files, "{\\"key\\":1}"); Kept.mark(files, 65000, 7); System.out.println(Kept.opened(files).replace("\\n", "+"));
  Kept.open(files, "{\\"key\\":2}"); System.out.println(Kept.opened(files).replace("\\n", "+"));
  Kept.open(files, ""); System.out.println("[" + Kept.opened(files) + "]");
  try { Kept.text(new java.io.ByteArrayInputStream(new byte[Kept.LIMIT * 3 + 1])); } catch (java.io.IOException e) { System.out.println(e.getMessage()); }
} }`)
    execFileSync('javac', ['-encoding', 'UTF-8', '-d', dir, resolve('app/src/main/java/com/pranatma/app/Kept.java'), join(dir, 'Try.java')])
    const out = execFileSync('java', ['-cp', dir, 'com.pranatma.app.Try', mkdtempSync(join(dir, 'files-'))], { encoding: 'utf8' })
    assert.deepEqual(out.trim().split('\n'), ['[]', 'true true', 'false false false 18', 'true {} backup', 'true {"a":1} false []', '[]', '{"key":1}+65000 7', '{"key":2}+', '[]', 'Too long'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
test('updated widget uses new IDs for replaced presets and recognises old intents', () => {
  const src = read('app/src/main/java/com/pranatma/app/BreathWidget.java')
  assert.match(src, /PRESETS = \{4, 5, 6, 2, 3\}/)
  assert.match(src, /putExtra\("preset", PRESETS\[i\]\)/)
  assert.match(read('app/src/main/java/com/pranatma/app/MainActivity.java'), /p >= 0 && p < 7/)
  assert.doesNotMatch(read('app/src/main/res/values/strings.xml'), /7.8 Relax/)
})

test('Android re-entry preserves the running WebView, forwarding only bounded widget IDs', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  const resume = src.slice(src.indexOf('void onNewIntent'))
  assert.doesNotMatch(resume, /\bload\(|loadUrl/)
  assert.match(resume, /p >= 0 && p < 7/)
  assert.match(resume, /window\.openPreset/)
})
test('pocket launcher uses explicit destinations and handles fresh and running shortcuts', () => {
  const activity = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.ok(activity.includes('ShortcutManager'))
  assert.ok(activity.includes('window.openSection'))
  assert.ok(activity.includes('FrameLayout'))
  assert.doesNotMatch(activity, /view\.setPadding\(bars/)
  assert.match(read('app/src/main/assets/path.js'), /not a medical device/)
  assert.match(read('app/src/main/res/drawable/ic_fg.xml'), /C/)
})
test('first Play upload has one permanent Prāṇātma identity for app, shortcuts and widget', () => {
  const build = read('app/build.gradle')
  for (const key of ['namespace', 'applicationId']) assert.ok(build.includes(key + " = 'com.pranatma.app'"))
  assert.ok(build.includes("appLabel: 'Prāṇātma'"))
  assert.match(read('app/src/main/java/com/pranatma/app/BreathWidget.java'), /pranatma:\/\/preset\//)
  assert.match(read('app/vite.config.ts'), /PranatmaFactory/)
  assert.equal(JSON.parse(read('app/package.json')).name, '@factory/pranatma')
})
test('local reminders are optional and widget placement uses launcher consent', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.ok(src.includes('requestPinAppWidget'))
  const reminder = read('app/src/main/java/com/pranatma/app/Reminders.java')
  assert.ok(reminder.includes("intent.getAction()"))
  assert.ok(reminder.includes('AlarmManager.RTC'))
  assert.ok(reminder.includes('PendingIntent.FLAG_IMMUTABLE'))
  assert.doesNotMatch(reminder, /setExact/)
})
test('home screen and reminders reuse three offline scenes and support resize and a single deferral',()=>{
  const src = read('app/src/main/java/com/pranatma/app/BreathWidget.java')
  const reminder = read('app/src/main/java/com/pranatma/app/Reminders.java')
  assert.match(src,/onAppWidgetOptionsChanged/)
  assert.match(src,/setImageViewBitmap/)
  assert.match(reminder,/BigPictureStyle/)
  assert.match(reminder,/setOnlyAlertOnce\(true\)/)
  assert.match(reminder,/setShowBadge\(false\)/)
  assert.match(reminder,/if \(!deferred\)/)
  assert.match(reminder,/alarms.cancel\(later/)
  assert.match(reminder,/VISIBILITY_PRIVATE/)
  for(const name of ['morning','midday','evening']) {
    const art=readFileSync('app/src/main/assets/'+name+'.webp')
    assert.equal(art.toString('ascii',8,12),'WEBP')
    assert.ok(art.length<150000)
  }
})

test('renderer exit discards the dead view and bounds automatic retries', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.match(src, /onRenderProcessGone[\s\S]*removeView\(view\)[\s\S]*view.destroy\(\)[\s\S]*!recovering/)
  assert.ok(src.includes('&recovery=1'))
})

test('startup requires player acknowledgement and a drawn frame or offers native recovery', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.match(src, /window\.pranatmaReady/)
  assert.match(src, /postVisualStateCallback/)
  assert.match(src, /postDelayed\(.*START_TIMEOUT_MS\)/)
  assert.match(src, /if \(view != w/)
  assert.match(src, /if \(recovering\).*LAYER_TYPE_SOFTWARE/)
  assert.match(src, /onPause\(\)[\s\S]*?stopMinute\(\)/)
  assert.doesNotMatch(src, /clearData\(|clearCache\(|deleteAllData\(/)
})

// Runs the real Java patterns, which use no Android classes.
function touch(names) {
  const dir = mkdtempSync(join(tmpdir(), 'touch-'))
  try {
    writeFileSync(join(dir, 'Print.java'), `package com.pranatma.app;
public class Print { public static void main(String[] names) {
  for (String name : names) for (boolean control : new boolean[]{false, true}) {
    Touch t = Touch.of(name, control);
    System.out.println(t == null ? "null" : "[" + java.util.Arrays.toString(t.timings) + "," + java.util.Arrays.toString(t.levels) + "]");
  } } }`)
    execFileSync('javac', ['-d', dir, resolve('app/src/main/java/com/pranatma/app/Touch.java'), join(dir, 'Print.java')])
    const lines = execFileSync('java', ['-cp', dir, 'com.pranatma.app.Print', ...names], { encoding: 'utf8' }).trim().split('\n').map((x) => JSON.parse(x))
    return names.map((name, i) => ({ name, motor: lines[i * 2], fine: lines[i * 2 + 1] }))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
const felt = ([timings, levels]) => timings.filter((_, i) => levels[i] > 0)
test('vibration patterns are bounded, swell on the inhale, fade on the exhale and differ by character', () => {
  const ids = characters.map((c) => c.id)
  const breaths = ['inhale', 'exhale'].flatMap((n) => [n, ...ids.map((id) => n + ':' + id)])
  const names = [...breaths, 'hold', 'pause', 'step', 'turn', 'complete', 'tap', 'tick', 'notch'].flatMap((n) => [n + '-soft', n, n + '-strong'])
  const all = touch(names)
  for (const { name, motor, fine } of all)
    for (const [timings, levels] of [motor, fine]) {
      assert.equal(timings.length, levels.length)
      assert.ok(timings.every((n) => n >= 0) && levels.every((n) => n >= 0 && n <= 255), name)
      assert.ok(timings.reduce((a, b) => a + b, 0) <= 1000, name + ' is short enough to end inside a breath')
      assert.ok(felt([timings, levels]).length > 0)
    }
  const get = (name) => all.find((x) => x.name === name)
  for (const name of breaths) {
    const { motor, fine } = get(name)
    const lengths = felt(motor)
    const levels = fine[1].filter(Boolean)
    const ordered = (list) => list.every((n, i) => !i || (name.startsWith('inhale') ? n >= list[i - 1] : n <= list[i - 1]))
    assert.ok(ordered(lengths) && ordered(levels), name)
    assert.ok(Math.min(...lengths) >= 45 && Math.max(...lengths) <= 80, name + lengths)
    assert.ok(new Set(levels).size >= 3)
    const strong = felt(get(name + '-strong').motor)
    assert.ok(Math.min(...strong) >= 70 && Math.max(...strong) <= 130, name + strong)
    assert.ok(Math.max(...get(name + '-soft').fine[1]) < Math.max(...levels))
    assert.ok(Math.max(...levels) < Math.max(...get(name + '-strong').fine[1]))
  }
  for (const kind of ['motor', 'fine'])
    for (const phase of ['inhale', 'exhale'])
      assert.equal(new Set(ids.map((id) => JSON.stringify(get(phase + ':' + id)[kind]))).size, ids.length)
  assert.notDeepEqual(get('turn').motor, get('complete').motor)
})
test('a new shield is felt as light steps and one firm landing, one step more for each tier', () => {
  const [bronze, silver, gold] = touch(['bronze', 'silver', 'gold']).map((x) => x.fine)
  for (const [i, [timings, levels]] of [bronze, silver, gold].entries()) {
    const beats = levels.filter(Boolean)
    assert.equal(beats.length, i + 2)
    assert.ok(beats.every((n, k) => !k || n > beats[k - 1]))
    assert.ok(timings.reduce((a, b) => a + b, 0) <= 650)
  }
  assert.ok(Math.max(...bronze[1]) < Math.max(...silver[1]) && Math.max(...silver[1]) < Math.max(...gold[1]))
})
test('unknown vibration names, characters and timings are refused', () => {
  const bad = ['single', 'inhale:', 'inhale:robot', 'hold:spark', 'inhale-loud', 'inhale-soft-strong', '[9999]', 'INHALE', 'inhale\n', 'stop']
  for (const { name, motor, fine } of touch(bad)) assert.deepEqual([motor, fine], [null, null], name)
})
test('vibration uses current Android services, stops with the activity and never throws', () => {
  const src = read('app/src/main/java/com/pranatma/app/Buzz.java') + read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.match(src, /SDK_INT >= 31[\s\S]{0,120}VibratorManager/)
  assert.match(src, /hasAmplitudeControl\(\)/)
  assert.match(src, /catch \(RuntimeException/)
  assert.match(src.slice(src.indexOf('void onPause')), /^[\s\S]{0,300}stopVibration\(\)/)
})

test('the player draws behind the system bars and keeps native screens clear of them', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.match(src, /SDK_INT >= 28[\s\S]{0,200}LAYOUT_IN_DISPLAY_CUTOUT_MODE/)
  assert.match(src, /setDecorFitsSystemWindows\(false\)/)
  assert.match(src, /SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR/)
  assert.match(src, /setSystemBarsAppearance\(/)
  assert.match(src, /void setThemeChrome\(boolean/)
  assert.match(src, /window\.setInsets/)
  assert.match(src, /adjustResize|Type\.ime\(\)/)
})
test('a chosen rest quiets reminders for at most two weeks, and the page can only name a known moment', () => {
  const bridge = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  const reminder = read('app/src/main/java/com/pranatma/app/Reminders.java')
  assert.match(bridge, /void setReturn\(int moment, int restDays\)/)
  assert.match(reminder, /moment < 0 \|\| moment > 3 \|\| days < 0 \|\| days > 14\) return/)
  assert.match(reminder, /toEpochDay\(\) < prefs\(context\)\.getLong\("rest", 0\)\) return/)
})

// Runs the real Java that reads and draws the cues of a background session.
function scripts(texts) {
  const dir = mkdtempSync(join(tmpdir(), 'script-'))
  try {
    writeFileSync(join(dir, 'Print.java'), `package com.pranatma.app;
public class Print { public static void main(String[] texts) {
  for (String text : texts) {
    Script s = Script.parse(text);
    if (s == null) { System.out.println("null"); continue; }
    StringBuilder tones = new StringBuilder();
    for (Script.Cue cue : s.cues) if (cue.parts != null) {
      short[] pcm = cue.kind == 'a' ? s.air(cue) : Script.draw(cue);
      int peak = 0; long left = 0, right = 0;
      for (int i = 0; i < pcm.length; i++) { peak = Math.max(peak, Math.abs(pcm[i])); if (i % 2 == 0) left += Math.abs(pcm[i]); else right += Math.abs(pcm[i]); }
      tones.append(tones.length() == 0 ? "" : ",").append("[" + pcm.length / 2 + "," + peak + "," + left + "," + right + "," + Math.abs(pcm[0]) + "," + Math.abs(pcm[pcm.length - 1]) + "]");
    }
    System.out.println("{\\"cues\\":" + s.cues.size() + ",\\"next\\":" + s.next(4500) + ",\\"words\\":\\"" + s.words(4500) + "\\",\\"tones\\":[" + tones + "]}");
  } } }`)
    const java = 'app/src/main/java/com/pranatma/app/'
    execFileSync('javac', ['-d', dir, resolve(java + 'Touch.java'), resolve(java + 'Script.java'), resolve(java + 'Bed.java'), resolve(java + 'Air.java'), join(dir, 'Print.java')])
    return execFileSync('java', ['-cp', dir, 'com.pranatma.app.Print', ...texts], { encoding: 'utf8' }).trim().split('\n').map((x) => JSON.parse(x))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
test('the phone reads session cues, draws gentle tones, and refuses anything out of range', () => {
  const [good, silent, ...bad] = scripts([
    '0|s|Inhale\n0|f|inhale:spark-soft\n0|t|392,0,0.04,3.2,0.22,0;1081.92,0,0.04,3.2,0.047,0\n4000|s|Exhale left\n4000|n|588,0,0.55,3.2,0.16,-0.85\n8000|f|complete',
    '',
    '0|d|0.5', '0|d|2/p110,1,0,0,0,0,0', '0|d|0.5/p1', '0|b|2,4', '0|b|1', '0|v|../secret.opus,1', '0|v|voice/x.mp3,1', '0|v|voice/inhale_1.opus,5',
    '0|a|0,4,0,0', `0|w|${airs()}\n0|a|1,4,0,0`, `0|w|${airs()}\n0|a|0,90,0,0`, `0|w|${airs()}\n0|w|${airs()}`, '0|w|1,1;0,1,0;300,1,1',
    '0|s|', '0|x|hi', '0|f|earthquake', '5|s|A\n4|s|B', '0|t|392,0,0.04,3.2,9,0', '0|t|392,0,0.04,99,0.2,0', '0|t|NaN,0,0.04,3,0.2,0', '0|t|392', 'hello', '-1|s|A', '0|s|' + 'x'.repeat(41),
  ])
  assert.deepEqual([good.cues, good.next, good.words], [6, 5, 'Exhale left'])
  assert.deepEqual(silent.cues, 0)
  const [bowl, ocean] = good.tones
  assert.equal(bowl[0], 141120)
  for (const [, peak, , , first, last] of good.tones) {
    assert.ok(peak > 500 && peak < 16000, 'peak ' + peak)
    assert.ok(first < 40 && last < 40, 'no click at the ends')
  }
  assert.ok(Math.abs(bowl[2] / bowl[3] - 1) < 0.01, 'centred')
  assert.ok(ocean[2] > ocean[3] * 3, 'leans to the left nostril')
  assert.ok(bad.every((x) => x === null), JSON.stringify(bad))
})
test('the phone draws each breath to its count, brighter in than out, low under a word and still at the end', () => {
  const dir = mkdtempSync(join(tmpdir(), 'air-'))
  try {
    writeFileSync(join(dir, 'Print.java'), `package com.pranatma.app;
public class Print { public static void main(String[] a) {
  Script s = Script.parse(a[0]);
  for (Script.Cue cue : s.cues) {
    short[] pcm = s.air(cue); int tenth = Air.RATE / 10;
    StringBuilder line = new StringBuilder().append(pcm.length / 2);
    for (int from = 0; from + tenth <= pcm.length / 2; from += tenth) {
      double left = 0, right = 0; int turns = 0;
      for (int i = from; i < from + tenth; i++) { left += pcm[i * 2] * pcm[i * 2]; right += pcm[i * 2 + 1] * pcm[i * 2 + 1]; if (i > from && pcm[i * 2] * pcm[i * 2 - 2] < 0) turns++; }
      line.append(' ').append(Math.sqrt(left / tenth)).append(',').append(Math.sqrt(right / tenth)).append(',').append(turns);
    }
    System.out.println(line);
  }
  for (long t : new long[] {500, 3999, 4500, 9000, 14500}) System.out.println(s.breath(t) == null ? "none" : "" + s.breath(t).at);
  System.out.println(s.sounds() + " " + Script.parse("0|s|Inhale\\n0|f|hold").sounds());
} }`)
    const java = 'app/src/main/java/com/pranatma/app/'
    execFileSync('javac', ['-d', dir, ...['Touch', 'Script', 'Bed', 'Air'].map((f) => resolve(java + f + '.java')), join(dir, 'Print.java')])
    const cues = `0|w|${airs()}\n0|a|0,4,0,0\n8000|a|2,6,0,0\n14000|a|2,1.5,-0.85,0\n20000|a|0,4,0,2`
    const out = execFileSync('java', ['-cp', dir, 'com.pranatma.app.Print', cues], { encoding: 'utf8' }).trim().split('\n')
    const [inward, outward, left, hushed] = out.slice(0, 4).map((line) => line.split(' ').map((x, i) => i ? x.split(',').map(Number) : Number(x)))
    assert.deepEqual([inward[0], outward[0], left[0]], [88200, 132300, 33075])
    const loud = (x, from, to, k = 0) => { const part = x.slice(1 + from * 10, 1 + to * 10); return part.reduce((n, v) => n + v[k], 0) / part.length }
    assert.ok(loud(inward, 1, 3) > 1000 && loud(inward, 1, 3) < 6000, 'level ' + loud(inward, 1, 3))
    for (const x of [inward, outward]) assert.ok(x.at(-1)[0] < 30, 'still at the end: ' + x.at(-1)[0])
    assert.ok(loud(outward, 4, 5) > loud(outward, 0.5, 1.5) / 6, 'a long breath out is still heard near its end')
    assert.ok(loud(inward, 1, 3, 2) > loud(outward, 1, 3, 2) * 1.6, 'in is brighter than out')
    assert.ok(loud(left, 0, 1) > loud(left, 0, 1, 1) * 2, 'leans to the left nostril')
    assert.ok(loud(hushed, 1, 1.9) < loud(inward, 1, 1.9) * 0.4, 'low under a spoken word')
    assert.ok(loud(hushed, 2.8, 3.5) > loud(inward, 2.8, 3.5) * 0.85, 'and back once the word has ended')
    assert.deepEqual(out.slice(4, 9), ['0', '0', 'none', '8000', '14000'])
    assert.equal(out[9], 'true false')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('the guide asks other apps to stop playing, and gives way out of sight', () => {
  const src = read('app/src/main/java/com/pranatma/app/SessionService.java')
  assert.match(src, /new AudioFocusRequest\.Builder\(AudioManager\.AUDIOFOCUS_GAIN\)/)
  // Before the page is answered, or its own bowl would be cut off by this request.
  assert.match(src.slice(src.indexOf('static boolean carry')), /^[\s\S]{0,500}claim\(context\);\s+if \(live != null\)/)
  assert.match(src, /!script\.sounds\(\) \|\| !heard\(audio, aloud\)/)
  assert.match(src, /if \(away && running && live != null\) live\.toggle\(\)/)
  assert.match(src.slice(src.indexOf('private void close()')), /^[\s\S]{0,160}release\(this\)/)
  assert.match(src.slice(src.indexOf('public void onDestroy()')), /^[\s\S]{0,160}release\(this\)/)
})
test('a session runs in a media service with player controls and survives a dark screen', () => {
  const src = read('app/src/main/java/com/pranatma/app/SessionService.java')
  const main = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  const manifest = read('app/src/main/AndroidManifest.xml')
  assert.match(manifest, /<service android:name="\.SessionService"\s+android:exported="false"\s+android:foregroundServiceType="mediaPlayback"/)
  assert.match(src, /startForeground\(NOTICE, notice\(\), ServiceInfo\.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK\)/)
  assert.match(src, /MediaStyle\(\)\.setMediaSession/)
  assert.match(src, /onPlay\(\)[\s\S]*onPause\(\)[\s\S]*onStop\(\)/)
  assert.match(src, /PARTIAL_WAKE_LOCK/)
  assert.match(src, /awake\.release\(\)/)
  assert.match(src, /MODE_IN_CALL/)
  assert.match(src, /ACTION_AUDIO_BECOMING_NOISY/)
  assert.doesNotMatch(src, /FLAG_MUTABLE/)
  assert.match(main.slice(main.indexOf('void onPause')), /^[\s\S]{0,400}SessionService\.away\(this, true\)/)
  assert.match(main, /void onDestroy\(\)[\s\S]{0,120}SessionService\.drop\(this\)/)
})
test('closing the app writes the time down before anything else can go wrong', () => {
  const service = read('app/src/main/java/com/pranatma/app/SessionService.java')
  assert.match(service, /void onTaskRemoved\(Intent root\) \{ lapse\(\); \}/)
  assert.match(service, /void end\(\) \{\s*mark\(this\);/)
  assert.match(service, /void complete\(\) \{\s*mark\(this\);/)
  assert.match(service, /static void drop[\s\S]*?mark\(context\);\s*state = "none"/)
  assert.match(service, /Math\.abs\(now - marked\) >= 5000/)
  // The note about an open practice goes only after its record is on the phone.
  assert.match(read('app/src/main/java/com/pranatma/app/MainActivity.java'), /void keepSession[\s\S]*?keeper\.execute\(\(\) -> Kept\.open/)
})
test('reminders offer today’s practice and one minute as buttons that begin at once', () => {
  const src = read('app/src/main/java/com/pranatma/app/Reminders.java')
  assert.match(src, /BEGIN = \{"begin-today", "begin-minute"\}/)
  assert.match(src, /addAction\(begin\(context, 0, "Begin today"\)\)\s+\.addAction\(begin\(context, 1, "One minute"\)\)/)
})

test('one lotus carries the launch from Android into the app without a cut', () => {
  const manifest = read('app/src/main/AndroidManifest.xml'), activity = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.match(manifest, /android:theme="@style\/Launch"/)
  assert.match(read('app/src/main/res/values-v31/styles.xml'), /windowSplashScreenBackground">@color\/night[\s\S]+windowSplashScreenAnimatedIcon">@drawable\/ic_fg/)
  assert.match(read('app/src/main/res/drawable/launch.xml'), /@color\/night[\s\S]+288dp[\s\S]+@drawable\/ic_fg/)
  assert.match(activity, /setBackgroundResource\(R\.drawable\.launch\)/)
  assert.match(activity, /window\.unveil && window\.unveil\(\)/)
})

test('the widget keeps only a checked character, day and counts, and every value is bounded', () => {
  const widget = read('app/src/main/java/com/pranatma/app/BreathWidget.java')
  assert.match(widget, /getSharedPreferences\("widget_state", Context\.MODE_PRIVATE\)/)
  assert.match(widget, /if \(!WidgetState\.valid\([^)]*\)\) return;\s+SharedPreferences\.Editor edit = prefs\(c\)\.edit\(\)\.clear\(\)/)
  assert.deepEqual([...widget.matchAll(/put(?:String|Int)\("(\w+)"/g)].map((m) => m[1]).sort(), ['accent', 'active', 'cycle', 'day', 'look', 'name', 'title'])
  assert.match(widget, /FLAGS = PendingIntent\.FLAG_IMMUTABLE \| PendingIntent\.FLAG_UPDATE_CURRENT/)
  for (const call of widget.match(/PendingIntent\.get\w+\([\s\S]*?\);/g)) assert.match(call, /FLAGS/)
  const dir = mkdtempSync(join(tmpdir(), 'widget-'))
  try {
    writeFileSync(join(dir, 'Print.java'), `package com.pranatma.app;
public class Print {
  static boolean ok(String n, String t, int d, int of, int c, int a, String hex, int look) { return WidgetState.valid(n, t, d, of, c, a, hex, look); }
  public static void main(String[] a) {
    String x = "#80cfff";
    boolean[] r = { ok("Agni", "Let the day go quiet", 4, 21, 1, 12, x, 0), ok("Śānti", "Reset, with a sigh", 21, 21, 999, 0, x, 2), ok("", "", 1, 21, 1, 0, x, 1), false,
      ok("Priya", "Fine", 4, 21, 1, 12, x, 0), ok(null, "Fine", 4, 21, 1, 12, x, 0), ok("Agni", null, 4, 21, 1, 12, x, 0), ok("Agni", "a@b.com", 4, 21, 1, 12, x, 0),
      ok("Agni", "<b>", 4, 21, 1, 12, x, 0), ok("Agni", "x".repeat(49), 4, 21, 1, 12, x, 0), ok("Agni", "Fine", 0, 21, 1, 12, x, 0), ok("Agni", "Fine", 22, 21, 1, 12, x, 0),
      ok("Agni", "Fine", 4, 22, 1, 12, x, 0), ok("Agni", "Fine", 4, 21, 0, 12, x, 0), ok("Agni", "Fine", 4, 21, 1, -1, x, 0), ok("Agni", "Fine", 4, 21, 1, 12, "red", 0),
      ok("Agni", "Fine", 4, 21, 1, 12, "#80cfff;", 0), ok("Agni", "Fine", 4, 21, 1, 12, x, 3) };
    StringBuilder out = new StringBuilder();
    for (boolean v : r) out.append(v ? 1 : 0);
    int[][] s = {{110, 48}, {250, 60}, {250, 118}, {320, 239}, {320, 240}, {0, 0}};
    for (int[] z : s) out.append(' ').append(WidgetState.kind(z[0], z[1]));
    System.out.println(out + " " + WidgetState.light(0, 12) + WidgetState.light(0, 20) + WidgetState.light(1, 20) + WidgetState.light(2, 12) + " " + String.join(",", WidgetState.NAMES));
  }
}`)
    execFileSync('javac', ['-encoding', 'UTF-8', '-d', dir, resolve('app/src/main/java/com/pranatma/app/WidgetState.java'), join(dir, 'Print.java')])
    const out = execFileSync('java', ['-Dstdout.encoding=UTF-8', '-Dfile.encoding=UTF-8', '-cp', dir, 'com.pranatma.app.Print'], { encoding: 'utf8' }).trim()
    assert.equal(out, '111000000000000000 0 0 1 1 2 1 truefalsetruefalse ' + characters.map((c) => c.name).join())
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
test('one breath on the widget is four seconds in, six out, has no hold and always comes back to rest', () => {
  const steps = [...read('app/src/main/res/anim/breath_orb.xml').matchAll(/fromXScale="([\d.]+)" android:toXScale="([\d.]+)"[\s\S]*?startOffset="(\d+)" android:duration="(\d+)"/g)].map((m) => m.slice(1).map(Number))
  assert.deepEqual(steps.slice(1, 3).map((s) => s.slice(2)), [[500, 4000], [4500, 6000]])
  assert.ok(Math.abs(steps.reduce((n, s) => n * s[1], 1) - 1) < 0.001)
  const widget = read('app/src/main/java/com/pranatma/app/BreathWidget.java')
  assert.match(widget, /ANIMATOR_DURATION_SCALE/)
  assert.doesNotMatch(widget, /setExact|WakeLock|startActivity|Vibrat/)
})

// Enough of Android and Google Play to run the real Shop.java: answers wait in a queue, so the test decides their order.
const counter = (steps) => {
  const dir = mkdtempSync(join(tmpdir(), 'shop-'))
  const files = {
    'android/content/pm/ApplicationInfo.java': 'package android.content.pm; public class ApplicationInfo { public static final int FLAG_DEBUGGABLE = 2; public int flags; }',
    'android/content/Context.java': 'package android.content; public class Context { public static final int MODE_PRIVATE = 0; }',
    'android/content/Intent.java': 'package android.content; public class Intent { public static final String ACTION_VIEW = "view"; public Intent(String a, android.net.Uri u) {} }',
    'android/net/Uri.java': 'package android.net; public class Uri { public static Uri parse(String s) { return null; } }',
    'android/content/SharedPreferences.java': `package android.content; import java.util.*; public class SharedPreferences {
      Map<String, Boolean> m = new HashMap<>(); public boolean getBoolean(String k, boolean d) { return m.getOrDefault(k, d); }
      public SharedPreferences edit() { return this; } public SharedPreferences putBoolean(String k, boolean v) { m.put(k, v); return this; } public void apply() {} }`,
    'android/app/Activity.java': `package android.app; public class Activity extends android.content.Context { public android.content.SharedPreferences p = new android.content.SharedPreferences();
      public android.content.SharedPreferences getSharedPreferences(String n, int m) { return p; } public android.content.pm.ApplicationInfo getApplicationInfo() { return new android.content.pm.ApplicationInfo(); }
      public void runOnUiThread(Runnable r) { r.run(); } public void startActivity(android.content.Intent i) {} public String getPackageName() { return "p"; } }`,
    'android/os/Looper.java': 'package android.os; public class Looper { public static Looper getMainLooper() { return null; } }',
    'android/os/Handler.java': `package android.os; public class Handler { public static java.util.ArrayDeque<Runnable> later = new java.util.ArrayDeque<>(); public Handler(Looper l) {}
      public boolean postDelayed(Runnable r, long ms) { return later.add(r); } public void removeCallbacksAndMessages(Object o) { later.clear(); } }`,
    'com/android/billingclient/api/BillingClientStateListener.java': 'package com.android.billingclient.api; public interface BillingClientStateListener { void onBillingSetupFinished(BillingResult r); void onBillingServiceDisconnected(); }',
    'com/android/billingclient/api/BillingResult.java': 'package com.android.billingclient.api; public class BillingResult { int c; public BillingResult(int c) { this.c = c; } public int getResponseCode() { return c; } }',
    'com/android/billingclient/api/Purchase.java': `package com.android.billingclient.api; import java.util.*; public class Purchase { public static class PurchaseState { public static final int PURCHASED = 1, PENDING = 2; }
      public int state = 1; public boolean done, renews = true; public String id = "lifetime_paths"; public Purchase() {} public Purchase(String id) { this.id = id; done = true; } public boolean isAutoRenewing() { return renews; } public List<String> getProducts() { return List.of(id); } public int getPurchaseState() { return state; } public boolean isAcknowledged() { return done; } public String getPurchaseToken() { return id; } }`,
    'com/android/billingclient/api/AcknowledgePurchaseParams.java': 'package com.android.billingclient.api; public class AcknowledgePurchaseParams { public static AcknowledgePurchaseParams newBuilder() { return new AcknowledgePurchaseParams(); } public AcknowledgePurchaseParams setPurchaseToken(String t) { return this; } public AcknowledgePurchaseParams build() { return this; } }',
    'com/android/billingclient/api/PendingPurchasesParams.java': 'package com.android.billingclient.api; public class PendingPurchasesParams { public static PendingPurchasesParams newBuilder() { return new PendingPurchasesParams(); } public PendingPurchasesParams enableOneTimeProducts() { return this; } public PendingPurchasesParams build() { return this; } }',
    'com/android/billingclient/api/QueryPurchasesParams.java': 'package com.android.billingclient.api; public class QueryPurchasesParams { public String type; public static QueryPurchasesParams newBuilder() { return new QueryPurchasesParams(); } public QueryPurchasesParams setProductType(String t) { type = t; return this; } public QueryPurchasesParams build() { return this; } }',
    'com/android/billingclient/api/QueryProductDetailsParams.java': `package com.android.billingclient.api; public class QueryProductDetailsParams { public String id; public static QueryProductDetailsParams newBuilder() { return new QueryProductDetailsParams(); } public QueryProductDetailsParams setProductList(java.util.List<Product> l) { id = l.get(0).id; return this; } public QueryProductDetailsParams build() { return this; }
      public static class Product { String id; public static Product newBuilder() { return new Product(); } public Product setProductId(String i) { id = i; return this; } public Product setProductType(String t) { return this; } public Product build() { return this; } } }`,
    'com/android/billingclient/api/ProductDetails.java': `package com.android.billingclient.api; public class ProductDetails { String id; public ProductDetails(String id) { this.id = id; } public String getProductId() { return id; } public OneTimePurchaseOfferDetails getOneTimePurchaseOfferDetails() { return id.equals("lifetime_paths") ? new OneTimePurchaseOfferDetails() : null; }
      public java.util.List<SubscriptionOfferDetails> getSubscriptionOfferDetails() { return id.equals("lifetime_paths") ? null : java.util.List.of(new SubscriptionOfferDetails("intro", "1"), new SubscriptionOfferDetails(null, "99")); }
      public static class SubscriptionOfferDetails { String offer, price; SubscriptionOfferDetails(String o, String p) { offer = o; price = p; } public String getOfferId() { return offer; } public String getBasePlanId() { return "yearly"; } public String getOfferToken() { return "token-" + price; } public PricingPhases getPricingPhases() { return new PricingPhases(price); } }
      public static class PricingPhases { String price; PricingPhases(String p) { price = p; } public java.util.List<PricingPhase> getPricingPhaseList() { return java.util.List.of(new PricingPhase(price)); } }
      public static class PricingPhase { String price; PricingPhase(String p) { price = p; } public String getFormattedPrice() { return price; } }
      public static class OneTimePurchaseOfferDetails { public String getFormattedPrice() { return "299"; } public String getOfferToken() { return null; } } }`,
    'com/android/billingclient/api/QueryProductDetailsResult.java': 'package com.android.billingclient.api; public class QueryProductDetailsResult { String id; QueryProductDetailsResult(String id) { this.id = id; } public java.util.List<ProductDetails> getProductDetailsList() { return java.util.List.of(new ProductDetails(id)); } }',
    'com/android/billingclient/api/BillingFlowParams.java': `package com.android.billingclient.api; public class BillingFlowParams { public static BillingFlowParams newBuilder() { return new BillingFlowParams(); } public BillingFlowParams setProductDetailsParamsList(java.util.List<ProductDetailsParams> l) { return this; } public BillingFlowParams build() { return this; }
      public static class ProductDetailsParams { public static Builder newBuilder() { return new Builder(); } public static class Builder { public Builder setProductDetails(ProductDetails p) { return this; } public Builder setOfferToken(String t) { BillingClient.offered = t; return this; } public ProductDetailsParams build() { return new ProductDetailsParams(); } } } }`,
    'com/android/billingclient/api/BillingClient.java': `package com.android.billingclient.api; import java.util.*; import java.util.function.*; public class BillingClient {
      public static class BillingResponseCode { public static final int OK = 0, USER_CANCELED = 1, ITEM_ALREADY_OWNED = 7, FEATURE_NOT_SUPPORTED = -2; } public static class ProductType { public static final String INAPP = "inapp", SUBS = "subs"; }
      public static BillingClient one = new BillingClient(); public static String offered; public static int connects, asks, acks, ackCode, onceCode, yearCode; public static List<Purchase> all = new ArrayList<>(); public static ArrayDeque<Runnable> answers = new ArrayDeque<>();
      public static BillingClientStateListener link; public static BiConsumer<BillingResult, List<Purchase>> bought; boolean ready;
      public static BillingClient newBuilder(android.content.Context c) { return one; } public BillingClient setListener(BiConsumer<BillingResult, List<Purchase>> l) { bought = l; return this; } public BillingClient enablePendingPurchases(PendingPurchasesParams p) { return this; } public BillingClient enableAutoServiceReconnection() { return this; } public BillingClient build() { return this; }
      public boolean isReady() { return ready; } public void endConnection() {} public void startConnection(BillingClientStateListener l) { connects++; link = l; } public static void connect() { one.ready = true; link.onBillingSetupFinished(new BillingResult(0)); }
      public void queryPurchasesAsync(QueryPurchasesParams p, BiConsumer<BillingResult, List<Purchase>> l) { boolean subs = p.type.equals("subs"); if (!subs) asks++; int code = subs ? yearCode : onceCode; List<Purchase> now = new ArrayList<>();
        if (code == 0) for (Purchase one : all) if (one.id.equals("premium_yearly") == subs) now.add(one); answers.add(() -> l.accept(new BillingResult(code), now)); }
      public void queryProductDetailsAsync(QueryProductDetailsParams p, BiConsumer<BillingResult, QueryProductDetailsResult> l) { answers.add(() -> l.accept(new BillingResult(0), new QueryProductDetailsResult(p.id))); }
      public void acknowledgePurchase(AcknowledgePurchaseParams p, Consumer<BillingResult> l) { acks++; l.accept(new BillingResult(ackCode)); } public BillingResult launchBillingFlow(android.app.Activity a, BillingFlowParams p) { return new BillingResult(0); } }`,
    'com/pranatma/app/Try.java': `package com.pranatma.app; import com.android.billingclient.api.*; import java.util.*; public class Try {
      static List<String> said = new ArrayList<>(); static android.app.Activity phone = new android.app.Activity(); static Shop shop = new Shop(phone, (owned, plan, price, year, note) -> { said.add(owned + ":" + note); last = plan + "|" + price + "|" + year + "|" + note; });
      static String last = ""; static void plan(String action) { last = ""; shop.act(action); answer(); System.out.println(shop.owned() + " " + last); }
      static void answer() { while (!BillingClient.answers.isEmpty()) BillingClient.answers.poll().run(); }
      static void tell() { System.out.println(shop.owned() + " connects " + BillingClient.connects + " asks " + BillingClient.asks + " acks " + BillingClient.acks + " " + said); said.clear(); }
      public static void main(String[] a) { ${steps} } }`,
  }
  try {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(join(dir, name, '..'), { recursive: true })
      writeFileSync(join(dir, name), text)
    }
    execFileSync('javac', ['-encoding', 'UTF-8', '-d', join(dir, 'out'), resolve('app/src/main/java/com/pranatma/app/Shop.java'), ...Object.keys(files).map((name) => join(dir, name))])
    return execFileSync('java', ['-cp', join(dir, 'out'), 'com.pranatma.app.Try'], { encoding: 'utf8' }).trim().split('\n')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
test('each visit rechecks a purchase quietly, and only after someone has looked at the paths', () => {
  assert.deepEqual(counter(`
    shop.act("check"); tell();
    shop.act("check"); shop.act("look"); BillingClient.connect(); answer(); tell();
    shop.act("check"); answer(); tell();
    Purchase slow = new Purchase(); slow.state = Purchase.PurchaseState.PENDING; BillingClient.all.add(slow);
    shop.act("check"); answer(); tell();
    slow.state = Purchase.PurchaseState.PURCHASED; BillingClient.ackCode = 2;
    shop.act("check"); answer(); tell();
    while (!android.os.Handler.later.isEmpty()) android.os.Handler.later.poll().run(); tell();
    BillingClient.ackCode = 0; shop.act("check"); answer(); slow.done = true; shop.act("check"); answer(); tell();
  `), [
    'false connects 0 asks 0 acks 0 []',
    'false connects 1 asks 1 acks 0 [false:]',
    'false connects 1 asks 2 acks 0 []',
    'false connects 1 asks 3 acks 0 [false:pending]',
    'true connects 1 asks 4 acks 1 [true:]',
    'true connects 1 asks 4 acks 3 []',
    'true connects 1 asks 6 acks 4 []',
  ])
})
test('a yearly plan opens Plus, ends kindly, and never overrules a lifetime purchase', () => {
  assert.deepEqual(counter(`
    shop.act("look"); BillingClient.connect(); answer(); System.out.println(last);
    shop.act("year"); System.out.println(BillingClient.offered);
    Purchase year = new Purchase("premium_yearly"); BillingClient.all.add(year); plan("check");
    BillingClient.yearCode = 2; BillingClient.all.clear(); plan("check"); plan("restore");
    BillingClient.yearCode = 0; plan("check"); plan("check");
    BillingClient.all.add(year); BillingClient.all.add(new Purchase("lifetime_paths")); plan("restore");
    year.renews = false; plan("check");
    BillingClient.onceCode = 2; plan("check"); plan("look");
    BillingClient.onceCode = 0; BillingClient.yearCode = -2; BillingClient.all.remove(year); plan("check"); plan("look");
  `), [
    '|299|99|', // The plain yearly price, never the introductory one.
    'token-99',
    'true year|299|99|',
    'true ', // Google Play could not answer about subscriptions, so nothing is taken away.
    'true year|299|99|offline',
    'false |299|99|ended',
    'false ',
    'true both|299|99|',
    'true life|299|99|',
    'true ', // Only the yearly half answered. A lifetime purchase stays one.
    'true life|299|99|offline',
    'true ',
    'true life|299|99|',
  ])
})
test('a purchase made before there was a yearly plan is still for life after the update', () => {
  assert.deepEqual(counter(`
    phone.p.putBoolean("owned", true).putBoolean("visited", true); System.out.println(Shop.plan(phone.p));
    BillingClient.all.add(new Purchase("lifetime_paths")); shop.act("check"); BillingClient.connect(); answer(); System.out.println(Shop.plan(phone.p) + said);
  `), ['life', 'life[]'])
})
test('a check that left before a purchase finished cannot take it away again', () => {
  const [line] = counter(`
    shop.act("look"); BillingClient.connect(); answer(); said.clear();
    shop.act("check"); BillingClient.bought.accept(new BillingResult(0), List.of(new Purchase())); answer(); tell();
  `)
  assert.match(line, /^true .*\[true:\]$/)
})
