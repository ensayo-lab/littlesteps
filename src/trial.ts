// Day logic for the practice plans (docs/fast-start-v2.md). Pure functions, unit-tested.

export type DayRule = 'school' | 'any' | 'custom';

/** A practice series: the days, the time, and when to check in afterwards. */
export interface PracticePlan {
  /** Local dates "YYYY-MM-DD", in order. */
  days: string[];
  /** "HH:MM" */
  time: string;
  /** Chip label ("After school pick-up") or the parent's own words; may be empty for "Another time". */
  whenLabel: string;
  dayRule: DayRule;
  /** Local date "YYYY-MM-DD": the day after the last session. */
  checkinDate: string;
  /** True once the check-in for this plan is done. */
  checkedIn?: boolean;
  /** Round number: 1 is the fast-start trial. Missing means 1 (older saved plans). */
  round?: number;
  /** "shorter": calendar and This week use `trial.shorter` for this round. */
  variant?: 'shorter';
  /** What This week shows first this round, from the round check-in's "easier" answer. */
  focus?: 'pushback' | 'natural';
  /**
   * Days of this round from before a "Change time or days" during the round.
   * They still count (ticks, round marks, the check-in) but get no new reminders.
   */
  earlier?: string[];
  /** 'weekly': a week of practice with a weekly check-in (from the round 2 check-in on). */
  rhythm?: 'weekly';
  /** Week number within the weekly rhythm (1 = the first weekly round). */
  week?: number;
  /** Local date the round was planned. Ticks from then until its first day show as extra days. */
  plannedOn?: string;
}

/** All days of the round: earlier days kept from a mid-round change, then the planned ones. */
export function roundDays(plan: Pick<PracticePlan, 'days' | 'earlier'>): string[] {
  return [...(plan.earlier ?? []), ...plan.days];
}

/**
 * Changing time or days during a round: the days already behind (and today, if
 * it's ticked) stay part of the round, and only the rest is planned again
 * (at least one session). `todayKept` means the new days start tomorrow.
 */
export function midRoundSplit(
  plan: Pick<PracticePlan, 'days' | 'earlier'>,
  today: string,
  ticks: string[],
): { earlier: string[]; remaining: number; todayKept: boolean } {
  const all = roundDays(plan);
  const earlier = all.filter((d) => d < today || (d === today && ticks.includes(d)));
  return {
    earlier,
    remaining: Math.max(1, all.length - earlier.length),
    todayKept: earlier.includes(today),
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function iso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/**
 * The next `count` practice days, starting tomorrow (never today).
 * `school`: Monday to Friday only. Public holidays are not handled (known limit).
 * Since 5 Dec 2026 no time option uses `school` (rounds run on the next days in a row,
 * weekends included); kept so it can come back after the friend test.
 */
export function trialDays(startFrom: Date, rule: 'school' | 'any', count = 3): Date[] {
  const days: Date[] = [];
  let d = addDays(startFrom, 1);
  while (days.length < count) {
    if (rule === 'any' || !isWeekend(d)) days.push(d);
    d = addDays(d, 1);
  }
  return days;
}

/**
 * Rounds after the first start on the check-in day itself (Tim, 2 Dec 2026:
 * 3 days, then the next 3 days straight after), as long as today is a
 * practice day for the rule and the practice time hasn't passed yet.
 */
export function startsToday(now: Date, rule: 'school' | 'any', time: string): boolean {
  if (rule === 'school' && isWeekend(now)) return false;
  const [h, m] = time.split(':').map(Number);
  return now.getHours() * 60 + now.getMinutes() < h * 60 + m;
}

/** The next round's practice days: from today if `startsToday`, otherwise from tomorrow. */
export function nextRoundDays(now: Date, rule: 'school' | 'any', time: string, count = 3): Date[] {
  return trialDays(startsToday(now, rule, time) ? addDays(now, -1) : now, rule, count);
}

/** The check-in is the day after the last session. */
export function checkinDateFor(days: Date[]): Date {
  return addDays(days[days.length - 1], 1);
}

export function makePlan(
  days: Date[],
  time: string,
  whenLabel: string,
  dayRule: DayRule,
  /** Defaults to the day after the last session. */
  checkin?: Date,
): PracticePlan {
  const sorted = [...days].sort((a, b) => a.getTime() - b.getTime());
  return {
    days: sorted.map(iso),
    time,
    whenLabel,
    dayRule,
    checkinDate: iso(checkin ?? checkinDateFor(sorted)),
  };
}

/**
 * Weekly rhythm (Tim, 7 Dec 2026). The weekly check-in falls on a fixed weekday,
 * Monday unless the parent picks another. When the rhythm starts, the new skill
 * starts straight away (today if the practice time is still ahead), and the first
 * check-in is the first check-in weekday at least 7 days after the start, so a new
 * skill always gets a full week (7 to 13 days). Skills like a points chart or
 * planned ignoring need a week or two to settle, and ignored behaviour often gets
 * worse first, so a shorter first week would check in at the worst moment.
 * Later weeks with the same skill need at least 5 days, so a check-in done a day
 * or two late doesn't push the next one back by a week.
 */
export const DEFAULT_CHECKIN_WEEKDAY = 1; // Monday
export const WEEKLY_MIN_DAYS_NEW_SKILL = 7;
export const WEEKLY_MIN_DAYS_SAME_SKILL = 5;

/** The first date on or after `from` that falls on `weekday` (0 = Sunday). */
export function nextWeekday(from: Date, weekday: number): Date {
  return addDays(from, (weekday - from.getDay() + 7) % 7);
}

/**
 * Practice days from `start` up to the day before the check-in: every day, or
 * with `once` only the days on the start's weekday (once a week).
 */
export function weeklyDays(start: Date, checkin: Date, once = false): Date[] {
  const days: Date[] = [];
  for (let d = start; iso(d) < iso(checkin); d = addDays(d, 1)) {
    if (!once || d.getDay() === start.getDay()) days.push(d);
  }
  return days;
}

/** A new weekly round planned at `now`: its practice days and its check-in. */
export function weeklyRound(
  now: Date,
  time: string,
  weekday: number,
  minDays: number,
  once = false,
): { days: Date[]; checkin: Date } {
  const start = startsToday(now, 'any', time) ? addDays(now, 0) : addDays(now, 1);
  const checkin = nextWeekday(addDays(start, minDays), weekday);
  return { days: weeklyDays(start, checkin, once), checkin };
}

function consecutive(days: Date[]): boolean {
  return days.every((d, i) => i === 0 || iso(addDays(days[i - 1], 1)) === iso(d));
}

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/**
 * Repeat rule for one calendar entry covering all the days.
 * Days are within 7 days of the first one, so a weekly rule with BYDAY
 * produces exactly these dates.
 */
export function practiceRrule(isoDays: string[]): string {
  const days = isoDays.map(fromIso);
  if (consecutive(days)) return `FREQ=DAILY;COUNT=${days.length}`;
  const byday = [...new Set(days.map((d) => BYDAY[d.getDay()]))].join(',');
  return `FREQ=WEEKLY;BYDAY=${byday};COUNT=${days.length}`;
}

/** "Tomorrow, Tuesday and Wednesday" */
export function dayList(
  isoDays: string[],
  today: Date,
  words: { today?: string; tomorrow: string; and: string; weekdays: string[] },
): string {
  const now = iso(today);
  const tomorrow = iso(addDays(today, 1));
  // "Today" and "Tomorrow" start with a capital only at the start of the list.
  const relative = (word: string, i: number) => (i === 0 ? word : word.toLowerCase());
  const names = isoDays.map((s, i) =>
    s === now && words.today
      ? relative(words.today, i)
      : s === tomorrow
        ? relative(words.tomorrow, i)
        : words.weekdays[fromIso(s).getDay()],
  );
  if (names.length === 1) return names[0];
  return names.slice(0, -1).join(', ') + words.and + names[names.length - 1];
}

/** Ticked dates that fall within the round's days (including earlier days kept from a mid-round change). */
/**
 * Extra days: ticks after the round was planned but before its first day (for
 * example "I practised today" on the day of the fast start, when the round
 * starts tomorrow). This week shows them as filled marks in front of the round;
 * they don't count towards the round or its check-in, so nothing can look missed.
 * Plans saved without `plannedOn` count only the day before the first day.
 */
export function extraDays(plan: Pick<PracticePlan, 'days' | 'earlier' | 'plannedOn'>, ticks: string[]): string[] {
  const first = roundDays(plan)[0];
  if (!first) return [];
  const from = plan.plannedOn ?? iso(addDays(fromIso(first), -1));
  return ticks.filter((d) => d >= from && d < first).sort();
}

export function daysDone(plan: Pick<PracticePlan, 'days' | 'earlier'>, ticks: string[]): number {
  const set = new Set(roundDays(plan));
  return ticks.filter((t) => set.has(t)).length;
}
