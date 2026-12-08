// Writes docs/content-for-review.md: every text the app shows today, in the order a
// parent meets it, for a professional content review. It opens with a short
// introduction and the questions we most want answered; every text has a number
// (for example 4.7a) so the reviewer can point to it. Text that is not in use (the
// earlier four-week design, the weekly check-in still to build, intake questions
// not yet asked, the support skill m3) is left out on purpose.
// Run: npm run review-pack
import { readFileSync, writeFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}.json`, import.meta.url), 'utf8'));
const modules = read('modules');
const experience = read('experience');
const safety = read('safety');
const reminders = read('reminders');
const intake = read('intake');
const sourcesMd = readFileSync(new URL('../docs/sources.md', import.meta.url), 'utf8');

const out = [];
const h = (level, text) => out.push('', `${'#'.repeat(level)} ${text}`, '');
const p = (text) => out.push(text, '');
const list = (items) => { for (const i of items) out.push(`- ${i}`); out.push(''); };
const numbered = (items) => { items.forEach((i, n) => out.push(`${n + 1}. ${i}`)); out.push(''); };
const field = (label, text) => text && out.push(`**${label}:** ${text}`, '');
const BAND = { '4-9': 'ages 4 to 9', '10-16': 'ages 10 to 16' };
const RHYTHM = { short: 'practised in 3-day rounds', weekly: 'practised over a week' };

// Skills in the order the app suggests them (src/journey.ts): 3-day skills, then weekly.
const ORDER = [
  'm2_praise', 'm1_special_time', 'm7_emotion_coaching', 'm6_staying_calm', 'm10_self_compassion',
  'm4_rewards_consistency', 'm5_calm_consequences', 'm8_bedtime_routine', 'm9_family_checkin',
];
const skill = (id) => modules.modules.find((m) => m.id === id);
const offered = modules.modules.filter((m) => m.trial);
const missing = offered.filter((m) => !ORDER.includes(m.id));
if (missing.length) throw new Error(`Add to ORDER in review-pack.mjs: ${missing.map((m) => m.id).join(', ')}`);
const skillNo = (id) => `4.${ORDER.indexOf(id) + 1}`;
const ref = (id, band) => `${skillNo(id)}${band === '4-9' ? 'a' : 'b'}`;
const named = (id, band) => `${skill(id).title}, ${BAND[band]} (${ref(id, band)})`;

// ---------------------------------------------------------------- introduction
h(1, 'Andomi: content for professional review');
p(`Draft of 8 December 2026 · skills v${modules.version}, journey v${experience.version}, Help v${safety.version}`);

h(2, 'In short');
list([
  '**What it is.** A free phone app that coaches parents and carers of children aged 4 to 16, one skill at a time. Parents practise a few minutes on most days and answer a two-minute check-in every three days (later once a week). The app suggests the next skill from their answers.',
  '**What it is not.** Not a treatment and not a substitute for professional help. No screening, no scores, nothing that interprets the child. A Help button on every screen lists support lines (Spain).',
  '**Where the content comes from.** The common components of evidence-based parent training (see Appendix A), drafted with AI assistance from a targeted, non-systematic literature review. **No professional has reviewed it yet.** The evidence for ages 10 to 16 is much thinner than for younger children.',
  '**Who reads it.** Any parent, including parents with lower literacy. Sentences are short and evidence is stated in plain words ("one of the things that helps most") rather than figures. Please tell us if anything overstates.',
  '**Privacy.** Nothing leaves the phone. Calendar entries and notifications are written so they look ordinary to anyone else who sees the phone, so they never mention children, family or behaviour (section 7).',
]);

h(2, 'What we are asking');
p('For each text: is it **safe**, is it **accurate** (and not overstated), is anything important **missing**, and does it **read well** for a tired parent? Please comment directly on the text, or name its number (for example 4.7a).');
p('Questions we would most value your view on:');
numbered([
  `**Time-out.** Is self-guided time-out acceptable with the safeguards in ${named('m5_calm_consequences', '4-9')}, or should the app leave it out?`,
  '**Age bands.** Ages 4 to 9 share one text. Should 4 to 6 and 7 to 9 be separate?',
  '**Help screen (section 2).** Should it list warning signs that mean "get professional help now"?',
  '**Parents\' own mood.** Should the app point parents to support for their own low mood or stress, and where?',
  '**Families the texts may not fit.** What should we add or change for children with additional needs, and for separated or co-parenting families?',
  `**Points.** ${named('m4_rewards_consistency', '4-9')} says "Never take points away once earned." Do you agree?`,
  `**Three smaller claims.** "The thinking part of the brain gets less say" (${skillNo('m6_staying_calm')}), "Keep screens out of the last half hour" (${skillNo('m8_bedtime_routine')}), and "many well-tested parenting programmes start with it" (${skillNo('m1_special_time')}).`,
]);

h(2, 'How to read this');
list([
  'Sections follow the order a parent meets them: welcome, Help, getting started, the skills, the check-in, the home screen, reminders.',
  'Each skill is written separately for each age band (a = ages 4 to 9, b = ages 10 to 16). The labels in bold say where a text appears; everything after the label is what the parent reads.',
  'Words in {curly brackets} are filled in by the app (for example a time or a day).',
]);

// ---------------------------------------------------------------- 1. welcome
h(2, '1. Welcome (first screen)');
const w = experience.welcome;
p(`**${w.title}**`);
w.body.forEach(p);
p(w.not_this);

// ---------------------------------------------------------------- 2. help
h(2, '2. Help (one tap away on every screen)');
p(safety.intro);
list(safety.contacts.map((c) => `**${c.label}** (${c.number}): ${c.note}`));
p(safety.professional_help);
p(safety.about_this_app);
p(safety.exclusions);

// ---------------------------------------------------------------- 3. start
h(2, '3. Getting started');
const age = intake.questions.find((q) => q.id === 'age_band');
field('3.1 Age question', `${age.text} (${age.options.map((o) => o.label).join(' / ')})`);
field('3.2 If the child is younger or older', experience.quick_start.age.other_message);
const ps = experience.quick_start.pick_strategy;
field(`3.3 ${ps.title}`, ps.intro);
field(`3.4 ${ps.recommended_label} (first pick)`, ps.recommended_note);
p('**3.5 Later picks** show three skills, each with one of these reasons:');
list(Object.values(ps.reasons));
field('3.6 Shown under every skill', `*${modules.footer_every_module}*`);

// ---------------------------------------------------------------- 4. skills
h(2, '4. The skills');
p('In the order the app suggests them. The first five are practised in 3-day rounds, the last four over a week (a parent who chooses a weekly rhythm after two rounds). Skills marked "for the parent" are practised by the parent alone.');
for (const id of ORDER) {
  const m = skill(id);
  const who = m.for_parent ? 'for the parent' : m.ages.map((b) => BAND[b]).join(' and ');
  h(3, `${skillNo(id)} ${m.title}`);
  p(`*${RHYTHM[m.rhythm]}, ${who}*`);
  field('Summary', m.summary);
  field('Good fit if', m.fit);
  field('How it works', m.how_it_works);
  for (const band of m.ages) {
    const b = m.bands[band];
    const t = m.trial[band];
    h(4, `${ref(id, band)} ${m.title}: ${BAND[band]}`);
    field('Planning question', t.question);
    field('What you\'ll do', t.preview);
    field('Why it works (short)', t.why_short);
    field('Before the first time', t.first_time);
    field('Hint for picking a time', t.when_hint);
    p('**Full steps:**');
    list(b.exercise);
    field('Short version', b.short_exercise);
    field('Example', b.example);
    p("**When it doesn't work:**");
    list(b.when_it_doesnt_work);
    field('Why this works', b.why);
    p('**Outside the app** (calendar entry or phone reminder):');
    list([
      `${t.event_title}: ${t.event_notes}`,
      ...(t.full ? [`Longer version: ${t.full.event_title}`] : []),
      ...(t.shorter ? [`Shorter version: ${t.shorter.event_title}: ${t.shorter.event_notes}`] : []),
    ]);
  }
}

// ---------------------------------------------------------------- 5. check-in
h(2, '5. The check-in after each round');
const tc = experience.trial_checkin;
field('5.1 Question 1', `${tc.result_question} (${tc.result_options.map((o) => o.label).join(' / ')})`);
const easier = tc.easier_options.map((o) => (typeof o.label === 'string' ? o.label : `${o.label['4-9']} (ages 10 to 16: "${o.label['10-16']}")`));
field('5.2 Question 2', `${tc.easier_question} (optional)`);
list(easier);
field('Under question 2', tc.easier_note);
p('**5.3 Messages, chosen by the answers:**');
list(Object.values(tc.messages));
p('**5.4 Next steps offered:**');
list(Object.values(tc.next_options));
field('5.5 After round 2', `${tc.round2_title}. ${tc.round2_intro}`);
const r = tc.rhythm;
field(`5.6 ${r.title}`, r.intro);
list([`${r.options.rounds.label}: ${r.options.rounds.description}`, `${r.options.weekly.label}: ${r.options.weekly.description}`, r.options.pause.label]);
p(r.weekly_note);

// ---------------------------------------------------------------- 6. home
h(2, '6. Home screen lines');
const tw = experience.this_week;
list([`**6.1** ${tw.between_title}: ${tw.between_body}`, `**6.2** ${tw.tick_past_label}`]);

// ---------------------------------------------------------------- 7. reminders
h(2, '7. Reminder texts (seen outside the app)');
p('These follow the privacy rule above: ordinary to anyone else, clear to the parent.');
const n = reminders.notifications;
list([
  `**7.1** ${n.last_call.title}: ${n.last_call.body}`,
  `**7.2** ${reminders.events.trial_checkin.title}: ${reminders.events.trial_checkin.notes}`,
  `**7.3** ${reminders.events.weekly_checkin.title}: ${reminders.events.weekly_checkin.notes}`,
  `**7.4** Notification channels: ${Object.values(n.channels).map((c) => `${c.name} (${c.description})`).join('; ')}`,
]);

// ---------------------------------------------------------------- appendix
h(2, 'Appendix A. What the content is based on');
const evidence = sourcesMd.split('## Evidence base used')[1].split('\n## ')[0].trim();
p(evidence);
p('The skill order and the newer skills (emotion coaching, bedtime routine, weekly family check-in, a kind word to yourself) also draw on a targeted literature review from 7 December 2026. It was AI-assisted and not systematic, and most figures come from abstracts. We are happy to share it.');

writeFileSync(new URL('../docs/content-for-review.md', import.meta.url), out.join('\n').replace(/\n{3,}/g, '\n\n').trimStart());
console.log('docs/content-for-review.md written');
