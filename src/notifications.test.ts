import { describe, expect, it } from 'vitest';
import modules from '../content/modules.json';
import reminders from '../content/reminders.json';
import { afterPlanScreen, nativeMode, notificationId, plannedNotifications, reminderSummary, testNotification } from './notifications';
import experience from '../content/experience.json';
import { DEFAULT_STATE, type AppState } from './state';
import { fromIso, makePlan, type PracticePlan } from './trial';
import { trialContent } from './planText';

// Round 1 planned on Tuesday 8 Dec 2026: Wed 9, Thu 10, Fri 11 at 18:30, check-in Sat 12.
const DAYS = ['2026-12-09', '2026-12-10', '2026-12-11'];
const plan = (extra: Partial<PracticePlan> = {}): PracticePlan => ({
  ...makePlan(DAYS.map(fromIso), '18:30', 'Early evening', 'any'),
  round: 1,
  plannedOn: '2026-12-08',
  ...extra,
});
const stateWith = (patch: Partial<AppState> = {}): AppState => ({
  ...DEFAULT_STATE,
  onboarded: true,
  ageBand: '4-9',
  moduleId: 'm1_special_time',
  reminders: 'notifications',
  trial: plan(),
  phase: 'trial',
  ...patch,
});
const local = (s: string) => new Date(s); // "YYYY-MM-DDTHH:MM" is local time
const EVENING_BEFORE = local('2026-12-08T20:00');
const kinds = (list: { kind: string; day: string }[]) => list.map((x) => `${x.day} ${x.kind}`);
const notes = reminders.notifications;

describe('plannedNotifications: fixed skills (special time, staying calm, …)', () => {
  it('one reminder at the chosen time on each practice day, then the check-in', () => {
    const list = plannedNotifications(stateWith(), EVENING_BEFORE);
    expect(kinds(list)).toEqual([
      '2026-12-09 practice',
      '2026-12-10 practice',
      '2026-12-11 practice',
      '2026-12-12 checkin',
    ]);
    const first = list[0];
    expect(first.at).toEqual(local('2026-12-09T18:30'));
    expect(first.channel).toBe('reminders');
    expect(first.actions).toEqual(['done']);
    const t = trialContent(stateWith(), plan());
    expect([first.title, first.body]).toEqual([t.event_title, t.event_notes]);
  });

  it('the check-in comes 30 minutes before the practice time, opens the app and has no Done', () => {
    const checkin = plannedNotifications(stateWith(), EVENING_BEFORE).at(-1)!;
    expect(checkin.at).toEqual(local('2026-12-12T18:00'));
    expect(checkin.title).toBe(reminders.events.trial_checkin.title);
    expect(checkin.actions).toEqual([]);
  });

  it('a weekly round uses the weekly check-in text', () => {
    const s = stateWith({ trial: plan({ rhythm: 'weekly', week: 1 }) });
    expect(plannedNotifications(s, EVENING_BEFORE).at(-1)!.title).toBe(reminders.events.weekly_checkin.title);
  });
});

describe('plannedNotifications: ticks', () => {
  it('a ticked day gets nothing', () => {
    const list = plannedNotifications(stateWith({ ticks: ['2026-12-10'] }), EVENING_BEFORE);
    expect(kinds(list)).not.toContain('2026-12-10 practice');
    expect(list).toHaveLength(3);
  });

  it('unticking a day while its time is still ahead brings its reminder back', () => {
    const now = local('2026-12-10T12:00');
    const ticked = plannedNotifications(stateWith({ ticks: ['2026-12-10'] }), now);
    const unticked = plannedNotifications(stateWith({ ticks: [] }), now);
    expect(kinds(ticked)).not.toContain('2026-12-10 practice');
    expect(kinds(unticked)).toContain('2026-12-10 practice');
  });

  it('an extra day ticked before the round changes nothing', () => {
    const list = plannedNotifications(stateWith({ ticks: ['2026-12-08'] }), EVENING_BEFORE);
    expect(list).toHaveLength(4);
  });
});

describe('plannedNotifications: watch skills (praise and small rewards, the chart)', () => {
  const watch = (patch: Partial<AppState> = {}) => stateWith({ moduleId: 'm2_praise', ...patch });

  it('a quiet morning note, then the last call at the chosen time', () => {
    const list = plannedNotifications(watch(), EVENING_BEFORE);
    expect(kinds(list).slice(0, 2)).toEqual(['2026-12-09 morning', '2026-12-09 last_call']);
    const [morning, last] = list;
    expect(morning.at).toEqual(local('2026-12-09T08:00'));
    expect(morning.channel).toBe('quiet');
    expect(last.at).toEqual(local('2026-12-09T18:30'));
    expect(last.channel).toBe('reminders');
    expect([last.title, last.body]).toEqual([notes.last_call.title, notes.last_call.body]);
    expect(list).toHaveLength(3 * 2 + 1);
  });

  it('ticking before the time cancels the last call (and the morning note)', () => {
    const list = plannedNotifications(watch({ ticks: ['2026-12-09'] }), local('2026-12-09T09:00'));
    expect(list.filter((x) => x.day === '2026-12-09')).toEqual([]);
  });

  it('no morning note when it is switched off', () => {
    const list = plannedNotifications(watch({ reminderPrefs: { morningNote: false, morningTime: '08:00' } }), EVENING_BEFORE);
    expect(list.map((x) => x.kind)).not.toContain('morning');
    expect(list).toHaveLength(3 + 1);
  });

  it('no morning note when the chosen time is less than 3 hours later', () => {
    const s = watch({ trial: plan({ time: '10:30' }) });
    expect(plannedNotifications(s, EVENING_BEFORE).map((x) => x.kind)).not.toContain('morning');
    const s2 = watch({ trial: plan({ time: '11:00' }) });
    expect(plannedNotifications(s2, EVENING_BEFORE).map((x) => x.kind)).toContain('morning');
  });

  it('uses the parent’s own morning time', () => {
    const s = watch({ reminderPrefs: { morningNote: true, morningTime: '07:15' } });
    expect(plannedNotifications(s, EVENING_BEFORE)[0].at).toEqual(local('2026-12-09T07:15'));
  });

  it('the rewards chart is a watch skill too', () => {
    const s = stateWith({ moduleId: 'm4_rewards_consistency' });
    expect(plannedNotifications(s, EVENING_BEFORE).map((x) => x.kind)).toContain('last_call');
  });
});

describe('plannedNotifications: situation skills (emotion coaching, calm consequences)', () => {
  it('one quiet note 15 minutes before the time the parent named, with Done', () => {
    for (const moduleId of ['m7_emotion_coaching', 'm5_calm_consequences']) {
      const list = plannedNotifications(stateWith({ moduleId }), EVENING_BEFORE);
      expect(kinds(list)).toEqual(['2026-12-09 situation', '2026-12-10 situation', '2026-12-11 situation', '2026-12-12 checkin']);
      expect(list[0].at).toEqual(local('2026-12-09T18:15'));
      expect(list[0].channel).toBe('quiet');
      expect(list[0].actions).toEqual(['done']);
    }
  });
});

describe('plannedNotifications: what is never planned', () => {
  it('nothing in the past', () => {
    const list = plannedNotifications(stateWith(), local('2026-12-10T19:00'));
    expect(kinds(list)).toEqual(['2026-12-11 practice', '2026-12-12 checkin']);
  });

  it('nothing for days kept from before a mid-round change', () => {
    const s = stateWith({ trial: plan({ earlier: ['2026-12-09'], days: ['2026-12-10', '2026-12-11'] }) });
    expect(plannedNotifications(s, EVENING_BEFORE).map((x) => x.day)).not.toContain('2026-12-09');
  });

  it('nothing once the round is checked in, or between rounds', () => {
    expect(plannedNotifications(stateWith({ trial: plan({ checkedIn: true }) }), EVENING_BEFORE)).toEqual([]);
  });

  it('nothing without a plan', () => {
    expect(plannedNotifications(stateWith({ trial: undefined }), EVENING_BEFORE)).toEqual([]);
  });

  it('nothing when reminders are calendar entries, off, or not decided yet', () => {
    for (const reminders of ['calendar', 'none', 'offer', 'google', 'file', undefined] as const) {
      expect(plannedNotifications(stateWith({ reminders }), EVENING_BEFORE)).toEqual([]);
    }
  });

  it('nothing on or after the check-in day except the check-in', () => {
    const s = stateWith({ trial: plan({ days: [...DAYS, '2026-12-12'] }) });
    expect(kinds(plannedNotifications(s, EVENING_BEFORE)).filter((k) => k.startsWith('2026-12-12'))).toEqual([
      '2026-12-12 checkin',
    ]);
  });
});

describe('plannedNotifications: wording and rhythm', () => {
  it('a shorter round uses the shorter calendar text', () => {
    const s = stateWith({ trial: plan({ variant: 'shorter' }) });
    const shorter = modules.modules.find((m) => m.id === 'm1_special_time')!.trial!['4-9']!.shorter!;
    expect(plannedNotifications(s, EVENING_BEFORE)[0].title).toBe(shorter.event_title);
  });

  it('a weekly watch round of 13 days stays within iOS’s 64 pending notifications', () => {
    const days = Array.from({ length: 13 }, (_, i) => `2026-12-${String(9 + i).padStart(2, '0')}`);
    const s = stateWith({
      moduleId: 'm4_rewards_consistency',
      trial: plan({ days, checkinDate: '2026-12-22', rhythm: 'weekly', week: 1 }),
    });
    const list = plannedNotifications(s, EVENING_BEFORE);
    expect(list).toHaveLength(13 * 2 + 1);
    expect(list.length).toBeLessThanOrEqual(64);
  });

  it('the weekly family talk is reminded on its one day only', () => {
    const s = stateWith({
      ageBand: '10-16',
      moduleId: 'm9_family_checkin',
      trial: plan({ days: ['2026-12-10'], checkinDate: '2026-12-14', rhythm: 'weekly', week: 1 }),
    });
    expect(kinds(plannedNotifications(s, EVENING_BEFORE))).toEqual(['2026-12-10 practice', '2026-12-14 checkin']);
  });

  it('at most one notification with sound a day, for every skill', () => {
    for (const m of modules.modules.filter((x) => x.trial)) {
      const list = plannedNotifications(stateWith({ moduleId: m.id, ageBand: m.ages[0] as '4-9' }), EVENING_BEFORE);
      const loudDays = list.filter((x) => x.channel === 'reminders').map((x) => x.day);
      expect(new Set(loudDays).size, m.id).toBe(loudDays.length);
    }
  });
});

describe('notification ids', () => {
  it('are unique, 32-bit and the same every time', () => {
    const s = stateWith({ moduleId: 'm2_praise' });
    const list = plannedNotifications(s, EVENING_BEFORE);
    const ids = list.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(Number.isInteger(id) && id > 0 && id <= 2 ** 31 - 1).toBe(true);
    expect(plannedNotifications(s, EVENING_BEFORE).map((x) => x.id)).toEqual(ids);
    expect(notificationId('practice', '2026-12-09')).toBe(120_261_209);
    expect(notificationId('test', '9999-12-31')).toBeLessThanOrEqual(2 ** 31 - 1);
  });

  it('the test reminder comes about 10 seconds later, with its own id', () => {
    const now = local('2026-12-08T20:00');
    const t = testNotification(now);
    expect(t.at.getTime() - now.getTime()).toBe(10_000);
    expect([t.title, t.body]).toEqual([notes.test.title, notes.test.body]);
    expect(t.id).toBe(notificationId('test', '2026-12-08'));
  });
});

describe('native reminder flow (Part 4)', () => {
  it('asks how to be reminded only while it is not chosen yet', () => {
    expect(afterPlanScreen({ reminders: undefined })).toBe('reminders');
    // Values from the web app mean "not chosen" in the native app.
    for (const r of ['google', 'file', 'offer'] as const) expect(afterPlanScreen({ reminders: r })).toBe('reminders');
    expect(afterPlanScreen({ reminders: 'notifications' })).toBe('this_week');
    expect(afterPlanScreen({ reminders: 'none' })).toBe('this_week');
    expect(afterPlanScreen({ reminders: 'calendar' })).toBe('calendar');
    expect(nativeMode({ reminders: 'file' })).toBeUndefined();
  });
});

describe('reminderSummary: what the Reminders screen says is coming', () => {
  const rn = experience.reminders_native;
  it('fixed: one reminder at the time, the check-in day, and that ticking cancels', () => {
    expect(reminderSummary(stateWith())).toEqual([
      'A reminder at 18:30 on each practice day.',
      'One reminder on Saturday for the 2-minute check-in.',
      rn.ticked,
    ]);
  });
  it('watch: the morning note only when it will really come', () => {
    expect(reminderSummary(stateWith({ moduleId: 'm2_praise' }))[0]).toBe(rn.watch.replace('{time}', '18:30'));
    const off = stateWith({ moduleId: 'm2_praise', reminderPrefs: { morningNote: false, morningTime: '08:00' } });
    expect(reminderSummary(off)[0]).toBe(rn.watch_no_morning.replace('{time}', '18:30'));
  });
  it('situation: the quiet note 15 minutes before', () => {
    expect(reminderSummary(stateWith({ moduleId: 'm7_emotion_coaching' }))[0]).toBe(rn.situation.replace('{time}', '18:15'));
  });
  it('weekly: the weekly check-in', () => {
    const s = stateWith({ trial: plan({ rhythm: 'weekly', week: 1 }) });
    expect(reminderSummary(s)[1]).toBe('One reminder on Saturday for the weekly check-in.');
  });
});
