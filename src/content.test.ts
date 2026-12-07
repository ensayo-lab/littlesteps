import { describe, expect, it } from 'vitest';
import { experience, fill, modules, skills, ui } from './content';
import { SHORT_ORDER, WEEKLY_ORDER, suggestSkills } from './journey';
import { SCREENS } from './navigation';

describe('content', () => {
  it('has a title for every screen in the journey', () => {
    for (const s of SCREENS) expect(ui.screens[s], s).toBeTruthy();
  });

  it('fills placeholders and leaves unknown ones alone', () => {
    expect(fill('When {when}, I practise {x}.', { when: 'after school' })).toBe(
      'When after school, I practise {x}.',
    );
  });

  // Rule 3: medical words only on the Help screen and in the welcome's "what this is not" line.
  it('keeps medical words out of general app text', () => {
    const banned = /\b(adhd|diagnos\w*|symptoms?|treatment|therapy|disorders?)\b/i;
    const { not_this, ...welcome } = experience.welcome;
    const texts = [JSON.stringify(ui), JSON.stringify(welcome)];
    for (const t of texts) expect(t).not.toMatch(banned);
    expect(not_this).toBeTruthy();
  });

  // Every skill the journey can suggest says who it fits, and step 3 can explain it before the time is picked.
  it('has a fit line and a full step-3 preview for every suggested skill and the ages it is written for', () => {
    const banned = /(adhd|diagnos\w*|symptoms?|treatment|therapy|disorders?)/i;
    for (const id of [...SHORT_ORDER, ...WEEKLY_ORDER]) {
      const m = skills.find((x) => x.id === id)!;
      expect(m, id).toBeTruthy();
      expect(m.fit, id).toBeTruthy();
      expect(m.fit).not.toMatch(banned);
      for (const band of m.ages) {
        expect(m.bands[band], `${id} ${band} text`).toBeTruthy();
        const t = m.trial?.[band];
        expect(t, `${id} ${band} trial`).toBeTruthy();
        for (const key of ['question', 'preview', 'why_short', 'when_hint', 'first_time'] as const) {
          expect(t![key], `${id} ${band} ${key}`).toBeTruthy();
          expect(t![key]).not.toMatch(banned);
        }
      }
    }
  });

  it('puts each skill in the rhythm the journey uses it for', () => {
    for (const id of SHORT_ORDER) expect(skills.find((x) => x.id === id)!.rhythm, id).toBe('short');
    for (const id of WEEKLY_ORDER) expect(skills.find((x) => x.id === id)!.rhythm, id).toBe('weekly');
  });

  it('has text for every age band each skill lists, and no medical words in any skill', () => {
    const banned = /(adhd|diagnos\w*|symptoms?|treatment|therapy|disorders?)/i;
    for (const m of skills) {
      expect(m.ages.length, m.id).toBeGreaterThan(0);
      for (const band of m.ages) expect(m.bands[band], `${m.id} ${band}`).toBeTruthy();
      expect(JSON.stringify(m), m.id).not.toMatch(banned);
    }
  });

  it('starts the fast start with the three suggestions for round 1', () => {
    const qs = experience.quick_start.pick_strategy;
    for (const band of ['4-9', '10-16'] as const) {
      const s = suggestSkills({ band, rhythm: 'rounds', history: [], skills });
      expect(s.options).toEqual(qs.options);
      expect(s.recommended).toBe(qs.recommended);
    }
  });

  // Evidence check (7 Dec 2026): claims the literature review didn't support stay out.
  it('keeps the softened claims soft', () => {
    const all = JSON.stringify(modules) + JSON.stringify(experience);
    expect(all).not.toMatch(/teaches far more/i);
    expect(all).not.toMatch(/strongest reward/i);
    expect(all).not.toMatch(/feel like a habit/i);
    expect(all).not.toMatch(/five praises for every correction/i);
  });
});

describe('practice times', () => {
  it('run on the next days in a row, weekends included (Tim, 5 Dec 2026)', () => {
    for (const o of experience.quick_start.how.when_options) expect(o.days).toBe('any');
  });

  it('have labels that fit any day of the week', () => {
    for (const o of experience.quick_start.how.when_options) expect(o.label.toLowerCase()).not.toMatch(/school|homework/);
  });
});
