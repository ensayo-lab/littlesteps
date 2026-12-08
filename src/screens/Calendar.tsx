import { useState } from 'preact/hooks';
import { experience, fill } from '../content';
import type { ScreenProps } from '../App';
import { buildIcs, downloadIcs, googleCalendarUrl, phoneTimeZone } from '../calendar';
import { currentPlan } from '../state';
import { checkinSentence, eventsFor, planSentence } from '../planText';
import { NavList, NavRow } from '../components';
import { Check } from '../icons';

/** After "Add reminders": one Google Calendar link per entry on Android, or the downloaded file. */
export function Calendar({ state, update, go }: ScreenProps) {
  const plan = currentPlan(state);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  if (!plan) return null;

  const events = eventsFor(state, plan);
  const tz = phoneTimeZone();
  // Native app until N4 (CalendarBridge): calendar mode uses the Google Calendar links too.
  const google = state.reminders === 'google' || (__NATIVE__ && state.reminders === 'calendar');
  const ca = experience.quick_start.calendar_android;
  const c = google ? ca : experience.quick_start.calendar_file;

  const download = () => downloadIcs(buildIcs(events, tz));
  const done = () => {
    update({ onboarded: true });
    go('this_week');
  };

  // After a round check-in (not Android): ask before downloading anything.
  if (state.reminders === 'offer') {
    const o = experience.quick_start.calendar_offer;
    return (
      <section>
        <h1>{o.title}</h1>
        <p>{fill(o.intro, { plan: planSentence(plan), checkin: checkinSentence(plan) })}</p>
        <div class="actions">
          <button
            type="button"
            class="primary"
            onClick={() => {
              download();
              update({ reminders: 'file' });
            }}
          >
            {fill(o.add_button, { n: plan.days.length })}
          </button>
          <button
            type="button"
            class="secondary"
            onClick={() => {
              update({ reminders: 'none', onboarded: true });
              go('this_week');
            }}
          >
            {o.skip_button}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <h1>{c.title}</h1>
      <p>{c.intro}</p>

      {google ? (
        <>
          <NavList label={c.title}>
            {events.map((e) => (
              <NavRow
                key={e.id}
                href={googleCalendarUrl(e, tz)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpened({ ...opened, [e.id]: true })}
                title={e.id === 'practice' ? fill(ca.practice_button, { n: plan.days.length }) : ca.checkin_button}
                tag={opened[e.id] ? ca.added : undefined}
                trailing={opened[e.id] ? <Check /> : undefined}
              />
            ))}
          </NavList>
          <p class="note small">{ca.google_note}</p>
          {!__NATIVE__ && (
            <button type="button" class="link-button inline small-gap" onClick={download}>
              {ca.fallback_link}
            </button>
          )}
        </>
      ) : (
        <button type="button" class="link-button inline small-gap" onClick={download}>
          {experience.quick_start.calendar_file.download_again}
        </button>
      )}

      <div class="actions">
        <button type="button" class="primary" onClick={done}>
          {c.continue_button}
        </button>
      </div>
    </section>
  );
}
