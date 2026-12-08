import { describe, expect, it } from 'vitest';
import {
  addDays,
  nextWeekday,
  weeklyDays,
  weeklyRound,
  checkinDateFor,
  dayList,
  daysDone,
  extraDays,
  fromIso,
  iso,
  makePlan,
  midRoundSplit,
  nextRoundDays,
  roundDays,
  practiceRrule,
  startsToday,
  trialDays,
} from './trial';

const D = (s: string) => fromIso(s);
const isoAll = (ds: Date[]) => ds.map(iso);
// 2026-11-16 is a Monday.
const MON = D('2026-11-16');
const weekdayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const names = (ds: Date[]) => ds.map((d) => weekdayName[d.getDay()]).join(' ');

describe('trialDays (spec cases)', () => {
  it('Friday + school → Mon, Tue, Wed; check-in Thu', () => {
    const days = trialDays(D('2026-11-20'), 'school');
    expect(names(days)).toBe('Mon Tue Wed');
    expect(weekdayName[checkinDateFor(days).getDay()]).toBe('Thu');
  });

  it('Wednesday + any → Thu, Fri, Sat; check-in Sun', () => {
    const days = trialDays(D('2026-11-18'), 'any');
    expect(names(days)).toBe('Thu Fri Sat');
    expect(weekdayName[checkinDateFor(days).getDay()]).toBe('Sun');
  });

  it('Thursday + school → Fri, Mon, Tue; check-in Wed', () => {
    const days = trialDays(D('2026-11-19'), 'school');
    expect(names(days)).toBe('Fri Mon Tue');
    expect(weekdayName[checkinDateFor(days).getDay()]).toBe('Wed');
  });

  it('custom non-consecutive days → check-in the day after the last chosen day', () => {
    const plan = makePlan([D('2026-11-20'), D('2026-11-17'), D('2026-11-18')], '17:00', '', 'custom');
    expect(plan.days).toEqual(['2026-11-17', '2026-11-18', '2026-11-20']);
    expect(plan.checkinDate).toBe('2026-11-21');
  });
});

describe('trialDays on every start weekday', () => {
  for (let i = 0; i < 7; i++) {
    const start = new Date(MON.getFullYear(), MON.getMonth(), MON.getDate() + i);
    it(`starts tomorrow and never on a weekend for school (${weekdayName[start.getDay()]})`, () => {
      const school = trialDays(start, 'school');
      expect(school).toHaveLength(3);
      expect(school[0] > start).toBe(true);
      for (const d of school) expect([0, 6]).not.toContain(d.getDay());
      const anyDays = trialDays(start, 'any');
      expect(iso(anyDays[0])).toBe(iso(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)));
      expect(isoAll(anyDays)).toHaveLength(3);
    });
  }

  it('can plan 4 days for "keep going"', () => {
    expect(trialDays(D('2026-11-20'), 'school', 4)).toHaveLength(4);
  });
});

describe('practiceRrule', () => {
  it('uses a daily rule for consecutive days', () => {
    expect(practiceRrule(['2026-11-17', '2026-11-18', '2026-11-19'])).toBe('FREQ=DAILY;COUNT=3');
  });
  it('uses weekly BYDAY for gaps (school days over a weekend)', () => {
    expect(practiceRrule(['2026-11-20', '2026-11-23', '2026-11-24'])).toBe(
      'FREQ=WEEKLY;BYDAY=FR,MO,TU;COUNT=3',
    );
  });
});

describe('dayList', () => {
  const words = {
    tomorrow: 'Tomorrow',
    and: ' and ',
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  };
  it('names tomorrow and real weekdays', () => {
    expect(dayList(['2026-11-17', '2026-11-18', '2026-11-19'], MON, words)).toBe(
      'Tomorrow, Wednesday and Thursday',
    );
  });
  it('works for two days', () => {
    expect(dayList(['2026-11-18', '2026-11-20'], MON, words)).toBe('Wednesday and Friday');
  });
});

describe('daysDone', () => {
  it('counts only ticks on planned days', () => {
    const plan = makePlan([D('2026-11-17'), D('2026-11-18'), D('2026-11-19')], '17:00', 'x', 'any');
    expect(daysDone(plan, ['2026-11-16', '2026-11-17', '2026-11-19'])).toBe(2);
  });
});

describe('extra days: ticked before the round starts', () => {
  const days = [D('2026-11-17'), D('2026-11-18'), D('2026-11-19')];
  const plan = { ...makePlan(days, '17:00', 'x', 'any'), plannedOn: '2026-11-16' };

  it('shows a tick on the planning day, the day before the first session', () => {
    expect(extraDays(plan, ['2026-11-16'])).toEqual(['2026-11-16']);
  });
  it('ignores ticks inside the round and before the round was planned', () => {
    expect(extraDays(plan, ['2026-11-15', '2026-11-17', '2026-11-19'])).toEqual([]);
  });
  it("doesn't count extra days towards the round", () => {
    expect(daysDone(plan, ['2026-11-16', '2026-11-17'])).toBe(1);
  });
  it('keeps the days since planning, in order, when the first day is further off', () => {
    const later = { ...plan, plannedOn: '2026-11-14' };
    expect(extraDays(later, ['2026-11-16', '2026-11-14', '2026-11-13'])).toEqual(['2026-11-14', '2026-11-16']);
  });
  it('plans saved without plannedOn show only the day before the first session', () => {
    const old = makePlan(days, '17:00', 'x', 'any');
    expect(extraDays(old, ['2026-11-15', '2026-11-16'])).toEqual(['2026-11-16']);
  });
  it('a mid-round change starts the round at its earlier days', () => {
    const changed = { ...plan, earlier: ['2026-11-17'], days: ['2026-11-19', '2026-11-20'] };
    expect(extraDays(changed, ['2026-11-16', '2026-11-18'])).toEqual(['2026-11-16']);
  });
});

describe('next rounds start on the check-in day (3 + 3, Tim 2 Dec 2026)', () => {
  const at = (s: string, hhmm: string) => {
    const d = D(s);
    const [h, m] = hhmm.split(':').map(Number);
    d.setHours(h, m);
    return d;
  };

  it('starts today when the practice time is still ahead', () => {
    expect(startsToday(at('2026-11-19', '16:30'), 'any', '17:00')).toBe(true);
    expect(isoAll(nextRoundDays(at('2026-11-19', '16:30'), 'any', '17:00'))).toEqual([
      '2026-11-19', '2026-11-20', '2026-11-21',
    ]);
  });

  it('starts tomorrow when the practice time has passed', () => {
    expect(startsToday(at('2026-11-19', '17:00'), 'any', '17:00')).toBe(false);
    expect(isoAll(nextRoundDays(at('2026-11-19', '21:00'), 'any', '17:00'))[0]).toBe('2026-11-20');
  });

  it('school days: never starts on a weekend, skips it in between', () => {
    // 2026-11-21 is a Saturday.
    expect(isoAll(nextRoundDays(at('2026-11-21', '09:00'), 'school', '17:00'))).toEqual([
      '2026-11-23', '2026-11-24', '2026-11-25',
    ]);
    // Thursday morning: Thu, Fri, Mon.
    expect(names(nextRoundDays(at('2026-11-19', '09:00'), 'school', '17:00'))).toBe('Thu Fri Mon');
  });

  it('round 1 then round 2 gives six practice days in a row', () => {
    const r1 = trialDays(at('2026-11-15', '20:00'), 'any');
    const checkin = checkinDateFor(r1);
    const r2 = nextRoundDays(at(iso(checkin), '16:30'), 'any', '17:00');
    expect(isoAll([...r1, ...r2])).toEqual([
      '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21',
    ]);
  });

  it('dayList says "Today" when given the word', () => {
    const words = { today: 'Today', tomorrow: 'Tomorrow', and: ' and ', weekdays: weekdayName };
    expect(dayList(['2026-11-16', '2026-11-17', '2026-11-18'], MON, words)).toBe('Today, tomorrow and Wed');
  });
});

describe('changing time or days during a round keeps the days behind', () => {
  const plan = { days: ['2026-11-16', '2026-11-17', '2026-11-18'] };

  it('keeps past days and plans only the rest', () => {
    expect(midRoundSplit(plan, '2026-11-17', ['2026-11-16'])).toEqual({
      earlier: ['2026-11-16'],
      remaining: 2,
      todayKept: false,
    });
  });

  it('keeps today too once it is ticked, so the new days start tomorrow', () => {
    expect(midRoundSplit(plan, '2026-11-17', ['2026-11-16', '2026-11-17'])).toEqual({
      earlier: ['2026-11-16', '2026-11-17'],
      remaining: 1,
      todayKept: true,
    });
  });

  it('keeps an unticked past day, so it can still be ticked later', () => {
    expect(midRoundSplit(plan, '2026-11-18', []).earlier).toEqual(['2026-11-16', '2026-11-17']);
  });

  it('plans at least one session', () => {
    expect(midRoundSplit(plan, '2026-11-20', []).remaining).toBe(1);
  });

  it('a second change keeps the days from the first one', () => {
    const changed = { earlier: ['2026-11-16'], days: ['2026-11-18', '2026-11-19'] };
    expect(midRoundSplit(changed, '2026-11-19', ['2026-11-16']).earlier).toEqual(['2026-11-16', '2026-11-18']);
  });

  it('ticks on earlier days still count for the check-in', () => {
    const changed = { earlier: ['2026-11-16'], days: ['2026-11-18', '2026-11-19'] };
    expect(roundDays(changed)).toEqual(['2026-11-16', '2026-11-18', '2026-11-19']);
    expect(daysDone(changed, ['2026-11-16', '2026-11-18'])).toBe(2);
  });
});

describe('weekly rhythm: check-in on a fixed weekday (Tim, 7 Dec 2026)', () => {
  const at = (isoDay: string, hh: number) => {
    const d = fromIso(isoDay);
    d.setHours(hh, 0, 0, 0);
    return d;
  };
  const MON = 1;

  it('nextWeekday finds the same day or the next one', () => {
    expect(iso(nextWeekday(fromIso('2026-12-07'), MON))).toBe('2026-12-07'); // a Monday
    expect(iso(nextWeekday(fromIso('2026-12-08'), MON))).toBe('2026-12-14');
  });

  it('a new skill starts straight away and gets at least a full week (7 to 13 days)', () => {
    for (let i = 0; i < 7; i++) {
      const day = iso(addDays(fromIso('2026-12-07'), i));
      const { days, checkin } = weeklyRound(at(day, 9), '17:00', MON, 7);
      expect(iso(days[0]), day).toBe(day); // today, the time is still ahead
      expect(checkin.getDay()).toBe(MON);
      const length = (checkin.getTime() - days[0].getTime()) / 86_400_000;
      expect(length).toBeGreaterThanOrEqual(7);
      expect(length).toBeLessThanOrEqual(13);
      expect(days).toHaveLength(Math.round(length)); // every day until the check-in
    }
  });

  it('starts tomorrow when the practice time has passed', () => {
    const { days } = weeklyRound(at('2026-12-09', 20), '17:00', MON, 7);
    expect(iso(days[0])).toBe('2026-12-10');
  });

  it('later weeks: a check-in on time leads to exactly one week', () => {
    const { days, checkin } = weeklyRound(at('2026-12-14', 9), '17:00', MON, 5);
    expect(iso(days[0])).toBe('2026-12-14');
    expect(iso(checkin)).toBe('2026-12-21');
  });

  it('later weeks: a check-in a day late still keeps the Monday the week after', () => {
    const { checkin } = weeklyRound(at('2026-12-15', 20), '17:00', MON, 5);
    expect(iso(checkin)).toBe('2026-12-21');
  });

  it('once a week: only the start weekday', () => {
    const days = weeklyDays(fromIso('2026-12-06'), fromIso('2026-12-21'), true).map(iso);
    expect(days).toEqual(['2026-12-06', '2026-12-13', '2026-12-20']);
  });

  it('a weekly series has a repeat rule that gives exactly its days', () => {
    const { days } = weeklyRound(at('2026-12-09', 9), '17:00', MON, 7);
    expect(practiceRrule(days.map(iso))).toBe(`FREQ=DAILY;COUNT=${days.length}`);
  });
});
