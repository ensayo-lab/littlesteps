# Ethical deviation log

This log records every point, while creating this app, where we departed from the strongly worded guidelines set at the start: above all privacy, but also safety, honesty about evidence and minimal dependencies. It covers both **what the app does** (part A) and **how the app is made and hosted** (part B).

For each entry: what happened, which guideline it bends, why we did it, how we minimised the risk, who decided, and when to look at it again. Rule 9 in `CLAUDE.md`: never deviate silently. Add new entries at the end of the right part. When a deviation ends, mark it **Closed** with the date instead of deleting it.

## The guidelines we started with (kit, 21 Nov 2026)

1. All user data stays on the phone. The app never sends data anywhere. No analytics, crash reporting, third-party scripts or accounts.
2. Network blocked in the published app (`connect-src 'none'`).
3. Wellness, not medicine. No diagnosis, screening or medical claims.
4. Content is data, not code.
5. Help is one tap away.
6. Never make the parent feel behind or judged.
7. Minimal dependencies.

Added during the build: rule 8 (discreet outside the app) and rule 9 (this log).

## Summary

| # | Deviation | Guideline | Status |
| --- | --- | --- | --- |
| A1 | Google Calendar links on Android | 1, 2 | Open, review after friend test |
| A2 | Calendar entries leave the phone | 1 | Open, review after friend test |
| A3 | No network block in development mode | 2 | Accepted |
| A4 | Temporary test menu | Design rationale, 6 | Closed for testers 3 Dec 2026: only shown after opening the app with `?test` |
| A5 | Saved data from the first fast start discarded | Data ownership | Closed (one-off), confirmed by Tim |
| A6 | Fast start instead of the full intake | Design rationale | Open, review after friend test |
| A8 | "Missed a day?" kept in special time tips | 6 (wording) | Closed 2 Dec 2026: wording rule changed |
| A9 | App name on the home screen ("Andomi", before "LittleSteps") | 8, visual guideline 7 | Partly resolved 8 Dec 2026 (native app); web app still "LittleSteps"; review after the first tester round |
| B1 | Hosting on GitHub Pages | 1 | Open, tell testers |
| B2 | Public repository | Privacy of the maker | Accepted |
| B3 | GitHub user ID looked up via GitHub's API | 1 (in spirit) | Closed (one-off) |
| B4 | AI-assisted code and content | 3, honesty about evidence | Open until professional review |
| B5 | Evidence given from memory | Honesty about evidence | Open, check before citing |
| B6 | Build tools with known advisories | 7 | Open, re-check before launch |
| B7 | Testing with Tim's own phone and calendar | 1 (in spirit) | Accepted |
| B9 | New dependencies for the native apps (Capacitor) | 7 | Accepted (Tim, 8 Dec 2026) |
| A10 | Notifications show text outside the app (native) | 8 | Open, review after the first tester round |

---

## Part A: in the app

### A1. Google Calendar links on Android

- **What:** On Android, "Add your reminders" offers one Google Calendar link per entry (`calendar.google.com/calendar/render?action=TEMPLATE…`). Tapping it opens Google Calendar with the entry filled in.
- **Guidelines bent:** 1 and 2. The link carries the entry's title, notes, start and end times, time zone and repeat rule to Google. The link also stays in the phone's browser history.
- **Why:** Reminders at the planned moment are a key ingredient (design rationale: implementation intentions, home practice). On Android, Google Calendar often can't open the .ics file, and Chrome refuses to open calendar apps through intent links (tested on Tim's phone, 22 Nov 2026: nothing opened). Without the link, most Android parents would get no reminders.
- **Risk minimised by:**
  - The parent chooses to tap; the app itself still makes no request (`connect-src 'none'` stays in the published app).
  - Rule 8: titles and notes look ordinary and contain nothing about the child, the family, the parent's answers or their own words. `src/discretion.test.ts` enforces this and checks the link carries only those six fields.
  - The screen says what goes to Google and offers the .ics file instead.
  - Once saved, the same text would sync to Google anyway for Google Calendar users.
- **Decided by:** Tim, 22 Nov 2026.
- **Tested:** Tim confirmed on 3 Dec 2026 that the Android reminders work on his phone. The iPhone .ics file is still untested (Safari and the home-screen app): test it before iPhone users join the friend test.
- **Review:** After the friend test. Drop it if a no-network method that works on Android appears.
- **Native app (branch `native`, 8 Dec 2026):** to be closed for native in N4, when the phone's own calendar app opens filled in (`CalendarBridge`, no network). Until then the native debug builds on Tim's phone use the same Google Calendar links when "Use my calendar instead" is chosen. No tester build gets this interim.

### A2. Calendar entries leave the phone

- **What:** Even with the .ics file (no network from the app), entries the parent adds usually sync to their calendar provider (Google, Apple, Microsoft) and can show on the lock screen.
- **Guideline bent:** 1.
- **Why:** The calendar is the only reminder channel that works without the app sending notifications or running in the background.
- **Risk minimised by:** Reminders are optional ("Not now", no guilt text). Rule 8 discretion for every title and note. The screen's privacy line says entries may sync.
- **Decided by:** Original kit, made explicit by Tim on 22 Nov 2026 with rule 8.
- **Review:** Friend test: ask testers whether the entries ever felt exposing.
- **Update, 7 Dec 2026 (branch, not yet live):** The weekly rhythm adds a daily practice series of up to 13 days and a weekly check-in entry. Same rule 8 checks: every new skill's titles and notes are in `src/discretion.test.ts`, which now also blocks words like "feelings", "upset", "bedtime" and "stickers".

### A3. No network block in development mode

- **What:** The Content-Security-Policy that blocks the network is only in the published build.
- **Guideline bent:** 2.
- **Why:** The policy breaks live reloading while developing.
- **Risk minimised by:** Development builds never reach users. GitHub Pages only serves the published build, and its `index.html` is checked for `connect-src 'none'` after each build.
- **Decided by:** Original kit (rule 2 names this itself).
- **Review:** None needed.
- **Native app (branch `native`, 8 Dec 2026):** the Android *debug* build (Tim's own phone, installed from Android Studio) keeps the system INTERNET permission, which live reload and debugging need. The CSP with `connect-src 'none'` is in every native build, debug included. Release builds for testers remove the INTERNET permission (`android/app/src/release/AndroidManifest.xml`); if a release build ever can't load without it, that becomes A12.

### A4. Temporary test menu, including "Start over"

- **What:** From the second time the app is opened, a test menu at the bottom of every screen jumps to any screen; "Start over" deletes everything on the phone.
- **Guidelines bent:** Design rationale (every feature must trace to a reason for parents); 6 in spirit (a tester could land on a half-built screen).
- **Why:** Lets Tim test every screen on a real phone during the build.
- **Risk minimised by:** Hidden during the parent's first run. "Start over" says what it deletes.
- **Decided by:** Tim, 22 Nov 2026.
- **Review:** **Remove or hide behind a developer flag before the link goes to friends.**
- **Update (3 Dec 2026):** Hidden behind a flag. Opening the app once with `?test` in the address turns the menu on for that phone (stored with the app's data); `?test=off` turns it off. Testers never see it unless given that link. Note: on iPhone, an app added to the home screen keeps its own storage, so the flag has to be set inside it. Delete the menu once the app is finished.

### A5. Saved data from the first fast start discarded

- **What:** Data saved by the first fast-start version (version 1) is ignored after the update, so the fast start begins again.
- **Guideline bent:** Data ownership (export didn't exist yet, so the data couldn't be saved first).
- **Why:** Version 1 had no practice plan, and only Tim had used it.
- **Risk minimised by:** Happened before any testers. From now on, changes to saved data must migrate it.
- **Decided by:** Claude while building fast start v2, 22 Nov 2026. Confirmed by Tim, 23 Nov 2026.
- **Review:** Before the friend test: add migrations for any further changes to saved data.

### A6. Fast start instead of the full intake

- **What:** The 8-question intake, "Your plan" and "Set up your week" were replaced by a fast start (age, pick a skill, when) and a 3-day trial. Tailoring by difficulties and stress starts at the first weekly check-in.
- **Guideline bent:** The original design (journey and design rationale), not a non-negotiable rule. Ethically relevant because parents in a harder situation (for example "I often shout") get the generic start first.
- **Why and evidence:** See `docs/design-rationale.md` (change log, 22 Nov 2026) and `docs/fast-start-v2.md`.
- **Risk minimised by:** All three starting skills are low-risk, positive skills. Help stays one tap away on every screen. Consequence-based skills are never offered as a start.
- **Decided by:** Tim, 22 Nov 2026.
- **Review:** Friend test: does the plan feel relevant, and do parents answer the deferred questions?

### A8. "Missed a day?" kept in the special time tips

- **What:** Special time's "When it doesn't work" list keeps the line "Missed a day? That's normal. Pick it up the next day."
- **Guideline bent:** Rule 6 wording. The check-in tailoring spec (`docs/checkin-tailoring.md`, wording principle 5) lists "missed" as a word never to use.
- **Why:** The sentence uses the word to normalise, not to count or blame, and it's the parent's own likely thought put into words. The spec's principle was written for check-in questions.
- **Risk minimised by:** It's a tip the parent reads, never a count or a message about them; no screen tracks or shows missed days. New check-in and tailoring text still avoids the word.
- **Decided by:** Tim, 25 Nov 2026.
- **Review:** With the professional content review (B4).
- **Closed, 2 Dec 2026:** Tim relaxed the wording rule. Everyday words like "hard" or "missed a day" are now allowed where people would naturally say them, as long as the text never judges, never counts what wasn't done, and follows the word with normalising or a next step (rule 6 in `CLAUDE.md`, wording principle 5 in `docs/checkin-tailoring.md`). This line meets the new rule, so it is no longer a deviation. The overall tone still goes to the professional content review (B4).

### A9. App name on the home screen ("Andomi", before "LittleSteps")

- **What:** The app is called "LittleSteps" (before: "Coach" on the home screen and in the top bar, "Everyday Behaviour Coach" as the full name). The name shows on the home-screen icon, in the app switcher, the browser tab, the install prompt and the web address (`ensayo-lab.github.io/littlesteps/`).
- **Guidelines bent:** Rule 8 (anything that shows outside the app looks ordinary to an outsider) and visual guideline 7 ("neutral app name and icon"). "Little" can hint at young children to someone glancing at the phone.
- **Why:** A name of its own, chosen by Tim for the move to the `ensayo-lab` organisation. "Coach" was neutral but too generic to find or remember.
- **Risk minimised by:** The name says nothing about behaviour, parenting, health or a particular child, and also reads as "small steps" in any habit. Calendar entries keep "Coach: " plus the activity, so nothing on the lock screen or in a shared calendar carries the app name (rule 8 and `src/discretion.test.ts` unchanged). The icon is abstract and neutral: four dots that grow as they rise, the first ones on a highlighter stroke (new icon, Tim, 5 Dec 2026), nothing about children or family. Calendar notes still say "Open the coach app".
- **Decided by:** Tim, 5 Dec 2026.
- **Review:** After the friend test: ask testers whether the name on their home screen felt fine to them, or would feel awkward if someone else saw it.
- **Update, 8 Dec 2026 (branch `native`):** Tim renamed the app to **Andami**, by the organisation **Ensayo Lab**, with the subtitle **"Little Steps for Families"**. Andami is a made-up word that says nothing about children, family or behaviour (renamed **Andomi** the same day, see below), so the part of this deviation that came from "Little" on the home screen is resolved for the native app. The subtitle does name the topic, so it stays inside the app and the stores: on the Welcome screen (under the name in the top bar), later on About, and in the store listings (App Store subtitle, opening of the Play short description). It never appears on the home screen, in notifications, calendar entries, file names or anything shared; `src/discretion.test.ts` checks that neither the name nor the subtitle (nor "LittleSteps") reaches calendar or notification text. Store pages are public and anyone searching can read the subtitle, but finding the app on a phone shows only "Andomi". Android itself shows the app name next to each notification, which is why the name, not the subtitle, has to be the neutral one. The live web app on `main` and the repository (`ensayo-lab/littlesteps`, web address `/littlesteps/`) keep the old name until after the friend test: renaming the repository changes the address and would break the friends' installed web app. Before registering: check that "Andomi" is free on Google Play and the App Store and do a quick trademark search (EUIPO; Spain and Latin America for the Spanish version). Review the subtitle's wording with testers in the first tester round.
- **Update, 8 Dec 2026 (later):** Tim changed the name to **Andomi** (from *andar*, Spanish for "to walk": step by step). Like Andami it says nothing about children, family or behaviour on the home screen. The name is never explained through "andamio" (scaffolding). If an About screen gets a line on the name, it says: es "Andomi viene de andar: paso a paso.", ca "Andomi ve d'andar: pas a pas.", en "Andomi comes from andar, Spanish for 'to walk': step by step." App id `io.github.ensayolab.andomi`. The discretion tests now also block "Andami". The web app on `main` and the repository (`ensayo-lab/littlesteps`) keep the old name until after the friend test.

### A10. Notifications show text outside the app (native app)

- **What:** In the native app, reminders appear on the lock screen, in the notification shade and possibly on a paired watch: the skill's calendar title and notes ("Coach: 5 min special time"), "Coach: whenever it fits today", the check-in reminder, and in the phone's settings the channel names "Reminders" and "Quiet notes".
- **Guideline bent:** Rule 8 (anything shown outside the app must look ordinary to an outsider).
- **Why:** Reminders at the planned moment are a key ingredient (design rationale, implementation intentions). On-phone notifications can be cancelled once the day is ticked and can be quiet, which calendar entries can't.
- **Risk minimised by:** The texts are the same discreet calendar texts (titles "Coach: " plus an everyday activity, at most 32 characters, nothing about children, family, behaviour, emotions or health, never the parent's answers or "when" words). `src/discretion.test.ts` checks every notification title, body, channel name and the Done label, and runs every skill, age band, version and rhythm through `plannedNotifications` with dummy answers. Notifications are scheduled and delivered by the phone itself: no push service, nothing leaves the phone. At most one with sound a day, none once the day is ticked. The phone's own lock-screen setting (hide sensitive content) still applies.
- **Decided by:** Tim, 8 Dec 2026 (`docs/native-notifications.md`).
- **Review:** After the first tester round: ask testers whether anything on their lock screen felt too revealing.

---

## Part B: in how the app is made and hosted

### B1. Hosting on GitHub Pages

- **What:** The app is downloaded from GitHub Pages (from 5 Dec 2026 at `ensayo-lab.github.io/littlesteps/`, before that `elduderino7.github.io/behaviour-coach/`). Each download, and each update check when the installed app is opened online, means the phone contacts GitHub (owned by Microsoft), which sees the IP address, device and browser type, and time.
- **Guideline bent:** 1 ("never sends data anywhere"). No data entered in the app is sent, but the visit itself is visible to GitHub.
- **Why:** Free static hosting, and the code is published openly so the privacy promises can be checked (kit, session 0).
- **Risk minimised by:** Only the app's own files are fetched: no cookies, accounts, analytics or third-party scripts. After the first visit, the app works fully offline. Nothing the parent enters is ever part of these requests.
- **Decided by:** Original kit.
- **Review:** Say this plainly on the About and privacy screen (still to build) and in the tester onboarding note. Consider other hosting before any public launch.
- **Update, 8 Dec 2026:** The native app (Andomi) is not downloaded from GitHub Pages: testers install an APK, later the stores. The stores will show "Ensayo Lab" as the developer, and Google Play and Apple see who installs the app (their own accounts and policies, not ours). Write this into the store privacy labels and the tester note (N4b).
- **Planned, after the friend test:** renaming the repository to `andomi` moves the web app from `https://ensayo-lab.github.io/littlesteps/` to `https://ensayo-lab.github.io/andomi/`. GitHub redirects the git address but not the Pages address, so the old one returns 404 and installed copies stop updating. Saved data belongs to `ensayo-lab.github.io` as a whole and carries over in the same browser, but iPhone home-screen web apps keep their own storage. Plan: change `REPO_BASE` with the rename, and publish a small repository with the old name whose page sends visitors on and whose service worker moves installed copies across. Tim decides when (8 Dec 2026: after the friend test).

### B2. Public repository

- **What:** The code, content and project documents (design rationale, interview guide, this log) are public on GitHub, from 5 Dec 2026 in the `ensayo-lab` organisation (`ensayo-lab/littlesteps`), before that under Tim's username (`elduderino7/behaviour-coach`).
- **Guideline bent:** None for users: no user data is ever in the repository. It does make the project publicly linked to Tim's GitHub account: the organisation's members can be visible, and earlier commits keep Tim's username.
- **Why:** Open source lets anyone check the privacy promises.
- **Risk minimised by:** Commits use GitHub's private "noreply" address, so Tim's email isn't published. Testers' data never leaves their phones, so it can't end up in the repository.
- **Decided by:** Original kit (public repository); noreply address agreed by Tim, 22 Nov 2026; move to the `ensayo-lab` organisation decided by Tim, 5 Dec 2026.
- **Review:** Before adding interview notes or tester feedback anywhere: keep them out of the repository.
- **Update, 8 Dec 2026:** The app is now called Andomi (A9); the repository keeps the name `ensayo-lab/littlesteps` until after the friend test. Store listings will name Ensayo Lab as the developer and need a public contact address and privacy policy: use an Ensayo Lab address, never Tim's personal one.

### B3. GitHub user ID looked up via GitHub's API

- **What:** To build Tim's noreply address, Claude asked GitHub's public API for the account's user ID, from Tim's computer.
- **Guideline bent:** 1 in spirit (a request to an outside service during the build).
- **Why:** The ID is needed for the noreply address that keeps Tim's email out of public commits (B2).
- **Risk minimised by:** Only the username was sent, which is already public. No other data.
- **Decided by:** Claude, 22 Nov 2026, after Tim gave his username for this purpose.
- **Review:** Closed (one-off).

### B4. AI-assisted code and content

- **What:** The code, this documentation and parts of the parenting content were written with Claude: in Claude Code on Tim's computer, and in a claude.ai chat that read the repository and wrote `docs/fast-start-v2.md` into the project folder.
- **Guidelines bent:** 3 and honesty about evidence. Parenting advice drafted with AI can sound confident without being checked.
- **Why:** Speed for a small, private Stage 1 test.
- **Risk minimised by:**
  - All content is marked `"status": "draft"`, and the app shows a "Draft content" label.
  - The techniques come from established parent-training programmes (sources in `docs/sources.md`), not invented by AI.
  - No user data is ever shared with an AI: testers' data exists only on their phones.
  - Every change goes through Tim before it's published.
- **Update, 7 Dec 2026:** The skill order and four new skills (emotion coaching, bedtime routine, weekly family check-in, a kind word to yourself), the reworked "Praise and small rewards" and the weekly texts for rewards and consequences were drafted by Claude from a targeted literature review that Claude also wrote (AI-assisted, not systematic; most figures from abstracts). All of it is marked draft and goes to the psychologist with the rest. The evidence for ages 10–16 is much thinner than for younger children: the teen texts rest mainly on associations, not trials. The claim "praising effort works better than praising talent" was taken out of the teen praise text and needs the reviewer's view before it comes back.
- **Decided by:** Tim (kit and working style).
- **Review:** Before the friend launch, ideally a psychologist reviews the modules (session 8 plan). Remove the draft label only after that.

### B5. Evidence given from memory

- **What:** Some claims were made from Claude's training knowledge without a fresh source check: the colour research behind the palette (Valdez & Mehrabian 1994, Jonauskaite et al. 2020, Elliot & Maier 2014), and why Android intent links fail.
- **Guideline bent:** Honesty about evidence.
- **Why:** Low-stakes design choices that needed a quick answer.
- **Risk minimised by:** Flagged as unchecked at the time. The palette was chosen by Tim by eye, not justified by those claims. The intent-link explanation was confirmed in practice (the links didn't open on Tim's phone).
- **Decided by:** Claude, 22 Nov 2026.
- **Review:** Check the sources before citing them anywhere public.
- **Update, 7 Dec 2026:** The weekly check-in timing cites the "fresh start" effect (Dai, Milkman & Riis 2014) and the general point that motivation drops when a chosen change is postponed, both from memory and not in the literature review. They support a choice (Monday as the default check-in day, start straight away) that Tim can change, not a claim shown to parents.

### B6. Build tools with known advisories

- **What:** `npm audit` reports 4 moderate advisories in build-time packages (vite-plugin-pwa → workbox-build → glob, minimatch).
- **Guideline bent:** 7 (minimal, trustworthy dependencies).
- **Why:** vite-plugin-pwa is the allowed tool for offline use; the advisories are in its build-time helpers.
- **Risk minimised by:** These packages only run while building, on Tim's computer and GitHub's build servers. They are never shipped to phones; the app itself contains only Preact and idb-keyval.
- **Decided by:** Original kit (dependency list); checked by Claude, 22 Nov 2026.
- **Review:** Run `npm audit` again before the friend launch and update when fixes are released.
- **Update (8 Dec 2026, branch `native`):** `@capacitor/cli` (a build-time tool) brings `tar` (high-severity advisories about extracting archives) and another `cross-spawn`, `glob` and `minimatch`. Like the others, they only run on Tim's computer while building and syncing the Android project; none of it is inside the app. No fix without a breaking change yet (`npm audit fix --force` not used). Re-check before each tester APK.

### B7. Testing with Tim's own phone and calendar

- **What:** Testing puts real entries ("Coach: …") into Tim's own calendar and Google account.
- **Guideline bent:** 1 in spirit (Tim's own data goes to Google).
- **Why:** The calendar step can only be verified on a real phone.
- **Risk minimised by:** It's Tim's own data and choice. Entries follow rule 8 and can be deleted from the calendar.
- **Decided by:** Tim, 22 Nov 2026.
- **Review:** None needed.

### B9. New dependencies for the native apps (Capacitor)

- **What:** The native Android and iOS apps (branch `native`, `docs/native-notifications.md`) add `@capacitor/core`, `@capacitor/app` and `@capacitor/android` (Capacitor 9), with `@capacitor/cli` as a build tool. `@capacitor/local-notifications` 9.0.0 installed in N3 (8 Dec 2026); its manifest's exact-alarm permission is removed (reminders are inexact). `@capacitor/ios` waits for N5. Building the plugins needs Java 21: Gradle's standard toolchain resolver (`org.gradle.toolchains.foojay-resolver-convention`, added by Android Studio at Tim's click, 8 Dec 2026) downloads Eclipse Temurin 21 onto the build computer. Build-time only, never in the app.
- **Guideline bent:** 7 (only Vite, TypeScript, Preact, vite-plugin-pwa, idb-keyval and Vitest).
- **Why:** A web app can only remind through calendar entries. A native shell lets the phone itself schedule reminders, with nothing leaving the phone.
- **Risk minimised by:** Capacitor is open source and maintained by Ionic. It serves the app from inside the APK and sends nothing anywhere; no push service, Firebase or Google services (the template's google-services hook is removed). The web build doesn't contain any of it: native code sits behind a build-time flag, and `npm run build` produces byte-identical files (checked on 8 Dec 2026). Cloud backup of the app's data is switched off (`allowBackup="false"` and `data_extraction_rules.xml`), so the parent's data isn't copied to Google Drive (rule 1); a direct transfer to the parent's own new phone is left as Android does it. Anything else needs Tim's OK first; the calendar fallback will be a small plugin in this repository, not third-party code.
- **Decided by:** Tim, 8 Dec 2026 (`docs/native-notifications.md`, ground rule 4).
- **Review:** Before each tester APK: `npm audit`, and check Capacitor's release notes for anything that would add network access.
