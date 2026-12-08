import { useEffect, useState } from 'preact/hooks';
import { experience, ui } from '../content';
import type { ScreenProps } from '../App';
import { RadioList } from '../components';
import { currentPlan, DEFAULT_REMINDER_PREFS } from '../state';
import { moduleFor } from '../planText';
import { nativeMode, type NativeMode } from '../notifications';

const t = experience.settings_native;

/**
 * Settings (native app). Only the Reminders section is built so far
 * (docs/native-notifications.md, Part 6); the rest is still to come.
 * "Reminders not arriving?" follows in N4.
 */
export function Settings({ state, update, go }: ScreenProps) {
  const mode = nativeMode(state);
  const plan = currentPlan(state);
  const active = !!plan && !plan.checkedIn;
  const prefs = state.reminderPrefs ?? DEFAULT_REMINDER_PREFS;
  const watch = moduleFor(state).timing === 'watch';
  // The note after a change of mode ("Your calendar entries stay", …).
  const [switched, setSwitched] = useState<{ from?: NativeMode; to: NativeMode } | null>(null);
  const [denied, setDenied] = useState(false);

  // Whether the phone currently allows reminders (it can be changed in the phone's settings).
  const recheck = async () => {
    if (!__NATIVE__) return;
    const native = await import('../native');
    setDenied(mode === 'notifications' && (await native.notificationPermission()) !== 'granted');
  };
  useEffect(() => {
    void recheck();
    if (!__NATIVE__) return;
    let off: (() => void) | undefined;
    void import('../native').then((native) => (off = native.onResume(() => void recheck())));
    return () => off?.();
  }, [mode]);

  const setMode = async (to: NativeMode) => {
    if (!__NATIVE__ || to === mode) return;
    const native = await import('../native');
    if (to === 'notifications' && (await native.notificationPermission()) !== 'granted') {
      if ((await native.requestNotificationPermission()) !== 'granted') {
        setDenied(true);
        return;
      }
    }
    setDenied(false);
    setSwitched({ from: mode, to });
    update({ reminders: to });
  };

  const sendTest = async () => {
    if (!__NATIVE__) return;
    const native = await import('../native');
    if ((await native.notificationPermission()) !== 'granted' && (await native.requestNotificationPermission()) !== 'granted') {
      setDenied(true);
      return;
    }
    await native.sendTestReminder();
  };

  const openSettings = async () => {
    if (__NATIVE__) await (await import('../native')).openNotificationSettings();
  };

  return (
    <section>
      <h1>{ui.screens.settings}</h1>
      <h2>{t.reminders_title}</h2>
      <RadioList
        name="reminder-mode"
        legend={t.mode_legend}
        options={(['notifications', 'calendar', 'none'] as const).map((value) => ({ value, label: t.modes[value] }))}
        value={mode}
        onChange={(v) => void setMode(v as NativeMode)}
      />

      {denied && (
        <>
          <p class="note">{t.denied}</p>
          <button type="button" class="secondary" onClick={openSettings}>
            {t.open_settings}
          </button>
        </>
      )}
      {switched?.from === 'calendar' && switched.to === 'notifications' && <p class="note">{t.calendar_to_notifications}</p>}
      {switched?.to === 'calendar' && (
        <>
          {switched.from === 'notifications' && <p class="note">{t.notifications_to_calendar}</p>}
          {active && (
            <button type="button" class="secondary" onClick={() => go('calendar')}>
              {t.add_calendar_entries}
            </button>
          )}
        </>
      )}

      {mode === 'notifications' && watch && (
        <div class="group">
          <div class="list">
            <label class={`row check${prefs.morningNote ? ' selected' : ''}`}>
              <input
                type="checkbox"
                checked={prefs.morningNote}
                onChange={() => update({ reminderPrefs: { ...prefs, morningNote: !prefs.morningNote } })}
              />
              <span class="row-text">{t.morning_note}</span>
            </label>
          </div>
          {prefs.morningNote && (
            <label class="time-row">
              <span>{t.morning_time}</span>
              <input
                class="text-input time"
                type="time"
                value={prefs.morningTime}
                onChange={(e) => {
                  const v = (e.target as HTMLInputElement).value;
                  if (v) update({ reminderPrefs: { ...prefs, morningTime: v } });
                }}
              />
            </label>
          )}
          <p class="note small">{t.morning_note_hint}</p>
        </div>
      )}

      {mode === 'notifications' && (
        <div class="group">
          <button type="button" class="secondary" onClick={sendTest}>
            {t.test_button}
          </button>
          <p class="note small">{t.test_note}</p>
        </div>
      )}

      <p class="note">{t.more_coming}</p>
    </section>
  );
}
