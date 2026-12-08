import { del, get, set } from 'idb-keyval';
import { reminders } from './content';
import type { PracticePlan } from './trial';
import type { Easier, Result } from './rounds';
import type { Rhythm } from './journey';

export type Phase = 'trial' | 'continue' | 'weekly';

/** The first day-4 check-in format (before 25 Nov 2026). Kept so older saved data still loads. */
export interface TrialCheckin {
  daysDone: number;
  feeling?: 'better' | 'ok' | 'hard';
  choice: string;
  date: string;
}

/** One round check-in (docs/checkin-tailoring.md, section 1). */
export interface RoundCheckin {
  round: number;
  skill: string;
  daysDone: number;
  result: Result;
  easier?: Easier;
  /** Which tailoring question the picker chose (part 2). */
  tailoringAsked?: string;
  recommended: string;
  choice: string;
  date: string;
  /** 'weekly' for a weekly check-in. */
  rhythm?: 'weekly';
}

export type ReminderMode = 'google' | 'file' | 'none' | 'offer' | 'notifications' | 'calendar';

export interface ReminderPrefs {
  morningNote: boolean;
  /** "HH:MM" */
  morningTime: string;
}

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  morningNote: reminders.notifications.morning_note_default.on,
  morningTime: reminders.notifications.morning_note_default.time,
};

/** Everything the app stores. Lives only in this phone's IndexedDB (rule 1). */
export interface AppState {
  version: 2;
  /** Age band picked on the age screen. */
  ageBand?: '4-9' | '10-16';
  /** True if the parent said "younger or older" and chose the closest band. */
  ageOutsideRange?: boolean;
  /** Module chosen on "Pick a skill". */
  moduleId?: string;
  /** Short or full version of the module (the trial always starts short). */
  short: boolean;
  /** The 3-day trial from the fast start (or a re-planned one). */
  trial?: PracticePlan;
  /** Legacy (before 25 Nov 2026): the old "Keep going" plan of 4 more days. Older saved data only. */
  followUp?: PracticePlan;
  phase?: Phase;
  /** 3-day rounds (default) or the weekly rhythm, chosen at the round 2 check-in. */
  rhythm?: Rhythm;
  /** Weekday of the weekly check-in (0 = Sunday). Monday unless the parent picks another. */
  checkinWeekday?: number;
  /** Answers from the first day-4 check-in format (older saved data). */
  trialCheckin?: TrialCheckin;
  /** Every round check-in, oldest first. */
  roundCheckins?: RoundCheckin[];
  /** Dates ("YYYY-MM-DD") the parent ticked "I practised today". */
  ticks: string[];
  /**
   * How reminders work. Web app: how the last calendar entries were made ('google', 'file'),
   * or 'offer' when a new round is planned and the calendar screen asks first.
   * Native app (docs/native-notifications.md, Part 2): 'notifications' (scheduled on the
   * phone), 'calendar' (entries through the phone's calendar app) or 'none'.
   */
  reminders?: ReminderMode;
  /** Native app: the quiet morning note for 'watch' skills. Defaults in DEFAULT_REMINDER_PREFS. */
  reminderPrefs?: ReminderPrefs;
  /** Local date the first plan was made. */
  startDate?: string;
  /** True once the fast start is done. From then on the app opens on This week. */
  onboarded: boolean;
  /** Shows the temporary test menu. Set by opening the app once with ?test (?test=off clears it). */
  testMode?: boolean;
}

export const DEFAULT_STATE: AppState = {
  version: 2,
  short: true,
  ticks: [],
  onboarded: false,
};

/**
 * The plan the parent is currently working through. Rounds live in `trial`;
 * `followUp` is only used by plans saved before the round check-in existed.
 */
export function currentPlan(s: AppState): PracticePlan | undefined {
  return s.phase === 'continue' && s.followUp ? s.followUp : s.trial;
}

/** The number the next new plan gets: one more than the round check-ins so far. */
export function nextRoundNumber(s: AppState): number {
  return (s.roundCheckins?.length ?? 0) + 1;
}

/** Skills practised so far, oldest first, one entry per checked-in round. */
export function skillHistory(s: AppState): string[] {
  return (s.roundCheckins ?? []).map((c) => c.skill);
}

/** The number the next weekly round gets: one more than the weekly check-ins so far. */
export function nextWeekNumber(s: AppState): number {
  return (s.roundCheckins ?? []).filter((c) => c.rhythm === 'weekly').length + 1;
}

const KEY = 'state';

export async function loadState(): Promise<AppState> {
  try {
    const saved = await get<Partial<AppState>>(KEY);
    // Version 1 (first fast start) had no trial plan: start the fast start again.
    if (!saved || saved.version !== 2) return { ...DEFAULT_STATE };
    return { ...DEFAULT_STATE, ...saved };
  } catch {
    // Private mode or storage blocked: the app still works for this visit.
    return { ...DEFAULT_STATE };
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await set(KEY, state);
  } catch {
    /* see loadState */
  }
}

export async function deleteEverything(): Promise<void> {
  await del(KEY);
}
