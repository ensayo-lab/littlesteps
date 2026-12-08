// Writes docs/content-for-review.md: every text the app shows today, in reading
// order, for a professional content review. Text that is not in use (the earlier
// four-week design, the weekly check-in still to build, intake questions not yet
// asked, the support skill m3) is left out on purpose.
// Run: npm run review-pack
import { readFileSync, writeFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}.json`, import.meta.url), 'utf8'));
const modules = read('modules');
const experience = read('experience');
const safety = read('safety');
const reminders = read('reminders');
const intake = read('intake');

const out = [];
const h = (level, text) => out.push('', `${'#'.repeat(level)} ${text}`, '');
const p = (text) => out.push(text, '');
const list = (items) => { for (const i of items) out.push(`- ${i}`); out.push(''); };
const field = (label, text) => text && out.push(`**${label}:** ${text}`, '');
const BAND = { '4-9': 'Ages 4 to 9', '10-16': 'Ages 10 to 16' };
const RHYTHM = { short: '3-day rounds', weekly: 'Weekly rhythm' };

h(1, 'Andomi: content for professional review');
p(`Generated from the content files (skills v${modules.version}, journey v${experience.version}, Help v${safety.version}). Status: draft, written with AI assistance from the common components of evidence-based parent training; not yet reviewed by a psychologist.`);
p('This document holds every text the app shows to parents today, in the order they meet it. Text that is not in use yet is left out. Calendar and notification texts are written to look ordinary to anyone else who sees the phone (rule 8), so they never mention children, family or behaviour.');

h(2, '1. Welcome');
const w = experience.welcome;
p(`**${w.title}**`);
w.body.forEach(p);
p(w.not_this);

h(2, '2. Help (one tap away on every screen)');
p(safety.intro);
list(safety.contacts.map((c) => `**${c.label}** (${c.number}): ${c.note}`));
p(safety.professional_help);
p(safety.about_this_app);
p(safety.exclusions);

h(2, '3. Choosing a skill');
const age = intake.questions.find((q) => q.id === 'age_band');
field('Age question', `${age.text} (${age.options.map((o) => o.label).join(' / ')})`);
field('If younger or older', experience.quick_start.age.other_message);
const ps = experience.quick_start.pick_strategy;
field(ps.title, ps.intro);
field(`${ps.recommended_label} (round 1)`, ps.recommended_note);
p('Later picks show three suggestions, each with one of these reasons:');
list(Object.values(ps.reasons));
p(`Shown under every skill: *${modules.footer_every_module}*`);

h(2, '4. The skills');
p('Each skill is written separately for each age band. The parent sees the summary, the plan, the short version or full steps, the example, "When it doesn\'t work" and "Why this works". Skills marked "for the parent" are practised by the parent alone.');
for (const m of modules.modules) {
  if (!m.trial) continue; // support skills are not offered
  h(3, `${m.title} (${RHYTHM[m.rhythm]}${m.for_parent ? ', for the parent' : ''})`);
  field('Summary', m.summary);
  field('Good fit if', m.fit);
  field('How it works', m.how_it_works);
  for (const band of m.ages) {
    const b = m.bands[band];
    const t = m.trial[band];
    h(4, `${m.title}: ${BAND[band]}`);
    field('Planning question', t.question);
    field('What you\'ll do', t.preview);
    field('Why it works (short)', t.why_short);
    field('Before the first time', t.first_time);
    field('Hint for the time', t.when_hint);
    field('Why this works', b.why);
    field('Example', b.example);
    p('**Full steps:**');
    list(b.exercise);
    field('Short version', b.short_exercise);
    p("**When it doesn't work:**");
    list(b.when_it_doesnt_work);
    p('**Outside the app** (calendar entry or phone reminder):');
    list([
      `${t.event_title}: ${t.event_notes}`,
      ...(t.full ? [`Longer version: ${t.full.event_title}`] : []),
      ...(t.shorter ? [`Shorter version: ${t.shorter.event_title}: ${t.shorter.event_notes}`] : []),
    ]);
  }
}

h(2, '5. The check-in after each round');
const tc = experience.trial_checkin;
field('Question 1', `${tc.result_question} (${tc.result_options.map((o) => o.label).join(' / ')})`);
const easier = tc.easier_options.map((o) => (typeof o.label === 'string' ? o.label : `${o.label['4-9']} (ages 10 to 16: "${o.label['10-16']}")`));
field('Question 2', `${tc.easier_question} (optional)`);
list(easier);
field('Under question 2', tc.easier_note);
p('**Messages, chosen by the answers:**');
list(Object.values(tc.messages));
p('**Next steps offered:**');
list(Object.values(tc.next_options));
field('After round 2', `${tc.round2_title}. ${tc.round2_intro}`);
const r = tc.rhythm;
field(r.title, r.intro);
list([`${r.options.rounds.label}: ${r.options.rounds.description}`, `${r.options.weekly.label}: ${r.options.weekly.description}`, r.options.pause.label]);
p(r.weekly_note);

h(2, '6. Home screen lines');
const tw = experience.this_week;
list([tw.between_title + ': ' + tw.between_body, tw.tick_past_label]);

h(2, '7. Reminder texts');
const n = reminders.notifications;
list([
  `${n.last_call.title}: ${n.last_call.body}`,
  `${reminders.events.trial_checkin.title}: ${reminders.events.trial_checkin.notes}`,
  `${reminders.events.weekly_checkin.title}: ${reminders.events.weekly_checkin.notes}`,
  `Notification channels: ${Object.values(n.channels).map((c) => `${c.name} (${c.description})`).join('; ')}`,
]);

writeFileSync(new URL('../docs/content-for-review.md', import.meta.url), out.join('\n').replace(/\n{3,}/g, '\n\n').trimStart());
console.log('docs/content-for-review.md written');
