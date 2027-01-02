# Prāṇātma · privacy and safety

This notice covers the 2.3.0 Android test build, local HTML build and public website.

## What stays on the device

Optional reflections are stored with each session. Reminder times are saved locally. Reminders contain only fixed prompts and original landscape artwork. The widget shows your character, path day, cycle, active days and today’s practice title, kept in a small file on your phone. It never shows notes, feelings, sessions or names you typed. Reset clears notes and disables reminders. Placement of the Quick Breath widget is controlled by your launcher.

- The app uses local storage for settings, the last rhythm, a chosen character, duration, morning or evening preference, pace and quiet choices. It saves practice dates, progress through 21 lessons, recent local completion keys to avoid duplicates, and all saved completions including practice source, technique, time, duration, breath and cycle count, whether it was completed, ended early or interrupted, planned pace and optional feeling. It also saves a personal plan and the flows you make. Totals, your usual hour, your patterns and the Sunday letter are worked out on the phone from these records. There is no automatic expiry. Older versions may already have discarded entries beyond their 100-session limit. History displays 12 at a time with a source filter. A warning appears if local storage fails.
- Answers and the optional breath matching are used only during discovery, and the answers and timings are discarded when you leave. If you match your breath, the app keeps two rounded starting counts, such as 2 and 4. There is no microphone, camera, contact or location access. Sound is synthesised on the device. Android supports vibration, optional notification permission, and rescheduling local reminders after reboot. The player blocks WebView network loads.
- There is no account, user tracking, ad service or analytics, and Prāṇātma runs no server that receives your practice. Android’s own backup can carry a copy, described below. If storage is unavailable the app can run in memory. Closing or reloading may lose that progress. Anyone with access to your unlocked device or browser profile might see your history.
- The website preview runs in memory. It does not save sessions. Browsers that previously installed the web app may retain local data until the user clears it. The host may log ordinary requests including IP address, user agent and requested files. The Android app works offline.

## Phone backup and locked copies

- The app keeps one small file for Android’s backup. It holds your settings, character, path, sessions, optional feelings and reflections, saved rhythms, personal plan, flows and which Sunday letter you opened. Reminder times, the widget, shared pictures and the web view’s own storage are left out.
- On Android 9 and later the file goes to the private backup of your Google account only when your phone can encrypt it with your screen lock. Google runs this service under its own terms. Prāṇātma cannot see the backup. It can also travel directly to a new phone during Android’s setup. Android 8 is left out because it cannot lock backups this way.
- It returns by itself when the app is installed again on a phone using the same account. Settings → Keep my progress → Phone backup switches it off. After that, or after a reset, the next backup is empty. You can also remove backups in Android or Google Drive settings.
- Save a locked copy writes a file only where you choose. It is encrypted on your phone with your password (AES-256, with PBKDF2 to slow down guessing). The password is never stored, so a forgotten one cannot be recovered. Opening a copy shows what is inside before it replaces anything.

- The app also keeps up to three rescue copies of the same progress in its own folder on the phone: the latest change, one from a day ago and one from before the last update. While you practise it notes the practice and the time, so closing the app does not lose it. These never leave the phone, whatever the backup choice is, and reset empties them.

## Buying Prāṇātma Plus

Plus opens with a yearly plan or one payment for life. Google Play handles the payment, the renewal and the receipt under its own terms. A yearly plan renews at the price Google Play shows until you cancel it there. If it ends, your history, shields, finished days, plan and flows stay on your phone. The app asks the Play Store app on your phone whether your Google account owns Plus, and keeps that yes or no, which kind it is and nothing else. It first asks when you open a path or the offer. After that it checks again whenever you open the app, so a slow payment is not missed. Prāṇātma never sees your name, card or email in the app, and still has no internet permission. Google gives the publisher an order record, as it does for every app. Restore my purchase brings Plus back on a new phone. Erasing local data does not remove a purchase or cancel a yearly plan.

## Breathing together

An invite is made on the phone and sent only through the app you choose. It holds a practice, a length and a start time, with a public link. It has no name, contact or practice history. Prāṇātma has no server for it, so the app cannot tell you whether the other person joined. The last invite is kept on the phone until it begins, you decline it or you reset.

## Your choices

Settings → Reset local data → Erase local data clears current app records and legacy hold records in that app or browser. Reset other installs separately. Browser clearing, private mode or uninstalling the app can also remove local history. Phone backup or a locked copy can bring it back.

While a practice runs on Android, its name and controls appear in the notification and on the lock screen until you end it. A YouTube button opens one public video in YouTube or your browser, under their terms. The app sends nothing with it.

Following a social link takes you to a third-party service. The site’s share controls provide the public homepage address and a generic invitation. No practice records are added. Cards are painted on the phone and shared only when you tap Share. A session card shows its length, technique and counts. A week or journey card shows total time, sessions, days and shields. An award card shows the shield or trophy and course progress. Cards can show your character. They never contain dates, clock times, notes, answers, feelings or names you gave a rhythm. Settings → Export my history is different: it saves every session with your feelings and reflections, only to the place you pick. The app keeps a temporary copy for sharing. It expires after 24 hours and is removed when the app next starts, or when you reset local data. You choose whether to copy, save or share. The device clipboard, downloads, receiving app and anyone you send it to can keep copies outside Prāṇātma. Resetting the app cannot withdraw those copies.

## Practice safely

Characters are creative prompts. Exhale timing is a touch timer, with no medical or diagnostic meaning. Choose your own pace whenever counts feel uncomfortable. Never practise while driving or in water. Consult a clinician before paced practice if you are pregnant, recovering from surgery or managing a health condition. Skip alternate nostrils with a blocked nose and humming with an ear or nose infection. Stop if dizzy, breathless or uncomfortable. Return to ordinary breathing. Seek medical help for severe or persistent symptoms.

Before Android release confirm the publisher's contact details, hosting policy and independent review of the practice guidance.
