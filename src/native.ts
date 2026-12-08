// Native app only (Capacitor). Imported dynamically behind __NATIVE__, so none
// of this reaches the web build (docs/native-notifications.md, ground rule 2).
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { reminders } from './content';
import { plannedNotifications, testNotification, type PlannedNotification } from './notifications';
import type { AppState } from './state';
import type { Screen } from './navigation';
import { iso } from './trial';

/** Small plugin in this repository: android/app/src/main/java/…/CalendarBridgePlugin.java. */
interface CalendarBridgePlugin {
  openNotificationSettings(): Promise<void>;
  /** Android: narrow each reminder's delivery window to 10 minutes (ReminderWindow.java). */
  tightenWindows(options: { items: { id: number; at: number }[] }): Promise<void>;
  cancelWindows(options: { ids: number[] }): Promise<void>;
}
const isAndroid = () => Capacitor.getPlatform() === 'android';
const CalendarBridge = registerPlugin<CalendarBridgePlugin>('CalendarBridge');

/**
 * Android back button: `goBack` returns false when there is nowhere to go back
 * to (This week, or the first screen); the app then steps into the background
 * the way Android apps normally do, keeping where the parent was.
 */
export function onBackButton(goBack: () => boolean): void {
  void CapApp.addListener('backButton', () => {
    if (!goBack()) void CapApp.minimizeApp();
  });
}

/** Called every time the app comes back to the front. */
export function onResume(fn: () => void): () => void {
  const handle = CapApp.addListener('resume', fn);
  return () => void handle.then((h) => h.remove());
}

// ---------------------------------------------------------------------------
// Notifications (Part 3)

const n = reminders.notifications;
const ACTION_TYPE = 'practice';

/** Ids from 600 000 000 up are test-menu copies, and 9xx… the test reminder: sync leaves them alone. */
const COPY_BASE = 600_000_000;
const isOurs = (id: number) => id < COPY_BASE;

/** What the notification shows and when, so a change of time or text is rescheduled. */
const signature = (x: PlannedNotification) => `${x.at.getTime()}|${x.channel}|${x.title}|${x.body}`;

function toSchema(x: PlannedNotification, id = x.id, at = x.at): LocalNotificationSchema {
  return {
    id,
    title: x.title,
    body: x.body,
    // Long notes stay readable when the notification is expanded.
    largeBody: x.body,
    channelId: x.channel,
    actionTypeId: x.actions.includes('done') ? ACTION_TYPE : undefined,
    // Inexact, allowed while the phone is idle: may arrive a few minutes late (Part 3).
    schedule: { at, allowWhileIdle: true },
    isExactNotification: false,
    extra: { day: x.day, kind: x.kind, sig: signature(x) },
  };
}

export type Permission = 'granted' | 'denied' | 'prompt';

export async function notificationPermission(): Promise<Permission> {
  const p = await LocalNotifications.checkPermissions();
  return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt';
}

/** The system prompt (Android 13+ notification permission; iOS alert and sound). */
export async function requestNotificationPermission(): Promise<Permission> {
  const p = await LocalNotifications.requestPermissions();
  return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt';
}

export function openNotificationSettings(): Promise<void> {
  return CalendarBridge.openNotificationSettings();
}

export interface NotificationHandlers {
  /** Done on a notification: tick that day. */
  tick: (day: string) => void;
  /** Tapping a notification: the check-in or This week. */
  open: (screen: Screen) => void;
}

/** Once at start: the two channels, the Done action, and what taps and Done do. */
export async function initNotifications(handlers: NotificationHandlers): Promise<void> {
  const ch = n.channels;
  // Channels exist on Android only. Their settings are fixed once created; the
  // parent can change them in the phone's settings.
  if (isAndroid()) await createChannels(ch);
  await LocalNotifications.registerActionTypes({
    types: [{ id: ACTION_TYPE, actions: [{ id: 'done', title: n.actions.done, foreground: true }] }],
  });
  await LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const extra = (a.notification.extra ?? {}) as { day?: string; kind?: string };
    if (a.actionId === 'done' && extra.day) {
      handlers.tick(extra.day);
      handlers.open('this_week');
    } else {
      handlers.open(extra.kind === 'checkin' ? 'trial_checkin' : 'this_week');
    }
  });
}

async function createChannels(ch: typeof n.channels): Promise<void> {
  await LocalNotifications.createChannel({
    id: 'reminders',
    name: ch.reminders.name,
    description: ch.reminders.description,
    importance: 3, // default: sound or vibration, no pop-up over other apps
  });
  await LocalNotifications.createChannel({
    id: 'quiet',
    name: ch.quiet.name,
    description: ch.quiet.description,
    importance: 2, // low: no sound, no pop-up
    vibration: false,
  });
}

let queue: Promise<void> = Promise.resolve();

/**
 * Keep the phone's pending notifications in step with plannedNotifications:
 * cancel what isn't planned (or changed), schedule what's missing, and clear
 * delivered notifications of ticked days. Runs one at a time, after every state
 * change and on every resume. Never asks for permission: without it, nothing
 * is scheduled (the plugin would otherwise ask by itself).
 */
export function syncNotifications(state: AppState): Promise<void> {
  queue = queue.then(() => doSync(state)).catch((e) => console.warn('Reminder sync failed', e));
  return queue;
}

async function doSync(state: AppState): Promise<void> {
  const planned = plannedNotifications(state, new Date());
  const byId = new Map(planned.map((x) => [x.id, x]));
  const { notifications: pending } = await LocalNotifications.getPending();

  const stale = pending.filter((p) => isOurs(p.id) && byId.get(p.id) && signatureOf(p) !== signature(byId.get(p.id)!));
  const unplanned = pending.filter((p) => isOurs(p.id) && !byId.has(p.id));
  const cancel = [...stale, ...unplanned];
  if (cancel.length) {
    await LocalNotifications.cancel({ notifications: cancel.map((p) => ({ id: p.id })) });
    if (isAndroid()) await CalendarBridge.cancelWindows({ ids: cancel.map((p) => p.id) });
  }

  const keep = new Set(pending.filter((p) => !cancel.includes(p)).map((p) => p.id));
  const missing = planned.filter((x) => !keep.has(x.id));
  if (missing.length && (await notificationPermission()) === 'granted') {
    await LocalNotifications.schedule({ notifications: missing.map((x) => toSchema(x)) });
  }
  // Android delivers these inexact reminders up to an hour late; ask for a 10-minute
  // window instead (no special permission needed). Applied on every sync, so it also
  // covers reminders the plugin restored after the phone restarted.
  if (isAndroid() && planned.length) {
    await CalendarBridge.tightenWindows({ items: planned.map((x) => ({ id: x.id, at: x.at.getTime() })) });
  }

  // A ticked day's notifications that were already shown leave the shade.
  const ticked = new Set(state.ticks);
  const { notifications: delivered } = await LocalNotifications.getDeliveredNotifications();
  const done = delivered.filter((d) => ticked.has((d.extra as { day?: string } | undefined)?.day ?? ''));
  if (done.length) await LocalNotifications.removeDeliveredNotifications({ notifications: done });
}

function signatureOf(p: { extra?: unknown }): string | undefined {
  return (p.extra as { sig?: string } | undefined)?.sig;
}

/** Settings: "Send a test reminder". */
export async function sendTestReminder(): Promise<void> {
  const t = testNotification(new Date());
  await LocalNotifications.schedule({ notifications: [toSchema(t)] });
}

// ---------------------------------------------------------------------------
// Test menu (debug builds only)

export interface PendingInfo {
  id: number;
  at: string;
  kind: string;
  title: string;
}

export async function pendingReminders(): Promise<PendingInfo[]> {
  const { notifications } = await LocalNotifications.getPending();
  return notifications
    .map((p) => {
      const at = p.schedule?.at ? new Date(p.schedule.at) : undefined;
      const extra = (p.extra ?? {}) as { kind?: string };
      return {
        id: p.id,
        at: at ? `${iso(at)} ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}` : '',
        kind: extra.kind ?? (p.id >= COPY_BASE ? 'copy' : ''),
        title: p.title,
      };
    })
    .sort((a, b) => a.at.localeCompare(b.at));
}

/**
 * "Move today's reminders to 1 minute from now": schedules copies of today's
 * planned reminders 1, 2, 3… minutes from now, with their own ids, so the
 * next sync doesn't move them back. Done on a copy ticks today as usual.
 */
export async function copyTodaysReminders(state: AppState): Promise<number> {
  const now = new Date();
  const today = iso(now);
  // Plan as of the start of today, so reminders earlier today are included too.
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const list = plannedNotifications(state, start).filter((x) => x.day === today);
  if (!list.length) return 0;
  await LocalNotifications.schedule({
    // Ids 600 000 000 + mmdd·10 + i: unique per day, never planned by sync.
    notifications: list.map((x, i) =>
      toSchema(x, COPY_BASE + (Number(today.replaceAll('-', '')) % 10_000) * 10 + i, new Date(now.getTime() + (i + 1) * 60_000)),
    ),
  });
  return list.length;
}
