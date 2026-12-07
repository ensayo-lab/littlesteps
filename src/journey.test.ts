import { describe, expect, it } from 'vitest';
import { skills } from './content';
import { suggestSkills, type Band, type Rhythm } from './journey';

const run = (history: string[], rhythm: Rhythm = 'rounds', band: Band = '4-9') =>
  suggestSkills({ band, rhythm, history, skills });

describe('suggestSkills: round 1', () => {
  it('offers praise with small rewards (recommended), special time and emotion coaching', () => {
    for (const band of ['4-9', '10-16'] as const) {
      const s = run([], 'rounds', band);
      expect(s.options).toEqual(['m2_praise', 'm1_special_time', 'm7_emotion_coaching']);
      expect(s.recommended).toBe('m2_praise');
      expect(s.reason).toEqual({ kind: 'first' });
    }
  });
});

describe('suggestSkills: 3-day rounds build on what was practised', () => {
  it('after praise and rewards: special time first, then emotion coaching and staying calm', () => {
    expect(run(['m2_praise']).options).toEqual(['m1_special_time', 'm7_emotion_coaching', 'm6_staying_calm']);
  });

  it('after special time: praise and rewards first, then emotion coaching and staying calm', () => {
    expect(run(['m1_special_time']).options).toEqual(['m2_praise', 'm7_emotion_coaching', 'm6_staying_calm']);
  });

  it('after emotion coaching: praise and rewards first, then special time and staying calm', () => {
    expect(run(['m7_emotion_coaching']).options).toEqual(['m2_praise', 'm1_special_time', 'm6_staying_calm']);
  });

  it('never suggests weekly skills in 3-day rounds', () => {
    const s = run(['m2_praise', 'm1_special_time', 'm7_emotion_coaching']);
    expect(s.options.every((id) => skills.find((m) => m.id === id)!.rhythm === 'short')).toBe(true);
  });

  it('after staying calm: a skill done with the child is recommended, with self-compassion still on offer', () => {
    const s = run(['m6_staying_calm']);
    expect(s.recommended).toBe('m2_praise');
    expect(s.options).toEqual(['m2_praise', 'm1_special_time', 'm10_self_compassion']);
    expect(s.reason).toEqual({ kind: 'after_parent' });
  });

  it('offers self-compassion only after the pause', () => {
    expect(run(['m2_praise', 'm1_special_time', 'm7_emotion_coaching']).options).not.toContain('m10_self_compassion');
    expect(run(['m2_praise', 'm1_special_time', 'm7_emotion_coaching', 'm6_staying_calm']).options).toContain(
      'm10_self_compassion',
    );
  });

  it('fills up with skills practised before, the last one first, once new ones run out', () => {
    const s = run(['m2_praise', 'm1_special_time', 'm7_emotion_coaching', 'm6_staying_calm']);
    expect(s.options).toEqual(['m10_self_compassion', 'm6_staying_calm', 'm2_praise']);
    expect(s.practised).toEqual(['m6_staying_calm', 'm2_praise']);
  });

  it('marks a skill practised before as "again" when it is the only thing left', () => {
    const all = ['m2_praise', 'm1_special_time', 'm7_emotion_coaching', 'm6_staying_calm', 'm10_self_compassion'];
    const s = run(all);
    expect(s.recommended).toBe('m10_self_compassion');
    expect(s.reason).toEqual({ kind: 'again' });
    expect(s.options).toHaveLength(3);
  });

  it('uses the evidence order as the reason when nothing it builds on was practised', () => {
    expect(run(['m2_praise']).reason).toEqual({ kind: 'evidence' });
  });
});

describe('suggestSkills: weekly rhythm', () => {
  it('after praise and rewards: calm consequences first (builds on it), then the chart and bedtime (4-9)', () => {
    const s = run(['m2_praise', 'm1_special_time'], 'weekly');
    expect(s.options).toEqual(['m5_calm_consequences', 'm4_rewards_consistency', 'm8_bedtime_routine']);
    expect(s.reason).toEqual({ kind: 'builds_on', skill: 'm2_praise' });
  });

  it('for 10-16 the family check-in takes the place of the bedtime routine', () => {
    const s = run(['m2_praise', 'm1_special_time'], 'weekly', '10-16');
    expect(s.options).toEqual(['m5_calm_consequences', 'm4_rewards_consistency', 'm9_family_checkin']);
    expect(s.options).not.toContain('m8_bedtime_routine');
  });

  it('without a reward skill yet: the chart first, consequences held back, praise and rewards on offer', () => {
    const s = run(['m1_special_time', 'm7_emotion_coaching'], 'weekly');
    expect(s.recommended).toBe('m4_rewards_consistency');
    expect(s.options).not.toContain('m5_calm_consequences');
    expect(s.options).toEqual(['m4_rewards_consistency', 'm8_bedtime_routine', 'm2_praise']);
  });

  it('after the chart, calm consequences follow', () => {
    const s = run(['m1_special_time', 'm7_emotion_coaching', 'm4_rewards_consistency'], 'weekly');
    expect(s.recommended).toBe('m5_calm_consequences');
    expect(s.reason).toEqual({ kind: 'builds_on', skill: 'm4_rewards_consistency' });
  });

  it('never offers a skill outside the age band', () => {
    for (const band of ['4-9', '10-16'] as const) {
      for (const rhythm of ['rounds', 'weekly'] as const) {
        const s = run(['m2_praise', 'm1_special_time', 'm4_rewards_consistency', 'm5_calm_consequences'], rhythm, band);
        for (const id of s.options) expect(skills.find((m) => m.id === id)!.ages, id).toContain(band);
      }
    }
  });

  it('always offers three skills', () => {
    const histories = [[], ['m2_praise'], ['m6_staying_calm'], ['m2_praise', 'm4_rewards_consistency', 'm5_calm_consequences', 'm8_bedtime_routine']];
    for (const h of histories) {
      for (const rhythm of ['rounds', 'weekly'] as const) expect(run(h, rhythm).options, `${rhythm} ${h}`).toHaveLength(3);
    }
  });
});
