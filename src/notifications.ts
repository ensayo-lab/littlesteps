// On-phone notifications for the native app (docs/native-notifications.md, Part 3).
// Pure planning only: this file never calls the notification plugin. The native
// layer (N3) compares this list with what's pending and cancels or schedules the
// difference, so nothing extra has to be stored.
//
// Rule 1: notifications are scheduled and delivered by the phone itself; nothing
// leaves it. Rule 6: no escalation. A missed reminder is never repeated, nothing
// gets more insistent, and at most one notification with sound comes per day
// (quiet notes have no sound and no pop-up).
// Rule 8: titles and bodies come from content (calendar titles and notes, and
// reminders.json > notifications), never from the parent's answers or "when"
// words; src/discretion.test.ts checks them.

import { experience, fill, reminders, ui, type Timing } from './content';
import { at } from './calendar';
import { currentPlan, DEFAULT_REMINDER_PREFS, type AppState } from './state';
import { moduleFor, trialContent } from './planText';
import { fromIso, iso } from './trial';
import type { Screen } from './navigation';

export type NotificationKind = 'practice' | 'morning' | 'last_call' | 'situation' | 'checkin' | 'test';

/** Android channels: 'reminders' may make a sound; 'quiet' never does and never pops up. */
export type Channel = 'reminders' | 'quiet';

export interface PlannedNotification {
  /** Deterministic 32-bit id (Android needs 32-bit ids): see notificationId. */
  id: number;
  kind: NotificationKind;
  /** The practice or check-in day, "YYYY-MM-DD". */
  day: string;
  at: Date;
  title: string;
  body: string;
  channel: Channel;
  /** 'done' ticks the day (N3: it opens the app and ticks). */
  actions: 'done'[];
}

const KIND_CODE: Record<NotificationKind, number> = {
  practice: 1,
  morning: 2,
  last_call: 3,
  situation: 4,
  checkin: 5,
  test: 9,
};

/**
 * kind * 100 000 000 + yyyymmdd, for example a practice reminder on 9 Dec 2026 is
 * 120 261 209. The largest (test, year 9999) stays below 2^31 - 1.
 */
export function notificationId(kind: NotificationKind, day: string): number {
  return KIND_CODE[kind] * 100_000_000 + Number(day.replaceAll('-', ''));
}

const n = reminders.notifications;

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Every notification that should be pending at `now`, in time order.
 *
 * Only the current round is planned (at most 3 days × 2 + 1 = 7 in 3-day rounds,
 * 13 × 2 + 1 = 27 in a weekly round; iOS allows 64 per app). Never included:
 * anything in the past, a ticked day, days kept from before a mid-round change
 * (`plan.earlier`), anything on or after the check-in day other than the check-in,
 * anything between rounds, and anything when the mode isn't 'notifications'.
 */
export function plannedNotifications(state: AppState, now: Date): PlannedNotification[] {
  if (state.reminders !== 'notifications') return [];
  const plan = currentPlan(state);
  if (!plan || plan.checkedIn) return [];

  const timing: Timing = moduleFor(state).timing ?? 'fixed';
  const text = trialContent(state, plan);
  const prefs = state.reminderPrefs ?? DEFAULT_REMINDER_PREFS;
  const ticks = new Set(state.ticks);
  const out: PlannedNotification[] = [];
  const add = (kind: NotificationKind, day: string, time: Date, channel: Channel, title: string, body: string, done = true) =>
    out.push({ id: notificationId(kind, day), kind, day, at: time, title, body, channel, actions: done ? ['done'] : [] });

  for (const day of plan.days) {
    if (ticks.has(day) || day >= plan.checkinDate) continue;
    const practiceAt = at(day, plan.time);
    if (timing === 'fixed') {
      add('practice', day, practiceAt, 'reminders', text.event_title, text.event_notes);
    } else if (timing === 'watch') {
      const roomForMorning = minutesOf(plan.time) - minutesOf(prefs.morningTime) >= n.morning_note_min_hours_before * 60;
      if (prefs.morningNote && roomForMorning) {
        add('morning', day, at(day, prefs.morningTime), 'quiet', text.event_title, text.event_notes);
      }
      add('last_call', day, practiceAt, 'reminders', n.last_call.title, n.last_call.body);
    } else {
      const before = new Date(practiceAt.getTime() - n.situation_minutes_before * 60_000);
      add('situation', day, before, 'quiet', text.event_title, text.event_notes);
    }
  }

  // The check-in comes 30 minutes before the practice time, the same as the calendar entry.
  const checkin = plan.rhythm === 'weekly' ? reminders.events.weekly_checkin : reminders.events.trial_checkin;
  const checkinAt = new Date(at(plan.checkinDate, plan.time).getTime() - checkin.minutes_before_practice * 60_000);
  add('checkin', plan.checkinDate, checkinAt, 'reminders', checkin.title, checkin.notes, false);

  return out.filter((x) => x.at.getTime() > now.getTime()).sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** The three reminder modes of the native app. Web values ('google', 'file', 'offer') mean "not chosen yet". */
export type NativeMode = 'notifications' | 'calendar' | 'none';

export function nativeMode(state: Pick<AppState, 'reminders'>): NativeMode | undefined {
  const m = state.reminders;
  return m === 'notifications' || m === 'calendar' || m === 'none' ? m : undefined;
}

/**
 * Native app, after a plan is made: ask how to be reminded only while it isn't
 * chosen yet (Part 4); afterwards follow the choice without asking again.
 */
export function afterPlanScreen(state: Pick<AppState, 'reminders'>): Screen {
  const mode = nativeMode(state);
  return mode === undefined ? 'reminders' : mode === 'calendar' ? 'calendar' : 'this_week';
}

const rn = experience.reminders_native;

/** The Reminders screen's "exactly what you'd get" lines, worded per timing type. */
export function reminderSummary(state: AppState): string[] {
  const plan = currentPlan(state);
  if (!plan) return [];
  const timing: Timing = moduleFor(state).timing ?? 'fixed';
  const prefs = state.reminderPrefs ?? DEFAULT_REMINDER_PREFS;
  let first: string;
  if (timing === 'watch') {
    const morning =
      prefs.morningNote && minutesOf(plan.time) - minutesOf(prefs.morningTime) >= n.morning_note_min_hours_before * 60;
    first = fill(morning ? rn.watch : rn.watch_no_morning, { time: plan.time });
  } else if (timing === 'situation') {
    const m = minutesOf(plan.time) - n.situation_minutes_before;
    const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    first = fill(rn.situation, { time });
  } else {
    first = fill(rn.fixed, { time: plan.time });
  }
  const checkinDay = ui.weekdays[fromIso(plan.checkinDate).getDay()];
  const checkin = fill(plan.rhythm === 'weekly' ? rn.checkin_weekly : rn.checkin, { checkin_day: checkinDay });
  return [first, checkin, rn.ticked];
}

/** "Send a test reminder" (Settings, N3): about 10 seconds after `now`. */
export function testNotification(now: Date): PlannedNotification {
  const time = new Date(now.getTime() + 10_000);
  const day = iso(time);
  return {
    id: notificationId('test', day),
    kind: 'test',
    day,
    at: time,
    title: n.test.title,
    body: n.test.body,
    channel: 'reminders',
    actions: [],
  };
}
