import { useEffect, useState } from 'preact/hooks';
import { experience } from '../content';
import type { ScreenProps } from '../App';
import { currentPlan } from '../state';
import { reminderSummary, type NativeMode } from '../notifications';

const t = experience.reminders_native;

/**
 * Native app (docs/native-notifications.md, Part 4): after a plan is made, while
 * the parent hasn't chosen how to be reminded. Says exactly what's coming, then
 * asks for permission once. A refusal leads to the phone's settings, the calendar,
 * or no reminders; never a pop-up.
 */
export function Reminders({ state, update, go }: ScreenProps) {
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const plan = currentPlan(state);
  const weekly = plan?.rhythm === 'weekly';

  const choose = (mode: NativeMode) => {
    update({ reminders: mode, onboarded: true });
    go(mode === 'calendar' ? 'calendar' : 'this_week');
  };

  const turnOn = async () => {
    if (!__NATIVE__) return;
    setBusy(true);
    const native = await import('../native');
    const permission = await native.requestNotificationPermission();
    setBusy(false);
    if (permission === 'granted') choose('notifications');
    else setDenied(true);
  };

  // Back from the phone's settings with reminders allowed: carry on.
  useEffect(() => {
    if (!__NATIVE__ || !denied) return;
    let off: (() => void) | undefined;
    void import('../native').then((native) => {
      off = native.onResume(async () => {
        if ((await native.notificationPermission()) === 'granted') choose('notifications');
      });
    });
    return () => off?.();
  }, [denied]);

  const openSettings = async () => {
    if (__NATIVE__) await (await import('../native')).openNotificationSettings();
  };

  if (denied) {
    return (
      <section>
        <h1>{t.denied_title}</h1>
        <p>{t.denied_body}</p>
        <div class="actions">
          <button type="button" class="primary" onClick={openSettings}>
            {t.open_settings}
          </button>
          <button type="button" class="secondary" onClick={() => choose('calendar')}>
            {t.calendar}
          </button>
          <button type="button" class="link-button centred" onClick={() => choose('none')}>
            {t.continue_without}
          </button>
        </div>
      </section>
    );
  }

  const [what, checkin, ticked] = reminderSummary(state);
  return (
    <section>
      <h1>{weekly ? t.title_weekly : t.title}</h1>
      <p>{t.intro}</p>
      <ul class="steps-list">
        <li>{what}</li>
        <li>{checkin}</li>
      </ul>
      <p class="note">{ticked}</p>
      <div class="actions">
        <button type="button" class="primary" disabled={busy} onClick={turnOn}>
          {t.turn_on}
        </button>
        <button type="button" class="secondary" onClick={() => choose('calendar')}>
          {t.calendar}
        </button>
        <button type="button" class="link-button centred" onClick={() => choose('none')}>
          {t.none}
        </button>
      </div>
    </section>
  );
}
