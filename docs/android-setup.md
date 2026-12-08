# Android: setting up, running and building (Tim)

For the native app on the `native` branch (`docs/native-notifications.md`). Windows.

## Once

1. Install **Android Studio** (developer.android.com/studio). It brings the Java runtime and the Android SDK. In its first-run wizard keep the standard setup.
2. **Java 21 for building** is downloaded automatically: the notifications plugin needs it (Android Studio itself brings Java 25), and `android/settings.gradle` has Gradle's standard toolchain resolver (foojay), so the first build fetches Eclipse Temurin 21 into Gradle's own folder. Nothing to do.
3. On the Pixel: Settings → About phone → tap **Build number** seven times. Then Settings → System → Developer options → turn on **USB debugging**. Connect the phone by USB and allow this computer.
4. The app id is `io.github.ensayolab.andami` (confirmed by Tim on 8 Dec 2026; in `capacitor.config.ts` and `android/app/build.gradle`). Once testers have the app, the id can't change without them losing their data. If you installed a build with the old id `io.github.ensayolab.littlesteps`, uninstall that one: it is a separate app now.

## Every time you want to try a change on the Pixel (debug build)

```powershell
npm run cap:sync
```

```powershell
npm run android
```

The second command opens the project in Android Studio. Pick the Pixel at the top and press the green **Run** button. The debug build has the test menu (after the fast start, at the bottom of every screen).

## The signing key (once, before the first release APK)

Every release APK must be signed with the same key, or testers can't install updates over the old app (and uninstalling deletes their data).

1. Create the key. It asks for a password for the key store and one for the key; choose them yourself and save both, plus the `.jks` file itself, in your password manager:

```powershell
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v -keystore "$env:USERPROFILE\andami-upload.jks" -alias andami -keyalg RSA -keysize 4096 -validity 10000
```

2. Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in the path and both passwords. Git ignores this file; never commit it, the `.jks` file or the passwords. (Instead of the file you can set the environment variables `ANDAMI_STORE_FILE`, `ANDAMI_STORE_PASSWORD`, `ANDAMI_KEY_ALIAS`, `ANDAMI_KEY_PASSWORD`.)

## A release APK (what testers get)

1. In `android/app/build.gradle`, raise `versionCode` by one and set `versionName` (for example `0.2.0-test.2`).
2. Build it (the script uses the Java that comes with Android Studio):

```powershell
npm run apk:release
```

3. The file is `android/app/build/outputs/apk/release/app-release.apk`. No test menu, no INTERNET permission.

## N1 checks on the Pixel

- Debug build from Android Studio: the whole fast start and This week work; the top bar and buttons are clear of the status bar and gesture bar; the Back gesture goes back one screen and on This week leaves the app; close the app (swipe it away) and open it again: everything is still there.
- Release APK: copy `app-release.apk` to the phone (or send it to yourself) and install it from the file. Uninstall the debug build first, because the two are signed with different keys (this is the only time you uninstall). The app should load without the INTERNET permission; if it shows a blank screen, tell Claude (that becomes A12).
- Update: raise `versionCode`, build again, install the new APK over the old one. The plan and ticks must still be there.
