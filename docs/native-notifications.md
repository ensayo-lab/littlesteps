# Native apps (Android and iOS) with on-phone reminders

Decided by Tim on 2026-12-08. From now on the app (LittleSteps, renamed **Andomi** by Ensayo Lab on 8 Dec 2026 (briefly Andami), subtitle "Little Steps for Families") is developed as native Android and iOS apps on the branch `native`. The web app on `main` (GitHub Pages) stays as it is: no changes to its design or behaviour.

## Adjustments for this branch (8 Dec 2026)

The spec was written against the skills on `main`. `native` starts from `updates-after-friendtest-december-2026` (Tim, 8 Dec 2026), so it carries the evidence-led skill path and the weekly rhythm. That changes three things:

- **Base:** `native` = the after-friend-test branch + native work. `main` and the live web app stay untouched.
- **Timing types (Part 3), decided by Tim on 8 Dec 2026:** `fixed` for m1, m6, m8 (bedtime start), m9 (the weekly talk, on its one day) and m10; `watch` for m2 ("Praise and small rewards") and m4 (the rewards chart or deal, since points are given through the day); `situation` for m5 and m7. **Change to Part 3:** `situation` skills get one quiet note (no sound, no pop-up) 15 minutes before the time the parent named, with Done, and none once the day is ticked. Without it a parent who picks Emotion coaching in round 1 would only get the check-in reminder. The quiet channel is therefore named "Quiet notes" rather than "Morning notes".
- **Weekly rounds** last 7–13 days, so a round can have up to 13 × 2 + 1 = 27 pending notifications (not 7). Still under iOS's 64; "plan only the current round" stays. Tests cover both rhythms.
- **Capacitor 9** is the current major (8 Dec 2026).
- **10-minute delivery window on Android (Tim, 8 Dec 2026):** the plugin's inexact alarms got a delivery window of up to 1 hour on the emulator (`window=+1h`). `android/…/ReminderWindow.java` replaces each one with `setWindow` (10 minutes, the shortest Android allows without the exact-alarm permission) plus a backup alarm allowed while idle from the end of the window, in case deep sleep (Doze) holds the first back. Whichever fires first shows the reminder through the plugin's own publisher; the other does nothing. Still no exact-alarm permission. Tim measures real delays on the Pixel over a few days.

## Prompt to paste into Claude Code

> Read docs/native-notifications.md and implement it on the branch `native`, never on `main`. Propose a plan for the first session in the "Build order" first and wait for my OK. Build one session per evening and stop at the end of each with the checks listed there. The first Android test happens without any store: signed APK files installed directly (Part 7). Keep all user-facing text in content JSON (rule 4) and every notification and calendar text discreet (rule 8, with tests). Don't add dependencies beyond the ones this document approves (rule 7). When a session is done, update CLAUDE.md on this branch (what this is, rules 2, 7 and 8, the journey, "Where we left off"), add the rows to docs/design-rationale.md, and add or update the entries in docs/ethical-deviation-log.md.

## Why

- The web app can only remind through calendar entries. Those can't be cancelled after the parent ticks the day, they can't be quiet, and on Android they need Google Calendar links that leave the phone (A1).
- A native app can schedule notifications on the phone itself. The operating system delivers them, and no server or push service is involved, so nothing leaves the phone (rule 1 still holds).
- Reminders then work the way each skill works, with less burden: no reminder once the day is ticked, and at most one alert with sound a day.
- One system for everyone (notifications), asked for once, head-on, at the moment it makes sense. The calendar is only the fallback for parents who decline notifications or find they don't arrive, and the parent can switch at any time.

## Ground rules for this branch

1. **`main` is frozen for this work.** All commits go to `native`. Never merge `native` into `main` without Tim's OK. GitHub Pages only deploys from `main`, so nothing from this branch is published on the web.
2. **Browser mode keeps working.** When the app runs in a browser (`npm run dev`), it keeps today's calendar behaviour, so screens can still be built and checked in the browser. All native behaviour sits behind `Capacitor.isNativePlatform()`.
3. **No visual redesign.** Use the existing components and styles. The only layout change allowed is safe-area padding (status bar, notch, gesture bar). New screens follow the visual guidelines in CLAUDE.md (one primary button per screen, no pop-ups).
4. **Approved new dependencies (rule 7, Tim, 8 Dec 2026):** `@capacitor/core`, `@capacitor/cli` (dev), `@capacitor/android`, `@capacitor/ios`, `@capacitor/local-notifications`, `@capacitor/app` (back button and app resume). Use the current Capacitor major for all of them. Anything else: ask first. The calendar fallback uses a small plugin written in this repository (no third-party calendar plugin).

## Part 1: The native shell

- **App id:** `io.github.ensayolab.andomi` (confirmed by Tim on 8 Dec 2026 with the rename to Andomi; it can't change once testers have the app, because Android would treat it as a different app and they would lose their data). App name and subtitle from `content/ui.json`; the subtitle stays inside the app and the stores (A9).
- **Native build mode:** `vite build --mode native` with base `./`, no vite-plugin-pwa (no service worker in the app), and the same production CSP (`connect-src 'none'`). Scripts: `build:native`, `cap:sync` (build:native + `npx cap sync`), `android` (`npx cap open android`), `ios` (`npx cap open ios`). The web build (`npm run build`) must produce exactly what it does today.
- **Network blocked at system level on Android:** remove the `INTERNET` permission from the Android manifest in release builds and check that the app still loads (assets are served locally). If it doesn't load, keep the permission, write down what failed, and log it (A12 below). The CSP stays in either case.
- **Android back button:** `@capacitor/app` `backButton` calls the app's existing `back()`; on This week it leaves the app.
- **Safe areas:** padding with `env(safe-area-inset-*)` so the top bar and buttons are never under the status bar or gesture bar (Android 15 draws apps edge to edge).
- **Icons:** reuse the existing icon artwork (`public/icons/`), Android adaptive icon with the mark inside the safe zone. No new design.
- **Test menu:** shown in debug builds, hidden in release builds (there is no `?test` in a native app). Use a build flag, for example `VITE_TEST_MENU`.
- **iOS needs a Mac with Xcode** to build. Tim works on Windows, so Android comes first (Android Studio on Windows) and iOS is session N5. If iOS is built on a hosted macOS runner instead of a Mac, log it as B10.

## Part 2: Reminder modes

`AppState.reminders` gets three native values next to the existing web ones (`google`, `file`, `offer` stay for browser mode and old saved data):

| Mode | What it means |
|---|---|
| `notifications` | The app schedules notifications on the phone (default once the parent turns them on) |
| `calendar` | The parent adds calendar entries through the phone's own calendar app (fallback) |
| `none` | No reminders. The plan and ticks still work in the app |

Plus `reminderPrefs: { morningNote: boolean; morningTime: 'HH:MM' }`, defaults `{ morningNote: true, morningTime: '08:00' }`. Both are included in export and removed by "Delete everything".

## Part 3: Notifications that fit the skill

### Timing type per skill

Add `timing` to each module in `content/modules.json`:

| Type | Skills | How the skill works | Reminders per practice day |
|---|---|---|---|
| `fixed` | m1 special time, m6 staying calm (the 1-minute pause) | Done at a planned time | One at the chosen time |
| `watch` | m2 specific praise | Can happen any time; the chosen time is when parent and child are usually together | A quiet morning note, then one at the chosen time only if the day isn't ticked yet |
| `situation` | m5 calm consequences (later) | Only when something happens; can't be scheduled | None for the moment itself (later: a quick "it happened" note in the app) |

m3 and m4 get their type when their round content exists (ask Tim). A content test checks that every module with `trial` content has a `timing`.

### What gets scheduled

A pure function `plannedNotifications(state, now)` in `src/notifications.ts` returns the full list of notifications that should be pending right now. It doesn't call the plugin. For each, it gives the id, kind, time, title, body, channel and actions:

- **fixed, practice day not ticked:** `practice` at `plan.time`. Channel `reminders`. Action: **Done**.
- **watch, practice day not ticked:**
  - `morning` at `morningTime` if `morningNote` is on and the chosen time is at least 3 hours later. Channel `quiet`.
  - `last_call` at `plan.time`. Channel `reminders`. Action: **Done**.
- **Check-in** (round not checked in): `checkin` on `plan.checkinDate`, 30 minutes before the practice time (same rule as the calendar, `reminders.json > trial_checkin.minutes_before_practice`). Tapping it opens the check-in.

The list never includes:

- anything in the past;
- a day that is ticked;
- days in `plan.earlier`;
- anything after the current round's check-in;
- anything between rounds;
- anything when the mode isn't `notifications`.

**No escalation:** a missed reminder is never repeated, and nothing gets more insistent. That's rule 6.

**Ids:** deterministic 32-bit integers, for example `kind * 100_000_000 + yyyymmdd` (Android requires 32-bit ids). Then the plan can be compared with what's pending without storing anything extra.

**Limit:** a round has at most 3 days × 2 + 1 = 7 pending notifications. iOS allows 64 per app, so plan only the current round, never further ahead.

### Keeping notifications in step

`syncNotifications(state)`:

1. Reads what's pending.
2. Cancels anything not in `plannedNotifications`.
3. Schedules what's missing.
4. Removes today's delivered notifications once today is ticked, where the plugin allows it.

Call it after every state change that affects reminders (plan made or changed, tick or untick, check-in done, mode or prefs changed), and on every app start and resume (`@capacitor/app` `appStateChange`). Untick a day while its time is still ahead, and its reminder comes back.

### Delivery

- **Android:** two notification channels, `reminders` (default importance: sound or vibration) and `quiet` (low importance: no sound, no pop-up). Channel names are discreet, from content ("Reminders", "Morning notes").
- **Android timing:** don't request exact alarms. `SCHEDULE_EXACT_ALARM` is denied by default for new apps on Android 14+, and `USE_EXACT_ALARM` is only for calendar and alarm clock apps. Use inexact scheduling that's allowed while idle (`allowWhileIdle`). Reminders may arrive a few minutes late, which is fine for these skills. Note in the test results how late they arrive on Tim's phone.
- **iOS:** the morning note uses the passive interruption level (lands in the notification list without lighting the screen or making a sound). Check whether `@capacitor/local-notifications` supports it. If it doesn't, stop and ask Tim: either accept a normal morning note, or add a small native patch.
- **Text:** titles and bodies come from content and follow rule 8, the same as calendar text. Practice and last call use the module's `event_title` and `event_notes` (or `trial.shorter`, via `trialContent()`). Check-in uses `reminders.json > trial_checkin`. New content goes in `reminders.json > notifications`. Draft wording for Tim to review:
  - `last_call`: title "Coach: whenever it fits today", body "If a small moment fits in today, that's plenty. Tap Done if it happens." (Tim asked for a less pressing wording than the first draft, "Coach: still time today", 8 Dec 2026.)
  - `test`: title "Coach: test reminder", body "Reminders are working."
  - Channel names "Reminders" and "Morning notes".
- **Discretion tests:** extend `src/discretion.test.ts` to every notification title, body, channel name and action label, including the dummy-marker check that no tailoring answer or "when" words get through.

### The Done action

- Start with **Done** opening the app and ticking the day. The parent then sees the highlighter moment on This week. This is reliable on both platforms.
- Check whether the action can tick without opening the app, with the app in the background and also after it was closed. There are reports of action listeners not firing when iOS has unloaded the web view. If it's reliable on both platforms, ask Tim whether to switch.
- An "In an hour" action for fixed skills is optional. Build it only if background handling is reliable, and then only once per day.

## Part 4: Turning reminders on (replaces the calendar step on native)

After step 3 ("Add reminders" in the fast start, or after a round check-in that plans a new round), the native app shows a **Reminders** screen instead of the calendar screen. It shows it only when the mode isn't decided yet. Once the parent has chosen, later rounds follow that choice without asking again, and This week shows one line: "Reminders set for this round".

The Reminders screen (texts in `experience.json > reminders_native`, draft):

- Title: "Reminders for this round"
- Exactly what they'll get, worded per timing type:
  - fixed: "A reminder at {time} on each practice day."
  - watch: "A quiet note in the morning, and a reminder at {time} only if you haven't ticked the day yet."
  - all types: "One reminder on {checkin_day} for the 2-minute check-in."
  - all types: "Once you tick a day, its reminder is cancelled. Reminders are set on this phone; nothing is sent from the app."
- Primary: **Turn on reminders**. This triggers the system prompt (Android 13+ notification permission; iOS standard alert and sound, no provisional mode).
  - Granted: mode `notifications`, sync, go to This week.
  - Denied: the same screen changes to "Reminders are off in your phone's settings", with **Open phone settings** (primary), **Use my calendar instead** and **Continue without reminders**. On iOS a refusal can't be asked again from the app, so this is the way back.
- Secondary: **Use my calendar instead** (mode `calendar`, the calendar flow in Part 5).
- Text link: **No reminders for now** (mode `none`).

## Part 5: Calendar fallback on native

A small Capacitor plugin in this repository, `CalendarBridge`, with no third-party code:

- **`addEvent({ title, notes, start, end, timeZone, rrule? })`**
  - **Android:** an `Intent.ACTION_INSERT` on `CalendarContract.Events.CONTENT_URI` with title, description, begin and end time, time zone and `RRULE`. It opens the phone's calendar app filled in, and the parent taps Save. No permission and no network, so A1 (Google Calendar links) is not needed on native. Check that Google Calendar and Samsung Calendar honour the repeat rule. If one doesn't, add the practice days as single entries instead.
  - **iOS:** `EKEventEditViewController` (EventKitUI) with the event filled in, the repeat rule and an alarm at the start time. It returns saved or cancelled. On iOS 17+ this editor should need no calendar permission; check it. If iOS does ask, use write-only access with a discreet usage text, and log it.
- **`openNotificationSettings()`:** opens this app's notification settings (Android `ACTION_APP_NOTIFICATION_SETTINGS`, iOS `openSettingsURLString`). Also used by Part 4.

The calendar screen on native lists the two entries from `eventsFor()`, unchanged: the practice series and the check-in. Each is a row that opens the calendar app and shows "Added" once saved (Android can't report saving, so mark it as added when the parent comes back). Calendar text stays exactly as today; the existing discretion tests cover it.

## Part 6: Settings and "Reminders not arriving?"

- **Entry point:** a text link at the bottom of This week, "Reminders and settings" (assumption, Tim to confirm). It opens the Settings screen, which is still a placeholder. Build only its **Reminders** section now; the rest stays a placeholder.
- **Reminders section:**
  - Mode: Phone notifications / Calendar entries / No reminders (radio list).
  - For watch skills: "Quiet note in the morning" on or off, and its time.
  - **Send a test reminder:** arrives in about 10 seconds. The screen says to lock the phone and wait.
  - Link: **Reminders not arriving?**
- **"Reminders not arriving?"** is one screen with three steps, in order:
  1. Send a test reminder.
  2. If it didn't arrive: **Open phone settings**. On Android, add one line that some phones stop reminders to save battery, and that switching off battery saving for this app helps.
  3. **Use my calendar instead.** This switches the mode to `calendar`, cancels everything pending, and opens the calendar flow for the rest of the current round and its check-in.
- **Switching modes:**
  - Calendar to notifications: the screen says "Your calendar entries stay. You can delete them in your calendar."
  - Notifications to calendar: everything pending is cancelled.
- **Permission taken away later:** on start and resume, if the mode is `notifications` but permission is no longer granted, This week shows one quiet line, "Reminders are off in your phone's settings · Fix", which opens "Reminders not arriving?". Never a pop-up, never red.
- **Test menu (debug builds only):**
  - list the pending notifications (time, kind, title);
  - "Move today's reminders to 1 minute from now";
  - switch the reminder mode.

## Part 7: Android test without a store

The first Android test (Tim, then friends) uses an APK file installed directly. No Google Play upload and no Play Console account.

- **Build types:**
  - Debug builds are for Tim during development: installed from Android Studio over USB, with the test menu.
  - Testers get a **signed release APK**: test menu hidden, INTERNET permission removed (Part 1), the same build a store would get later.
  - Add a script `apk:release` that builds the native web code, syncs, and runs Gradle `assembleRelease`.
- **Signing key:**
  - Create one upload keystore for Andomi.
  - Never commit the keystore or its passwords: read them from a file listed in `.gitignore` (for example `android/keystore.properties`) or from environment variables.
  - Tim keeps a backup (password manager). Android only installs an update over an app signed with the same key. If the key is lost, testers must uninstall, and uninstalling deletes their data.
  - The same key can be used later for Google Play.
- **Versions:** every tester build raises `versionCode` by one and sets `versionName` (for example `0.2.0-test.3`). Show the version on the Settings screen (from the build, not hard-coded text) so testers can say which build they have.
- **Updates:** testers install the new APK over the old one, and their data stays. **Never uninstall to update**, because uninstalling deletes all data (export and import aren't built yet). The tester guide says this in its first lines.
- **Tester guide:** `docs/tester-install-android.md`, short and plain, for Tim to send with the APK:
  - Download the file.
  - Allow "Install unknown apps" for the app you opened it from (browser, Files, a messaging app).
  - Install.
  - Play Protect may say the app is unknown or offer to scan it. Choosing to scan sends the app file to Google, never your data. Either choice is fine.
  - To update, install the new file over the old one. Never uninstall.
  - Open Settings → "Send a test reminder" once after installing.
- **Sending the APK:** privately to each tester, through a channel Tim chooses (for example a direct message or a private file link). Not as a public GitHub Release, because the repository is public and anyone could install it.
- **Developer verification:** Google's developer verification for apps installed outside stores is enforced from 30 Sep 2026 only in Brazil, Indonesia, Singapore and Thailand, and from 2027 everywhere on certified Android phones. Before testers outside those countries are affected, Tim registers either the free limited-distribution account (for up to 20 devices, no ID needed) or a full verification. Check the status before each tester round. Installing over USB with `adb` keeps working either way.
- **iOS has no equivalent:** testing on iPhones needs TestFlight (Apple Developer Program) or devices registered to a paid developer account. That waits for N5.

## Tests

- **Unit tests** (Vitest) for `plannedNotifications`, one per row:
  - fixed and watch skills;
  - ticked today, unticked again with time still ahead;
  - morning note on, off, and too close to the chosen time;
  - shorter variant;
  - mid-round change (`earlier` days get nothing);
  - check-in done;
  - between rounds;
  - mode `calendar` and `none` (empty list);
  - past times dropped;
  - ids are unique and 32-bit.
- **Content tests:** every module with `trial` has `timing`; every notification text exists; length limits as for calendar titles.
- **Discretion tests:** extended as in Part 3.
- **Web unchanged:** `npm run build` output still has the PWA and the CSP, and the existing tests pass unchanged.

## Build order (one session per evening)

**N1. Native shell (Android).**
- Branch `native`, Capacitor, the native build mode, safe areas, back button, removing the INTERNET permission, icons, test menu flag. Nothing about reminders yet.
- Also set up the signing key and the `apk:release` script (Part 7).
- Checks: runs on Tim's Pixel from Android Studio; the whole fast start and This week work; data survives closing the app; no network (CSP present, and INTERNET removed or logged); web build unchanged.
- Release check: the signed release APK installs on the Pixel from the file (not from Android Studio). Install a second build with a higher `versionCode` over it, and the data is still there.

**N2. Notification plan (logic and content only).**
- `timing` in modules.json, `reminderPrefs`, `plannedNotifications`, ids, the new content, unit, content and discretion tests. No plugin calls yet.
- Checks: all tests pass; Tim reviews the draft wording.

**N3. Notifications on the phone (Android).**
- Local notifications plugin, the two channels, the Reminders screen with the permission flow, `syncNotifications` on change and resume, cancelling on tick, the Done action (opens the app), the Settings Reminders section, the entry link, the test reminder, test menu tools.
- Checks on the Pixel:
  - deny, then allow, the permission;
  - the test reminder arrives with the phone locked;
  - a watch day: morning note is quiet, last call arrives;
  - tick before the time: no last call;
  - untick: the reminder is back;
  - check-in reminder;
  - Done ticks the day;
  - how many minutes late reminders arrive.

**N4. Calendar fallback and "not arriving" (Android).**
- `CalendarBridge` Android side, the calendar screen on native, mode switching, "Reminders not arriving?", the permission-taken-away line.
- Checks: switch notifications → calendar mid-round and back; entries open in Google Calendar (and Samsung Calendar if available) with the repeat rule; revoke permission in phone settings and see the line.

**N4b. Friend test build (Android, no store).**
- `docs/tester-install-android.md`, the version on Settings, the first tester release APK, and the CLAUDE.md and deviation log updates for direct installs (B8, B11).
- Checks:
  - Tim installs the release APK on a second Android phone if one is available (a different brand helps, because some brands stop reminders to save battery), following only the tester guide.
  - Run the N3 and N4 checks on that phone.
  - An update installed over it keeps the data.

**N5. iOS (needs a Mac).**
- iOS platform, the `CalendarBridge` iOS side (EventKitUI), passive morning note, permission prompt, the same checks as N3 and N4 on an iPhone.
- Also check whether Done can tick in the background on both platforms (Part 3).

## Design rationale rows to add (on `native`)

| Where | What | Problem it solves | Evidence |
|---|---|---|---|
| Reminders (native) | On-phone notifications, timed by skill type (fixed, watch, situation) | Calendar reminders fire at one moment even for skills that can happen any time, and keep firing after the day is done | Gollwitzer & Sheeran 2006 (a specific when-plan); Koerting et al. 2013 (timing is a practical barrier) |
| Reminders (native) | At most one alert with sound a day, none once ticked, never repeated | Reminders have modest effects and can turn into nagging | Alkhaldi et al. 2016 (prompts: modest effect); rule 6 |
| Reminders screen | Explain exactly what's coming, then ask for permission once | A refusal is close to final on iOS; surprise notifications feel pushy | User control (Aldridge et al. 2024) |
| Settings | Switch to calendar entries any time; "Reminders not arriving?" | Some phones block or delay notifications | Practical barriers (Koerting et al. 2013) |

## Ethical deviation log entries (on `native`)

- **A1 Google Calendar links:** not used in the native app (the calendar app's own insert screen replaces them). Mark it "Closed for native" once N4 works; it stays open for the web app.
- **A10 Notifications show text outside the app** (rule 8): lock screen and notification shade, possibly a paired watch. They stay on the phone (no push service). The text follows rule 8 and is tested.
- **A11 Calendar fallback entries leave the phone** (rule 1): same as A2, now only for parents who choose the calendar.
- **A12 INTERNET permission kept on Android** (rule 2): only if N1 shows the app can't load without it.
- **B8 App stores** (rule 1 in spirit): distributing through Google Play and Apple (TestFlight or App Store) means the stores see installs, device models and system crash reports. They don't see app data. Tell testers. Not used for the first Android test (Part 7); it applies once iOS testing or a store release starts.
- **B11 Direct APK install** (rule 1 in spirit, safety): the APK travels through whatever channel Tim uses to send it, and Play Protect may offer to send the app file to Google for a scan. Neither sees app data. Installing from outside a store asks testers to allow unknown apps for one app; the tester guide explains this. Decided by Tim, 8 Dec 2026.
- **B9 New dependencies** (rule 7): the Capacitor packages listed above, approved by Tim on 8 Dec 2026.
- **B10 Hosted macOS build runner:** only if used for iOS builds.

## Later, not in this work

- The `situation` skills' "it happened" note in the app.
- Offering fewer reminders at a round check-in when a round had no ticks (ask Tim first).
- Checking that IndexedDB in the native web view is never cleared by the system. If it can be, move saved data to native storage. That needs a dependency, so ask first.
- Store listings, privacy labels and the developer accounts (Google Play one-off fee, Apple Developer Program yearly fee).
