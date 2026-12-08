# Design rationale: why each part of the journey exists

Every feature answers a known reason parents drop out of parenting programmes, or uses an ingredient linked to better outcomes. If a feature can't be traced to this table, it doesn't belong in Stage 1.

Full review with sources: "Literature review: what makes parenting and behaviour change programmes engaging" (project docs index, item 8).

## What success means

Decided by Tim, 6 Dec 2026. This is the philosophical, high-level goal behind every decision.

- **Success means that parents and children have a better quality of life:** subjectively, in how they feel day to day, and objectively, in how they deal with their environment (home, school, other people).
- **It does not mean continued engagement.** Time in the app, return visits or completed rounds are never goals in themselves, and the app is allowed to end. Engagement is only a means.
- **Working assumption:** regularly practising the recommended strategies, which are strongly based on evidence, leads to that outcome. That is why practice sits at the centre of the app, and why use and practice count only as intermediate signs (proxies), never as success.
- **Testing the assumption:** we want to establish it with a randomised controlled trial with outside measurement (for example teacher ratings or a recorded play task coded by someone who doesn't know the group). The stages towards it are in the "Behaviour coach: evidence ladder" document (4 Dec 2026, kept outside this repository): Level 0 credible by design, 1 usable and acceptable (friend test), 2 signals of change (open pilot), 3 which version works better (alongside), 4 feasibility RCT, 5 definitive RCT. Evidence never comes from personal data in the app, except the explicit opt-in donation; research data is collected separately, with consent, by a research partner.

## The journey in one line

Welcome → Intake → Your plan → Set up your week (when, who, reminders) → weekly loop [This week: practise and tick → Check-in → Next step + preview + share] → Finished. "Welcome back" catches anyone who drifts away.

## Feature → evidence

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Welcome | Normalising, non-judgemental opening; "any parent or carer" | Stigma, feeling judged, "programmes are for other parents"; fathers feeling excluded | Koerting et al. 2013 (qualitative synthesis); Gonzalez et al. 2023 (father engagement low); NICE NG87 (tell parents it isn't about bad parenting) |
| Welcome | Private, on-phone use | Stigma; fear of being reported or labelled | Aldridge et al. 2024 (web delivery linked to engagement); Opie et al. 2024 (privacy lowers stigma barriers) |
| Intake | Tailored plan by age, difficulties, stress, time and learning style | Low perceived relevance | Aldridge et al. 2024 (tailoring, user control); Lustria et al. 2013 (tailored > untailored, small effect) |
| Your plan | "Why this module" line for each module | Relevance; trust | Koerting et al. 2013 |
| Your plan | Week 1 deliberately small (special time) | Early cliff after module 1 | ParentApp: 97% module 1 → 46% module 2; Kaminski et al. 2008 (positive interaction has the largest effects) |
| Set up your week | If-then practice plan ("When ___, I'll practise ___") | Practice hard to fit in; parents' own attention difficulties | Gollwitzer & Sheeran 2006 (implementation intentions, d = .65 over 94 tests); the 2024 update of the meta-analysis (642 tests) gives d = .27–.66 depending on the outcome, lower after correcting for bias (Sheeran, Listrom & Gollwitzer 2024); parental ADHD linked to lower between-session practice |
| Set up your week | Practice partner via share menu | No one to keep you going (biggest single lever); co-parent consistency; fathers | Day & Sanders 2018 (brief support roughly doubled completion); Musiat et al. 2021 (guidance +12% completion) |
| Set up your week | Calendar reminders (check-in on by default) | Forgetting to return | Alkhaldi et al. 2016 (prompts: modest effect) |
| This week | Practice front and centre; daily tick (no streaks) | Home practice is the weakest link and the strongest predictor | Chacko et al. 2016 (homework ~41–48%); home practice predicts outcomes |
| This week | Learning style; short version; minutes = 5 → short by default | Practical load; different learning styles | Koerting et al. 2013; Aldridge et al. 2024 (user control) |
| This week | "I already do this" | "Already use the strategies" → programme feels irrelevant | Koerting et al. 2013 |
| Check-in | Pre-filled days; adaptation; repeat-short option | Falling behind; practice too hard | Koerting et al. 2013; Chacko et al. 2016 |
| After check-in | Preview of next week + share with partner | Early cliff; keeps the partner loop going | ParentApp drop-off; Kelders et al. 2012 (new content and dialogue support predict adherence) |
| Welcome back | Never "behind"; restart short | Missing sessions makes parents feel too far behind to return | Koerting et al. 2013 (catch-up helps) |
| Finished | Graduation, no pressure to continue | Goal is behaviour change, not maximum use | Yardley et al. ("effective engagement") |
| Fast start step 2 | "Good fit if…" line per skill; reason for the recommended start | Low perceived relevance; choosing blind | Koerting et al. 2013 (relevance); Aldridge et al. 2024 (user control) |
| Fast start step 3 | Skill preview before the time question: what you'll do, why it works, before the first time, a hint for picking the time (Tim, 3 Dec 2026) | First skill felt generic; a time chosen without knowing the activity fits worse | Koerting et al. 2013 (relevance, trust); Gollwitzer & Sheeran 2006 (a specific, realistic when-plan) |
| This week | "Change time or days" during a round | Wrong timing is the most common practical barrier; waiting for the check-in to fix it | Koerting et al. 2013 (practical barriers, timing) |
| After a round check-in | Ask before adding reminders ("Not now") | Pressure; reminders the parent didn't want | User control (Aldridge et al. 2024); rule 6 |
| Not included | Streaks, badges, points for the parent | Weak evidence in parenting; risk of guilt | Gamification evidence mostly physical activity; user-first commitments |

## One coherent rhythm for the parent

- **Once a week (about 5 minutes):** check in, see next week, set the when, optionally share.
- **Most days (minutes chosen at intake):** practise with the child, tick the day.
- **Nothing else.** No other prompts from the app. The calendar entries the parent chose, and their partner, are the only nudges.

## What to watch in the friend test

These numbers show whether parents can use the app and fit it into family life (evidence ladder, Level 1). They are not success in the sense above: they are the first links in the chain towards it. The stages where programmes usually lose people: intake completed → week 1 check-in → module 2 started → days practised per week → programme completed. Plus whether a partner was named and shared with. See docs/interview-guide.md.

## Change log

### 2026-11-22: fast start (decided by Tim)

The full intake, plan and "Set up your week" are replaced by a three-step fast start: age → pick a skill → how you'll do it (with calendar entries). Reason: get the parent from opening the app to a planned first week as fast as possible, since the biggest drop-off happens before and right after module 1.

What is kept, and where it moved:

| Ingredient | Where it is now |
| --- | --- |
| Tailoring by age | Asked up front (the only question) |
| Week 1 small, special time first | Special time is pre-marked "Recommended start"; the alternatives (praise, staying calm) are also low-effort, positive starts. Consequences, rewards and routines are not offered as a start, so the consequences gate still holds |
| If-then practice plan | Step 3, with the plan line shown back before saving |
| Reminders (check-in on by default) | Step 3: one button creates daily practice and weekly check-in |
| Short version for low time | Step 3: "About 5 minutes" (default) or "About 10 minutes" |
| Tailoring by difficulties, stress, co-parent, learning style, goal | Asked at the first check-in, when routing for weeks 2–4 first needs it |
| Practice partner | Share button on This week (to build) |

What to watch in the friend test: whether fewer up-front questions makes the plan feel less relevant ("why this module" is no longer shown for week 1), and whether parents answer the deferred questions at check-in.

### 2026-11-22: fast start v2, one decision and a 3-day trial (decided by Tim)

Full spec: `docs/fast-start-v2.md`. Step 3 asks only "When could you…?"; the app plans the rest.

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Fast start step 3 | One question ("When could you…?"), everything else defaulted | Overload at the point of least context; drop-off before the first try | Cognitive load and default effects (design principle); Gollwitzer & Sheeran 2006 and Sheeran, Listrom & Gollwitzer 2024 (specific when-plan, d = .27–.66 by outcome) |
| Fast start step 3 | 3-session trial from tomorrow, check-in on day 4 | Steep drop between first and second session | ParentApp: 97% → 46% from module 1 to 2; early second touchpoint |
| Calendar | Event title says the activity; notes carry the steps | Practice is the weakest link; the cue arrives when it's needed | Chacko et al. 2016 (home practice ~41–48%); home practice predicts outcomes |
| Day-4 check-in | "Try a different time" when it was hard | Wrong timing is the most common practical barrier | Koerting et al. 2013 (practical barriers, timing) |

Implementation notes: on Android the calendar step uses Google Calendar links, an agreed exception to rule 2 (see CLAUDE.md), because Chrome doesn't open calendar apps through intent links. Public holidays aren't skipped (known limit).

### 2026-11-22: discreet calendar text and a deviations log (decided by Tim)

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Calendar | Entries look ordinary to outsiders but are clear to the parent (rule 8) | Stigma and fear of being judged or labelled when others see the phone or a shared calendar | Koerting et al. 2013 (stigma); Opie et al. 2024 (privacy lowers stigma barriers) |
| Whole app | Every departure from the rules is recorded with its reason (`docs/ethical-deviation-log.md`, rule 9) | Trust: the promises can be checked (the code is open source) | Design principle |

### 2026-11-25: check-in tailoring (docs/checkin-tailoring.md)

25 Nov 2026: check-in tailoring (docs/checkin-tailoring.md). The day-4 "How did it go?" question was replaced by result + "What would make the next round easier?". Rows are added as each part is built.

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Round check-in | "What would make the next round easier?" with fixes as options | Wrong timing, practice hard to fit in, resistance; feeling judged when asked what went wrong | Koerting et al. 2013 (practical barriers); solution-focused framing; engagement review (feeling judged) |
| Round check-in | Shorter version on request | Practice is hard to fit in | Weekly adaptation rationale (short repeat); implementation intentions (Gollwitzer & Sheeran 2006) |

### 2026-12-02: everyday tone, not forced positivity (decided by Tim)

The wording rule (CLAUDE.md rule 6, wording principle 5 in `docs/checkin-tailoring.md`) no longer bans words like "hard", "didn't work" or "missed a day". They're allowed where people would naturally say them, as long as the text never judges, never counts what wasn't done, and follows a hard word with normalising or a next step. Reason: text that steers around everyday words sounds forced, and forced reassurance is less believable; the overall tone stays warm and positive. Feeling judged remains the barrier this guards against, so the "What would make the next round easier?" row above still holds: options stay as fixes the parent can choose.

### 2026-12-02: 3 + 3 days, pause, forgotten ticks (decided by Tim)

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Round check-in | Next round starts the same day as the check-in (3 + 3 days, no gap day); check-in reminder just before the practice time | Momentum lost between rounds; a gap day breaks the new habit early | Habit formation depends on repetition in a stable context (Lally et al. 2010); implementation intentions (Gollwitzer & Sheeran 2006) |
| Round check-in | "Pause here for now" from round 2, with "Plan the next round" on This week | Parents who stop feel they've failed and don't come back | Koerting et al. 2013 (catch-up and flexibility help); rule 6 |
| This week | Tick a forgotten day of the current round | Check-in pre-selection wrong when a tick was forgotten, which can feel like being marked down | Rule 6; accuracy of self-monitoring |
| Round check-in | Weekly rhythm not offered until the weekly check-in exists | A choice that leads to an unfinished screen | Friend-test readiness |

### 2026-12-07: evidence check, journey rules and a weekly rhythm (decided by Tim)

Built on the branch `updates-after-friendtest-december-2026` while two friends test the live app (not pushed). Source: the targeted literature review "LittleSteps: evidence check of current content and strategies to add" (claude.ai document, 7 Dec 2026; AI-assisted and not systematic, figures to be checked by the reviewer psychologist, see B4 and B5 in the deviation log). Tim's rules for the path: (1) most effective skills first, as a general rule; (2) three suggestions that fit the rhythm the parent chose; (3) a cohesive path that builds on what the parent practised, accepting small losses in effectiveness for that.

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Fast start step 2 | Round 1 offers Praise and small rewards (recommended), Special time and Emotion coaching; Staying calm moves to later rounds | The strongest components were only reachable in the weekly rhythm; the three starts were the gentler half | Leijten et al. 2019 (positive reinforcement d 0.50 with vs 0.22 without, 154 trials); Kaminski et al. 2008; emotion-oriented programmes externalising d 0.31 (meta-analyses 2023) |
| Skill 2 | "Praise and small rewards": praise plus one "when…, then…" reward a day, no chart | Praise alone didn't raise compliance in experiments; it's the package of praise and reward that works | Leijten et al. 2018, 2019; labelled vs unlabelled praise no different (Leijten 2016) |
| New skill | Emotion coaching moments (both age bands, 3-day rounds) | Upsets and big feelings; the best-supported new short skill | Moderate confidence: three quarters of trials test one programme family (Tuning in to Kids); Havighurst et al. 2010 |
| New skill | A kind word to yourself (self-compassion), offered after Staying calm | Parent stress and self-blame; a parent-only track | Low to moderate: self-compassion g 0.69, parenting stress g 0.44 in controlled mindfulness studies (small trials) |
| Round 2 check-in | A page of its own: keep 3-day rounds, move to a weekly rhythm, or pause | Some skills need set-up or get worse before better, so a 3-day round can end at the worst point | Literature review sorting rule (3-day vs weekly); Leijten 2018 (ignoring often worsens first) |
| Weekly rhythm | Practice every day (the family check-in once a week) until a fixed check-in weekday, Monday by default; a new skill starts straight away and gets at least 7 days before its first check-in (7–13 days), the same skill at least 5 | Tim's question: continue to Monday or start straight away? A short stub until Monday would check in at the worst point for charts and ignoring; waiting delays the new skill | Charts, bedtime routines and ignoring take 1–2 weeks to settle (Park 2022; Mindell 2009; Leijten 2018). A fixed weekday is a stable cue; Mondays as a "fresh start" landmark (Dai, Milkman & Riis 2014, from memory, B5) |
| Weekly rhythm | Weekly skills: rewards chart or deal, then calm consequences (planned ignoring and brief time-out for 4–9), and the bedtime routine (4–9) or the weekly family check-in (10–16) | Strongest evidence reachable sooner; age-fitting routines | Leijten 2019 (consequences d 0.52 vs 0.32); time-out d 1.57 and ignoring d 0.88 on compliance (Leijten 2018); Dadds & Tully 2019; sleep interventions OR 0.51 (Park 2022); teen evidence thin (Pinquart 2017; Van Ryzin 2016) |
| Skill picker | Three suggestions per step from one tested function (`src/journey.ts`): evidence order, then cohesion (after a skill for the parent, one with the child; consequences only after a reward skill; "Builds on …" note) | Choosing blind; a path that jumps around | Tim's three rules; Leijten 2022 (focused programmes ranked higher than packed ones) |
| Content | Softer claims: "a strong reward" (not "the strongest"); praise "tells your child what to repeat" (not "teaches far more"); 5:1 praise is an optional tip; "a few more days make it easier" (not "a habit") | Claims the newer studies don't support | Leijten 2016; Weeland 2022; Singh 2024 (habits take a median of 59–66 days) |

What changed in the rules:
- The old `routing.json` four-week plan and its gate ("m5 only after m3 or m4") are superseded by `src/journey.ts`. Calm consequences now need a reward skill first (Praise and small rewards, or the chart), which keeps the caution without hiding the skill with the strongest evidence.
- Clear instructions and routines (m3) is no longer suggested: the review found no link between direct commands and programme effects. It stays in the content as a support skill.
- Still open from the review: an if-then cue line in the calendar notes, one opt-in refresher round 6–8 weeks after finishing, a mood signpost from the weekly check-in, and the thin teen evidence on the agenda for the professional interviews. The teen texts rest mainly on associations, not trials.

### 2026-12-08: extra days before a round starts (decided by Tim)

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| This week | A tick on a day after the round was planned but before its first day (for example the day of the fast start) shows as a filled "extra" mark in front of the round's marks; tapping it unticks it. It doesn't count towards the round or the check-in | A parent who starts straight away ticked and saw nothing happen, so the effort seemed lost | Rule 6 (only what was done is shown, never what wasn't); self-monitoring of what was done |

### 2026-12-08: the name Andomi (briefly Andami; decided by Tim, branch `native`)

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Everywhere | App name "Andomi" by Ensayo Lab; subtitle "Little Steps for Families" only on Welcome, About and in the stores | A name on the home screen and next to notifications that hints at children or family can embarrass the parent; the store and the first screen still need to say who the app is for | Rule 8 and visual guideline 7; A9 in the deviation log. Andomi comes from *andar* ("to walk"): step by step |

### 2026-12-08: on-phone reminders in the native app (decided by Tim, branch `native`)

From `docs/native-notifications.md`. N2 builds the plan (`src/notifications.ts`); the phone starts showing them in N3.

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Reminders (native) | On-phone notifications, timed by skill type: fixed (one at the chosen time), watch (quiet morning note, then one at the chosen time only if not ticked), situation (one quiet note 15 minutes before the time the parent named) | Calendar reminders fire at one moment even for skills that can happen any time, and keep firing after the day is done | Gollwitzer & Sheeran 2006 (a specific when-plan); Koerting et al. 2013 (timing is a practical barrier) |
| Reminders (native) | At most one alert with sound a day, none once ticked, never repeated | Reminders have modest effects and can turn into nagging | Alkhaldi et al. 2016 (prompts: modest effect); rule 6 |
| Reminders (native) | Situation skills (emotion coaching, calm consequences) get a quiet note before the time the parent said things usually come up | A skill that can't be scheduled still needs a cue, or a parent who picks it in round 1 gets no nudge at all | If-then cue at the likely moment (Gollwitzer & Sheeran 2006); Tim, 8 Dec 2026 |
| Reminders screen | Explain exactly what's coming, then ask for permission once | A refusal is close to final on iOS; surprise notifications feel pushy | User control (Aldridge et al. 2024) |
| Settings | Switch to calendar entries any time; "Reminders not arriving?" | Some phones block or delay notifications | Practical barriers (Koerting et al. 2013) |
| Reminders (native, Android) | A 10-minute delivery window with a backup while the phone sleeps, without the exact-alarm permission | Android delivered inexact reminders up to an hour late; a reminder long after the planned moment misses the cue | If-then cue at the planned moment (Gollwitzer & Sheeran 2006); Tim, 8 Dec 2026 |
