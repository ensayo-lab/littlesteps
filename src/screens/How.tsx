import { useState } from 'preact/hooks';
import { experience, fill, ui } from '../content';
import type { ScreenProps } from '../App';
import { buildIcs, downloadIcs, isAndroid, phoneTimeZone } from '../calendar';
import {
  addDays,
  DEFAULT_CHECKIN_WEEKDAY,
  fromIso,
  iso,
  makePlan,
  midRoundSplit,
  nextRoundDays,
  nextWeekday,
  startsToday,
  trialDays,
  WEEKLY_MIN_DAYS_NEW_SKILL,
  WEEKLY_MIN_DAYS_SAME_SKILL,
  weeklyDays,
  weeklyRound,
  type PracticePlan,
} from '../trial';
import { checkinSentence, eventsFor, moduleFor, planSentence, trialContent } from '../planText';
import { currentPlan, nextRoundNumber, nextWeekNumber } from '../state';
import { afterPlanScreen, nativeMode } from '../notifications';
import { StepProgress } from '../components';

const c = experience.quick_start.how;
type Choice = number | 'other' | null;
/** Weekday chips for the weekly check-in, Monday first. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Step 3: one question ("When could you…?"); the app plans the rest. */
export function How({ state, update, go }: ScreenProps) {
  const today = new Date();
  const [choice, setChoice] = useState<Choice>(null);
  const [otherTime, setOtherTime] = useState('18:00');
  const [otherLabel, setOtherLabel] = useState('');
  const [changing, setChanging] = useState(false);
  // Set once the parent edits days or time under "Change".
  const [customDays, setCustomDays] = useState<string[] | null>(null);
  const [customTime, setCustomTime] = useState<string | null>(null);
  const [weekday, setWeekday] = useState(state.checkinWeekday ?? DEFAULT_CHECKIN_WEEKDAY);

  const pick = (ch: Choice) => {
    setChoice(ch);
    setCustomDays(null);
    setCustomTime(null);
  };

  // Round 1 (fast start) starts tomorrow. Later rounds, and a change of time
  // during a round, start today if the time is still ahead.
  const current = currentPlan(state);
  const midRound = state.onboarded && !!current && !current.checkedIn;
  const round = midRound ? (current!.round ?? 1) : nextRoundNumber(state);
  const firstRun = !state.onboarded;
  // A new skill (fast start, or "Try a different skill") gets the preview before its time is picked.
  const lastCheckin = state.roundCheckins?.[state.roundCheckins.length - 1];
  const newSkill = firstRun || (!midRound && !!lastCheckin && state.moduleId !== lastCheckin.skill);
  const tc = trialContent(state);
  // Weekly rhythm: practice until a fixed check-in weekday (src/trial.ts, weeklyRound).
  const weekly = !firstRun && (midRound ? current!.rhythm === 'weekly' : state.rhythm === 'weekly');
  const week = midRound ? current!.week : nextWeekNumber(state);
  // During a round, the days already behind stay in the round and only the rest is planned again.
  const split = midRound ? midRoundSplit(current!, iso(today), state.ticks) : null;
  let plan: PracticePlan | null = null;
  let fromToday = false;
  if (choice !== null) {
    const opt = choice === 'other' ? null : c.when_options[choice];
    const rule = (opt?.days ?? 'any') as 'school' | 'any';
    const time = customTime ?? opt?.time ?? otherTime;
    const label = opt?.label ?? otherLabel.trim();
    fromToday = !firstRun && !split?.todayKept && startsToday(today, 'any', time);
    if (weekly) {
      const once = tc.sessions === 'once_a_week';
      let days: Date[];
      let checkin: Date;
      if (split) {
        // Mid-week change: same check-in unless the weekday changes; the rest of the week is planned again.
        const start = fromToday ? today : addDays(today, 1);
        const kept = fromIso(current!.checkinDate);
        checkin = kept.getDay() === weekday && iso(kept) > iso(start) ? kept : nextWeekday(addDays(start, 1), weekday);
        days = weeklyDays(start, checkin, once);
      } else {
        const minDays = newSkill ? WEEKLY_MIN_DAYS_NEW_SKILL : WEEKLY_MIN_DAYS_SAME_SKILL;
        ({ days, checkin } = weeklyRound(today, time, weekday, minDays, once));
      }
      plan = { ...makePlan(days, time, label, 'any', checkin), rhythm: 'weekly', week };
    } else {
    const days = customDays
      ? customDays.map(fromIso)
      : split
        ? split.todayKept
          ? trialDays(today, rule, split.remaining)
          : nextRoundDays(today, rule, time, split.remaining)
        : !firstRun
          ? nextRoundDays(today, rule, time)
          : trialDays(today, rule);
    plan = makePlan(days, time, label, customDays ? 'custom' : rule);
    }
  }

  const next7 = Array.from({ length: 7 }, (_, i) => iso(addDays(today, fromToday ? i : i + 1)));
  const toggleDay = (d: string) => {
    if (!plan) return;
    const current = customDays ?? plan.days;
    const next = current.includes(d) ? current.filter((x) => x !== d) : [...current, d].sort();
    if (next.length >= 2 && next.length <= 5) setCustomDays(next);
  };

  const finish = (withReminders: boolean) => {
    if (!plan) return;
    const base = {
      // A change of time during a round keeps that round's shorter version and focus.
      trial: {
        ...plan,
        round,
        plannedOn: midRound ? current!.plannedOn : iso(today),
        ...(midRound
          ? {
              variant: current!.variant,
              focus: current!.focus,
              ...(split!.earlier.length ? { earlier: split!.earlier } : {}),
            }
          : {}),
      },
      followUp: undefined,
      phase: 'trial' as const,
      ...(weekly ? { checkinWeekday: weekday } : {}),
      // The fast start always uses the short version; later re-plans keep the parent's choice.
      short: firstRun ? true : state.short,
      startDate: state.startDate ?? iso(today),
    };
    if (__NATIVE__) {
      // Native app: ask how to be reminded only while it isn't chosen yet (Part 4);
      // otherwise notifications follow the new plan by themselves.
      const next = afterPlanScreen(state);
      update(next === 'this_week' ? { ...base, onboarded: true } : base);
      go(next);
      return;
    }
    if (!withReminders) {
      update({ ...base, reminders: 'none', onboarded: true });
      go('this_week');
      return;
    }
    if (isAndroid()) {
      update({ ...base, reminders: 'google' });
    } else {
      downloadIcs(buildIcs(eventsFor({ ...state, ...base }, base.trial), phoneTimeZone()));
      update({ ...base, reminders: 'file' });
    }
    go('calendar');
  };

  const shortWeekday = (d: string) => ui.weekdays_short[fromIso(d).getDay()];

  return (
    <section>
      {firstRun && <StepProgress step={3} total={3} label={c.progress} />}
      {newSkill && tc.preview ? (
        <>
          <h1>{moduleFor(state).title}</h1>
          <div class="card preview">
            <h2>{c.preview_title}</h2>
            <p>{tc.preview}</p>
            {tc.why_short && <p class="margin-note">{tc.why_short}</p>}
            {tc.first_time && (
              <>
                <p class="preview-label">{c.first_time_title}</p>
                <p>{tc.first_time}</p>
              </>
            )}
          </div>
          <h2 class="when-question">{tc.question}</h2>
        </>
      ) : (
        <h1>{tc.question}</h1>
      )}
      {tc.when_hint && <p class="intro">{tc.when_hint}</p>}

      <div class="chips" role="group" aria-label={tc.question}>
        {c.when_options.map((o, i) => (
          <button
            key={o.label}
            type="button"
            class="chip"
            aria-pressed={choice === i}
            onClick={() => pick(i)}
          >
            {fill(c.chip_format, { label: o.label, time: o.time })}
          </button>
        ))}
        <button type="button" class="chip" aria-pressed={choice === 'other'} onClick={() => pick('other')}>
          {c.when_other}
        </button>
      </div>

      {choice === 'other' && (
        <div class="other-time">
          <label class="time-row">
            <span>{c.when_other_time_label}</span>
            <input
              class="text-input time"
              type="time"
              value={otherTime}
              onInput={(e) => setOtherTime((e.target as HTMLInputElement).value || otherTime)}
            />
          </label>
          <input
            class="text-input"
            type="text"
            maxLength={40}
            value={otherLabel}
            placeholder={c.when_other_label_placeholder}
            aria-label={c.when_other_label_placeholder}
            onInput={(e) => setOtherLabel((e.target as HTMLInputElement).value)}
          />
        </div>
      )}

      {plan && (
        <div class="summary" aria-live="polite">
          <p>{planSentence(plan, today)}</p>
          <p class="note">{checkinSentence(plan)}</p>
          <button type="button" class="link-button" aria-expanded={changing} onClick={() => setChanging(!changing)}>
            {changing ? c.change_done : c.change_link}
          </button>
          {changing && weekly && (
            <div class="change">
              <p class="change-label">{c.checkin_day_label}</p>
              <div class="chips days">
                {WEEK_ORDER.map((d) => (
                  <button
                    key={d}
                    type="button"
                    class="chip day"
                    aria-pressed={weekday === d}
                    onClick={() => setWeekday(d)}
                  >
                    {ui.weekdays_short[d]}
                  </button>
                ))}
              </div>
              <p class="note small-gap">{c.checkin_day_hint}</p>
              <label class="time-row">
                <span>{c.change_time_label}</span>
                <input
                  class="text-input time"
                  type="time"
                  value={plan.time}
                  onInput={(e) => setCustomTime((e.target as HTMLInputElement).value || plan!.time)}
                />
              </label>
            </div>
          )}
          {changing && !weekly && (
            <div class="change">
              <p class="change-label">{c.change_days_label}</p>
              <div class="chips days">
                {next7.map((d) => (
                  <button
                    key={d}
                    type="button"
                    class="chip day"
                    aria-pressed={plan!.days.includes(d)}
                    onClick={() => toggleDay(d)}
                  >
                    {d === iso(today) ? c.today : d === iso(addDays(today, 1)) ? c.tomorrow : shortWeekday(d)}
                  </button>
                ))}
              </div>
              <p class="note small-gap">{c.change_days_hint}</p>
              <label class="time-row">
                <span>{c.change_time_label}</span>
                <input
                  class="text-input time"
                  type="time"
                  value={plan.time}
                  onInput={(e) => setCustomTime((e.target as HTMLInputElement).value || plan!.time)}
                />
              </label>
            </div>
          )}
        </div>
      )}

      <div class="actions">
        {__NATIVE__ ? (
          <button type="button" class="primary" disabled={!plan} onClick={() => finish(true)}>
            {c.next_button_native}
          </button>
        ) : (
          <>
            <button type="button" class="primary" disabled={!plan} onClick={() => finish(true)}>
              {weekly ? c.calendar_button_weekly : fill(c.calendar_button, { n: plan ? plan.days.length : 3 })}
            </button>
            <button type="button" class="secondary" disabled={!plan} onClick={() => finish(false)}>
              {c.skip_button}
            </button>
          </>
        )}
        {midRound && (__NATIVE__ ? nativeMode(state) === 'calendar' : state.reminders !== 'none') && (
          <p class="note small centred">{c.replan_note}</p>
        )}
        <p class="note small centred">{c.privacy_note}</p>
      </div>
    </section>
  );
}
