import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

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
  assert.equal(src.match(/@JavascriptInterface/g)?.length, 7)
  assert.match(src, /Intent.ACTION_SEND[\s\S]*Intent.EXTRA_STREAM[\s\S]*Intent.EXTRA_TEXT/)
  assert.match(src, /FLAG_GRANT_READ_URI_PERMISSION/)
  assert.match(read("app/src/main/AndroidManifest.xml"), /CardProvider[\s\S]*android:exported="false"[\s\S]*android:grantUriPermissions="true"/)
  assert.match(read("app/src/main/java/com/pranatma/app/CardProvider.java"), /MODE_READ_ONLY/)
  assert.match(src, /void pulse\(String/)
  assert.doesNotMatch(src, /JSONArray/)
  assert.match(src, /setAllowFileAccess\(false\)/)
  assert.match(src, /setAllowContentAccess\(false\)/)
  assert.match(src, /setBlockNetworkLoads\(true\)/)
  assert.match(src, /shouldOverrideUrlLoading[\s\S]*?request\.hasGesture\(\)[\s\S]*?https:\/\/pranatma\.com\/privacy\/[\s\S]*?return true/)
  const manifest = read('app/src/main/AndroidManifest.xml')
  assert.deepEqual(
    [...manifest.matchAll(/uses-permission android:name="([^"]+)"/g)].map((m) => m[1]),
    ['android.permission.VIBRATE', 'android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED'],
  )
})

test('new and legacy Back handlers coexist, WebView state stays out of Android backups', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  assert.match(src, /registerOnBackInvokedCallback\([\s\S]+?this::handleBack/)
  assert.match(src, /SDK_INT < 33\) handleBack\(\)/)
  const manifest = read('app/src/main/AndroidManifest.xml')
  assert.match(manifest, /allowBackup="false"/)
  assert.match(manifest, /fullBackupContent="false"/)
  assert.match(manifest, /dataExtractionRules="@xml\/data_extraction_rules"/)
  const rules = read('app/src/main/res/xml/data_extraction_rules.xml')
  for (const channel of ['cloud-backup', 'device-transfer']) {
    const policy = rules.split('<' + channel + '>')[1].split('</' + channel + '>')[0]
    for (const domain of ['root', 'file', 'database', 'sharedpref', 'external']) {
      assert.ok(policy.includes('exclude domain="' + domain + '" path="."'), domain)
    }
  }
})
test('updated widget uses new IDs for replaced presets and recognises old intents', () => {
  const src = read('app/src/main/java/com/pranatma/app/BreathWidget.java')
  assert.match(src, /PRESETS = \{4, 5, 2, 3\}/)
  assert.match(src, /putExtra\("preset", PRESETS\[i\]\)/)
  assert.match(read('app/src/main/java/com/pranatma/app/MainActivity.java'), /p >= 0 && p < 6/)
  assert.doesNotMatch(read('app/src/main/res/values/strings.xml'), /Box|7.8 Relax/)
})

test('Android re-entry preserves the running WebView, forwarding only bounded widget IDs', () => {
  const src = read('app/src/main/java/com/pranatma/app/MainActivity.java')
  const resume = src.slice(src.indexOf('void onNewIntent'))
  assert.doesNotMatch(resume, /\bload\(|loadUrl/)
  assert.match(resume, /p >= 0 && p < 6/)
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
