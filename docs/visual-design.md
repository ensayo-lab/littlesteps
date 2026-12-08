# Visual design: "calm notebook"

Decided by Tim on 2026-12-02. Replaces the "periwinkle + mint" palette and the system font. The reference screens live on the Design canvas "Behaviour coach: design direction" in Tim's claude.ai account; this file describes everything needed to build them without it.

The journey, logic and content stay as they are, with two layout changes: the home screen leads with today's practice, and the round check-in shows one question per screen.

## Prompt to paste into Claude Code

> Read docs/visual-design.md and implement it. Propose a plan first and wait for my OK. Build it in the order of the "Build order" section, one part per evening, and commit after each part. Don't change journey logic, routing or saved data. Keep all user-facing text in content JSON (rule 4). Bundle the fonts with the app; never load anything from a CDN (rule 1). When done, update CLAUDE.md ("Where we left off" and the Tech section), add the rows below to docs/design-rationale.md, and tick the acceptance checklist in this file.

## Why

A rendering of the app on 2026-12-02 showed clean, accessible screens where every element is the same 2 px outlined box in one blue. Nothing leads, so the app reads as a form rather than a coach. The daily practice, the one thing a parent returns for, isn't the most visible thing on the home screen. The round check-in stacks three questions on one scrolling screen. The evidence behind the app has no visual voice.

The aim is a balance: modern and clean like today's apps, and calm and reassuring like an evidence-based coach. The metaphor is a parent's notebook, not a dashboard: paper, ink and a highlighter.

## The seven guidelines

Every new screen and component is checked against these. Add them to CLAUDE.md under "Non-negotiable rules" as a short "Visual guidelines" list.

1. **One thing per screen.** One job and one filled (primary) button per screen. Check-in questions come one at a time.
2. **The practice is the hero.** Home opens on today's practice and the tick. Example, tips and "why" follow below.
3. **Paper, ink and a highlighter.** Flat surfaces, hairline dividers, no shadows, no gradients as decoration, no photos or illustrations of children. Moss green is for actions. Yellow is only for what the parent did or chose.
4. **Evidence in the margin.** "Why this works", "Because you said" and short coach remarks are margin notes in the serif italic: present, quiet, never in the way.
5. **Never behind.** No red outside Help, no empty "missed" marks, no counts of what wasn't done. A day not ticked looks exactly like a day still to come.
6. **Readable when tired.** 18 px body text, lines under 60 characters, tap targets of at least 48 px (44 minimum for small links), WCAG AA contrast in light and dark, reduced motion respected.
7. **Discreet and quiet.** Neutral app name and icon, no pop-ups. One moment of motion: the highlighter stroke when a day is ticked.

## Tokens (`src/styles.css`)

Replace the current `:root` and dark-mode blocks with these. Rename the variables throughout the stylesheet; don't keep the old names as aliases.

```css
:root {
  /* Colour: light */
  --paper: #F6F7F4;        /* page background */
  --surface: #FFFFFF;      /* cards and lists */
  --ink: #1E2B27;          /* text, 13.7:1 on paper */
  --ink-soft: #3D4C47;     /* secondary body text, 8.4:1 */
  --pencil: #556660;       /* notes and labels, 5.7:1 on paper, 6.1:1 on surface */
  --line: #D9E0DA;         /* hairlines and card borders (decorative) */
  --control: #7B8A84;      /* radio rings and chevrons, 3.6:1 on surface */
  --moss: #2F5F4F;         /* buttons, links, focus, selected rings, 6.8:1 on paper */
  --on-moss: #FFFFFF;      /* 7.3:1 */
  --sage: #E4EEE8;         /* selected rows, tags; moss text on it 6.2:1 */
  --mark: #E1E6E2;         /* neutral day marks, draft tag */
  --highlighter: #F5D76E;  /* done and chosen only; ink on it 10.4:1 */

  /* Type */
  --font-body: 'Atkinson Hyperlegible Next', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-serif: 'Literata', Georgia, 'Times New Roman', serif;

  /* Shape */
  --radius-tag: 6px;
  --radius-cell: 8px;
  --radius-list: 16px;
  --radius-card: 20px;
  --radius-pill: 999px;

  font-family: var(--font-body);
  font-size: 18px;
  line-height: 1.55;
  color: var(--ink);
  background: var(--paper);
}

@media (prefers-color-scheme: dark) {
  :root {
    --paper: #131A17;
    --surface: #1B2420;
    --ink: #E8EEEA;        /* 13.5:1 on surface */
    --ink-soft: #C4D0CA;   /* 11.1:1 on paper */
    --pencil: #A6B5AE;     /* 7.5:1 on surface */
    --line: #2C3833;
    --control: #7F918A;    /* 4.8:1 on surface */
    --moss: #8CC4AE;       /* 8.9:1 on paper */
    --on-moss: #102019;    /* 8.6:1 */
    --sage: #22352D;       /* ink on it 11.1:1 */
    --mark: #33403B;
    --highlighter: #E9C95B; /* dark ink text on it, 9.1:1 */
  }
}
```

On the highlighter, text is always `#1E2B27` in both modes (it's a light colour in dark mode too).

**Spacing:** multiples of 4 px; the usual steps are 4, 8, 12, 16, 20, 24, 28, 32. Screen side padding 24 px. Space between sections 24–28 px.

**Borders and depth:** 1 px `--line` on lists and cards. 2 px is used in one place only: the suggested option on the next-step screen (2 px `--moss`). No `box-shadow` anywhere, except the inset ring on today's day mark.

## Fonts

Two families, both under the SIL Open Font License, bundled with the app:

| Family | Use | Files to bundle (woff2, latin + latin-ext subsets for Spanish and Catalan) |
| --- | --- | --- |
| Atkinson Hyperlegible Next | Body, buttons, labels, inputs | 400, 700 |
| Literata | Headings, card titles, quotes, margin notes | 400, 600, 400 italic |

- Download them from the official sources (the Google Fonts download for each family, or the projects' own release pages) and put the files in `public/fonts/` with each family's `OFL.txt`.
- Declare them with `@font-face` in `src/styles.css`, `font-display: swap`, `unicode-range` per subset.
- Add `woff2` to `workbox.globPatterns` in `vite.config.ts` so they work offline.
- The production CSP stays `default-src 'self'`, so self-hosted fonts load and nothing else does. Check this.

**Type scale** (size / line height in px; sentence case everywhere, no all-caps):

| Role | Font | Size | Weight | Used for |
| --- | --- | --- | --- | --- |
| Display | Literata | 32 / 40 | 600 | Welcome headline only |
| Title | Literata | 30 / 38 | 600 | Screen titles, skill name on the practice card |
| Question | Literata | 28 / 36 | 600 | Check-in questions, coach message headline |
| Heading | Literata | 22 / 30 | 600 | Sections on home (Example, When it doesn't work) |
| Card title | Literata | 21 / 28 | 600 | Skill names in lists, the suggested option (24 / 32) |
| Quote | Literata italic | 21 / 31 | 400 | The example sentence the parent can say |
| Coach line | Literata | 20 / 30 | 400 | The sentence after a headline ("That's normal…") |
| Body | Atkinson | 18 / 28 | 400 | Main text |
| Secondary | Atkinson | 17 / 26 | 400 | Lists, options, intros |
| Small | Atkinson | 16 / 24 | 400 or 700 | Links, row descriptions, Help and Back |
| Note | Atkinson | 15 / 22 | 400 | Step labels, round labels |
| Tag | Atkinson | 14 / 22 | 700 | Tags ("Recommended start", "Suggested") |
| Margin note | Literata italic | 16 / 24 | 400 | Why this works, Because you said, encouragement |

Buttons and selected rows use weight 700. Times use `font-variant-numeric: tabular-nums`.

## Components

Restyle the existing classes where they exist; add the new ones. Icons are small inline stroke SVGs (1.8–2.2 px stroke, round caps), `aria-hidden="true"`, in their own component (`src/icons.tsx`). No icon library (rule 7).

| Component | Class today | New look |
| --- | --- | --- |
| Top bar | `.topbar` | 56 px. Left: the app name ("Andomi", A9 in the ethical deviation log) in Literata 600, 19 px, moss (home; on Welcome with the subtitle "Little Steps for Families" below it in Literata italic, 14 px, ink-soft) or a moss "Back" link with a left chevron. Right: Help. |
| Help | `.help-button` | Ink-coloured pill outline, 1.5 px, 44 px tall, 16 px bold text. It stays on every screen but no longer competes with the primary button. |
| Primary button | `.primary` | Full width, 56 px, pill radius, moss fill, `--on-moss` bold text. One per screen. On form screens it sits at the bottom of the screen (flex spacer above). |
| Secondary action | `.secondary` | A text button: moss bold text, no border, 44 px tall, centred under the primary ("Not now", "Skip"). |
| Choice list | `.choices` / `.choice` | One container: surface, 1 px line border, 16 px radius, rows split by hairlines. Each row is 50–56 px with a radio ring on the left (20 px, 2 px `--control`). Selected row: sage background, bold text, ring becomes a 6 px moss ring with a surface centre. Prefer native `<input type="radio">` inside a `<label>` (or keep `aria-pressed` buttons inside `role="radiogroup"` with `role="radio"` and `aria-checked`). |
| Navigation rows | `.choice.card` (Pick a skill) | Same list container. Each row: Literata 21 px title, 16 px pencil description, a chevron on the right. Tapping moves on, no radio. |
| Time rows | `.chips` / `.chip` (step 3) | A choice list where the time sits right-aligned in tabular figures (17:00), instead of "label · time" chips. "Another time" is the last row. The days and time chips under "Change" keep chip shape, restyled: surface, 1 px line, selected = sage + moss text. |
| Tag | `.badge` | Sage background, moss text, 14 px bold, 6 px radius. Used for "Recommended start", "Suggested", "Short version". |
| Draft tag | `.draft-label` | `--mark` background, ink-soft text, 400 weight: neutral, never the positive colour. |
| Step progress | `.progress` | Three short bars (24 × 6 px, 3 px radius, moss = reached, line = not yet) plus the text "Step 2 of 3" in 15 px pencil. Only for real sequences (fast start, check-in steps). |
| Practice card | `.exercise` + `.tick-box` | One hero card on home (below). Surface, 1 px line, 20 px radius, 20 px padding. |
| Round marks | new `RoundMarks` | One bar per session of the round (10 px tall, 5 px radius, 6 px gap, full card width shared equally), each with a label below in 14 px. Done = highlighter, label "Thu, done". Today = surface with a 2 px moss inset ring, bold label "Fri, today". Any other day, past or future = `--mark`, label "Mon". Never a different look for a past unticked day. |
| Tick button | `.tick` | Inside the card. Not ticked: primary style with a check icon, "I practised today". Ticked: sage background, ink text, moss check icon, "Practised today". The day mark turns to highlighter. |
| Margin note | `.because`, `.why`, `.note` notes | Literata italic 16 / 24, pencil (or ink-soft) colour. For "Because you said …", the words "Because you said" carry a highlighter band behind the lower part of the text (like a marker stroke: a background from 58 % to 92 % of the line height). No left border bars. |
| Lists of tips | "When it doesn't work" | Plain paragraphs separated by hairlines, 12 px vertical padding. No bullets. |
| Help contacts | `.call` | Surface rows in a list container; the number in moss bold, tabular figures. Help keeps its own clarity: this screen may use a stronger ink heading. |
| Focus | all | 3 px moss outline, 2 px offset, on everything focusable. |

## Screens

### Welcome

```
Coach                                   ( Help )
[Draft content]
Most parents have days when            ← Display, Literata 32
nothing seems to work.
That's normal, and it doesn't mean     ← Coach line, Literata 20
anything is wrong with your parenting.
This coach shares a few practical skills …   ← Body
───────────────────────────────────────
[phone icon] Everything you enter stays on this phone…
───────────────────────────────────────
[info icon]  Not therapy, and it doesn't diagnose anything. In a crisis… Help
───────────────────────────────────────
                 (spacer)
(            Let's start            )
```

The normalising sentence becomes the headline. The old title ("A coach for everyday family life") moves to the app's About text, not this screen.

### Pick a skill

Step progress 2 of 3, title "Pick a skill to start with", intro in pencil, then the three skills as navigation rows in one list. "Recommended start" is a tag above "Special time". Below the list, one margin note: "Proven parenting programmes start with time together: it makes every other skill easier."

### When you'll do it

Step progress 3 of 3, the question as the title (Literata 28), then the time rows. Below them a "Your first round" card: a "Change" link on the right of its title, three day cells (8 px radius, `--paper` fill, day name and time), and one line: "Three short sessions from tomorrow, then a 2-minute check-in on Tuesday." Bottom: primary "Add 4 reminders", text button "Not now", then the privacy line in 14 px pencil, centred.

### This week (home)

```
Coach                                   ( Help )
Round 1, day 2 of 3                     ← Note, pencil
┌───────────────────────────────────────┐
│ Today after school pick-up      17:00 │
│ Special time                          │ ← Title, Literata 30
│ Give 5 minutes of play your child …   │ ← short version
│ ▬▬▬▬▬  ▭▭▭▭▭  ▬▬▬▬▬                  │ ← round marks
│ Thu, done  Fri, today  Mon            │
│ (  ✓  I practised today            )  │
│          Show the full steps          │
└───────────────────────────────────────┘
[calendar icon] Check-in on Tuesday, about 2 minutes
Example                                 ← Heading
Your child builds a tower. Instead of …
"You're putting the red one on top…"    ← Quote
When it doesn't work
───── tip ─────
───── tip ─────
Why this works                          ← moss, 16 bold
Attention is the strongest reward…      ← margin note
Positive time together is the first skill in proven programmes.
[Draft content]
```

- From the check-in date, the check-in line becomes the screen's primary button ("How did it go?") directly under the card, and the tick button inside the card switches to the secondary (sage) style, so there is still only one filled button.
- "Show the full steps" swaps the short version for the numbered steps inside the card.
- The tailored order from `docs/checkin-tailoring.md` still applies: with `focus = pushback`, "When it doesn't work" moves above "Example"; with `focus = natural`, the example moves into the card, under the instruction. The "Because you said" margin note sits above whichever section moved.
- Remove the separate plan-line band: the card's first line carries when and the time.

### Round check-in (one question per screen)

Split `TrialCheckin` into steps inside the same screen component (local state, Back goes to the previous step, nothing saved until the last step, as today):

1. "How did this round go?" with the three result rows, pre-selected from the ticks. Above it, the round marks for the round just done and "You did special time on 2 days" (only the positive count; with 0 ticks show nothing).
2. "What would make the next round easier?" with the five rows, the margin note "Most parents adjust something after their first rounds.", primary "Next", text button "Skip".
3. (Part 2 of check-in tailoring, when built) at most one tailoring question, same layout.
4. **Next step.** The coach message as the headline: its first sentence in Literata 28 and the rest as a coach line ("Finding the right moment is the hardest part." / "Let's try another one."). Then the suggested option as the one strong card: 2 px moss border, 20 px radius, "Suggested" tag, title in Literata 24, one line of description, the "Because you said …" margin note, and the primary button inside the card ("Pick a new time"). Under it the word "Or" in pencil and the other options as navigation rows.

The step progress reads "Round 1 check-in, 2 of 3" (count only the steps that this check-in will show).

### Dark mode

Same layouts with the dark tokens. The practice card on `--surface`, the page on `--paper`. Check the ticked state: highlighter marks on dark, sage tick button with the moss check.

## Motion

One moment only: when the parent ticks a day, its round mark fills with the highlighter from left to right (`transform: scaleX(0 → 1)` on a pseudo-element, `transform-origin: left`, 450 ms, ease-out), and the tick button changes state at the same time. With `prefers-reduced-motion: reduce`, it fills instantly. No other animations; screen changes stay instant.

## Content changes (content JSON)

| Where | Change |
| --- | --- |
| `experience.json > welcome` | Add `headline` ("Most parents have days when nothing seems to work.") and `reassure` ("That's normal, and it doesn't mean anything is wrong with your parenting."). `body` becomes the two remaining paragraphs; change "one week at a time" to "a few minutes at a time". Split `not_this` into the two welcome rows: `privacy_row` and `not_this_row` ("Not therapy, and it doesn't diagnose anything. In a crisis, or if a child is at risk, use {help}."). Keep `title` for About. |
| `experience.json > quick_start.pick_strategy` | `title`: "Pick a skill to start with". Add `margin_note`. |
| `experience.json > quick_start.how` | Add `first_round_title` ("Your first round") and `first_round_line` ("Three short sessions from tomorrow, then a 2-minute check-in on {checkin_day}." with the count filled from the plan). Keep `plan_line` for screen readers if useful. |
| `experience.json > this_week` | Add `round_label` ("Round {round}, day {day} of {total}"), `today_when` ("Today {when}"), `mark_done` ("{day}, done"), `mark_today` ("{day}, today"), `show_steps` / `hide_steps`, `checkin_line` ("Check-in on {day}, about 2 minutes"). |
| `experience.json > trial_checkin` | Add `step_label` ("Round {round} check-in, {n} of {total}"), `days_recap` ("You did {skill} on {n} days"), `next_button` ("Next"), `or_label` ("Or"), and per next option a one-line `next_descriptions`. Split each `messages` entry into `headline` + `line` (first sentence, rest). |
| `ui.json` | `back_button`: "Back" (the chevron is an icon now). |

Every new string passes rule 6 and the discretion tests (none of it goes into calendar text).

## Build order

1. **Tokens, fonts and base type.** New `:root` blocks, bundled fonts with `@font-face`, offline caching, type scale on `h1`/`h2`/body, focus style. Check the CSP.
2. **Components.** Top bar, Help, buttons, choice lists, tags, draft tag, step progress, margin note, icons. Every existing screen should already look right except the home and check-in layouts.
3. **Home.** Practice card, round marks, tick states and the highlighter motion, check-in line and button, section order with `focus`.
4. **Check-in in steps.** Split into one question per screen and the next-step screen with the suggested card.
5. **Fast start and Welcome.** Skill rows, time rows, first-round card, Welcome layout, content changes.
6. **Check.** Light and dark on a 360 px and a 430 px wide phone, with 200 % text size, a screen reader pass over the radios, and reduced motion.

## Acceptance checklist

- [ ] No colour value appears in the CSS outside the two token blocks.
- [ ] Every text/background pair in use meets WCAG AA (4.5:1, or 3:1 for 24 px+ text); controls and focus rings meet 3:1.
- [ ] Fonts load offline from the app itself; the production build's CSP is unchanged and nothing is requested from another host.
- [ ] Each screen has exactly one filled button.
- [ ] No `box-shadow` (except the inset day ring), no gradients except the highlighter band, no border-left accents.
- [ ] Round marks never show a past unticked day differently from a future one; no red anywhere outside Help.
- [ ] The check-in shows one question per screen, Back works between steps, and the saved data is the same as before.
- [ ] The tick animation runs once per tick and not at all with reduced motion.
- [ ] Tap targets are at least 48 px (links at least 44 px).
- [ ] All new text is in content JSON (rule 4); tests pass, including `discretion.test.ts`.

## Add to `docs/design-rationale.md`

| Journey step | Feature | Barrier it addresses / ingredient it uses | Evidence (short) |
| --- | --- | --- | --- |
| Whole app | Calm notebook look: one primary action per screen, flat paper surfaces, hairlines, a serif for headings and margin notes | Feeling judged or overwhelmed; trust in an evidence-based coach | Koerting et al. 2013 (feeling judged); design principle |
| Whole app | Atkinson Hyperlegible Next for body text, 18 px, AA contrast | Tired parents and parents with attention or reading difficulties | Designed for low-vision legibility (Braille Institute); parental ADHD linked to lower practice (engagement review) |
| This week | The practice card first, with the tick inside it | Home practice is the weakest link and the strongest predictor | Chacko et al. 2016; engagement review |
| This week | Round marks: done days highlighted, all other days neutral | Missing days makes parents feel behind | Koerting et al. 2013; rule 6 |
| Round check-in | One question per screen | Overload at the end of the day | Design principle (one decision per screen, as in fast start v2) |
| Margin notes | "Why this works" and "Because you said" in a distinct, quiet voice | Trust and relevance: show the reason without lecturing | Aldridge et al. 2024 (transparency, user control) |

No deviation from the rules is expected. If bundling the fonts adds noticeably to the first load, note the size in CLAUDE.md's Tech section.
