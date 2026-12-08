import { useState } from 'preact/hooks';
import { bandText, experience, fill, modules, ui } from '../content';
import { BecauseNote } from '../components';
import { CalendarIcon, Check } from '../icons';
import type { ScreenProps } from '../App';
import { currentPlan } from '../state';
import { extraDays, fromIso, iso, roundDays } from '../trial';
import { moduleFor, splitExample, trialContent } from '../planText';
import { easierLabel } from './TrialCheckin';
import { nativeMode } from '../notifications';

const t = experience.this_week;
const weekdayShort = (d: string) => ui.weekdays_short[fromIso(d).getDay()];

/**
 * Round marks: one bar per session. Done = highlighter, today = ringed, every
 * other day (past or future) looks the same, so nothing marks a day as missed.
 * Past days and today can be tapped to tick a day that was forgotten.
 * Extra days (ticked before the round's first day) come first, always filled;
 * tapping one unticks it and it disappears.
 */
function RoundMarks({
  days,
  extras,
  today,
  ticks,
  onToggle,
}: {
  days: string[];
  extras: string[];
  today: string;
  ticks: string[];
  onToggle: (day: string) => void;
}) {
  return (
    <div class={days.length + extras.length > 5 ? 'marks long' : 'marks'}>
      {extras.map((d) => (
        <button
          key={d}
          type="button"
          class={`mark done extra${d === today ? ' today' : ''}`}
          aria-pressed={true}
          onClick={() => onToggle(d)}
        >
          <span class="mark-bar" aria-hidden="true" />
          <span class="mark-label">{fill(t.mark_extra, { day: weekdayShort(d) })}</span>
        </button>
      ))}
      {days.map((d) => {
        const done = ticks.includes(d);
        const isToday = d === today;
        const label = done
          ? fill(t.mark_done, { day: weekdayShort(d) })
          : isToday
            ? fill(t.mark_today, { day: weekdayShort(d) })
            : weekdayShort(d);
        const cls = `mark${done ? ' done' : ''}${isToday ? ' today' : ''}`;
        const inner = (
          <>
            <span class="mark-bar" aria-hidden="true" />
            <span class="mark-label">{label}</span>
          </>
        );
        return d <= today ? (
          <button key={d} type="button" class={cls} aria-pressed={done} onClick={() => onToggle(d)}>
            {inner}
          </button>
        ) : (
          <span key={d} class={cls}>
            {inner}
          </span>
        );
      })}
    </div>
  );
}

/** Home: today's practice first (docs/visual-design.md, "The practice is the hero"). */
export function ThisWeek({ state, update, go }: ScreenProps) {
  const module = moduleFor(state);
  const bandId = state.ageBand ?? '4-9';
  const band = bandText(module, bandId);
  const plan = currentPlan(state);
  const [short, setShort] = useState(state.short);
  const today = iso(new Date());
  const tickedToday = state.ticks.includes(today);

  const toggleShort = () => {
    setShort(!short);
    update({ short: !short });
  };
  const toggleDay = (day: string) =>
    update({
      ticks: state.ticks.includes(day) ? state.ticks.filter((d) => d !== day) : [...state.ticks, day],
    });

  // Between rounds: the last round is checked in and no new one is planned (for example after "Pause here").
  const between = !!plan?.checkedIn;
  const checkinDue = !!plan && !between && today >= plan.checkinDate;
  const weekly = plan?.rhythm === 'weekly';
  // One filled button per screen: the tick steps back when the check-in or the next round is the main action.
  const tickIsPrimary = !checkinDue && !between && !tickedToday;

  // Tailored for this round by the last round check-in ("Because you said …").
  const last = state.roundCheckins?.[state.roundCheckins.length - 1];
  const becauseTag = (value: string) => <BecauseNote answer={easierLabel(value, bandId)} />;
  // A finished round's focus and shorter version end with it.
  const shorterRound = !between && plan?.variant === 'shorter';
  const focus = between ? undefined : plan?.focus;

  // Where the parent is in the round, and when the next session is.
  const round = plan?.round ?? 1;
  // The whole round, including days kept from a "Change time or days" during it.
  const days = plan ? roundDays(plan) : [];
  const dayIndex = days.indexOf(today);
  const next = plan && !between ? plan.days.find((d) => d >= today) : undefined;
  const when = plan?.whenLabel.toLowerCase() ?? '';
  const whenLine = next
    ? (next === today ? fill(t.today_when, { when }) : fill(t.day_when, { day: ui.weekdays[fromIso(next).getDay()], when })).trim()
    : '';
  const hasPast = !!plan && !between && days.some((d) => d < today && !state.ticks.includes(d));

  const ex = splitExample(band.example);
  const exampleText = (
    <>
      {ex.lead && <p>{ex.lead}</p>}
      {ex.quote && <p class="quote">{ex.quote}</p>}
    </>
  );
  const example = (
    <>
      <h2>{t.example_title}</h2>
      {exampleText}
    </>
  );
  const notWorking = (
    <>
      {focus === 'pushback' && becauseTag('pushback')}
      <h2>{t.not_working_title}</h2>
      <div class="tips">
        {band.when_it_doesnt_work.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </div>
    </>
  );

  return (
    <section>
      {between && (
        <div class="card">
          <h2>{t.between_title}</h2>
          <p>{t.between_body}</p>
          <button type="button" class="primary" onClick={() => go('how')}>
            {state.rhythm === 'weekly' ? t.between_button_weekly : t.between_button}
          </button>
        </div>
      )}

      {plan && !between && (
        <p class="round-label">
          {weekly
            ? dayIndex >= 0
              ? fill(t.week_label, { week: plan.week ?? 1, day: dayIndex + 1, total: days.length })
              : fill(t.week_label_short, { week: plan.week ?? 1 })
            : dayIndex >= 0
              ? fill(t.round_label, { round, day: dayIndex + 1, total: days.length })
              : fill(t.round_label_short, { round })}
        </p>
      )}

      <div class="practice card">
        {whenLine && (
          <p class="when">
            <span>{whenLine}</span>
            <span class="tabular">{plan!.time}</span>
          </p>
        )}
        <h1>{module.title}</h1>
        {shorterRound && <span class="badge">{t.shorter_label}</span>}
        {shorterRound ? (
          <>
            {last?.easier === 'shorter' && becauseTag('shorter')}
            <p>{trialContent(state, plan).event_notes}</p>
          </>
        ) : short ? (
          <p>{band.short_exercise}</p>
        ) : (
          <ol class="steps-list">
            {band.exercise.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
        {focus === 'natural' && (
          <div class="in-card">
            {becauseTag('natural')}
            {exampleText}
          </div>
        )}

        {plan && !between && (
          <RoundMarks
            days={days}
            extras={extraDays(plan, state.ticks)}
            today={today}
            ticks={state.ticks}
            onToggle={toggleDay}
          />
        )}
        {hasPast && <p class="note">{t.tick_past_label}</p>}

        <button
          type="button"
          class={tickIsPrimary ? 'tick primary' : 'tick'}
          aria-pressed={tickedToday}
          onClick={() => toggleDay(today)}
        >
          <Check />
          {tickedToday ? t.tick_done : t.tick_label}
        </button>
        {!shorterRound && (
          <button type="button" class="link-button centred" onClick={toggleShort}>
            {short ? t.show_steps : t.hide_steps}
          </button>
        )}
      </div>

      {checkinDue ? (
        <button type="button" class="primary" onClick={() => go('trial_checkin')}>
          {weekly ? t.weekly_checkin_button : t.checkin_button}
        </button>
      ) : (
        plan &&
        !between && (
          <p class="checkin-line">
            <CalendarIcon />
            {fill(weekly ? t.checkin_line_weekly : t.checkin_line, { day: ui.weekdays[fromIso(plan.checkinDate).getDay()] })}
          </p>
        )
      )}
      {__NATIVE__ && plan && !between && nativeMode(state) === 'notifications' && (
        <p class="note small centred">{weekly ? t.reminders_set_weekly : t.reminders_set}</p>
      )}
      {plan && !between && !checkinDue && (
        <button type="button" class="link-button centred" onClick={() => go('how')}>
          {t.change_plan}
        </button>
      )}

      {focus === 'pushback' && notWorking}
      {focus !== 'natural' && example}
      {focus !== 'pushback' && notWorking}

      <details class="why">
        <summary>{t.why_title}</summary>
        <p class="margin-note">{module.how_it_works}</p>
        <p class="margin-note">{band.why}</p>
      </details>

      <p class="note">{modules.footer_every_module}</p>
      {__NATIVE__ && (
        <button type="button" class="link-button centred" onClick={() => go('settings')}>
          {t.settings_link}
        </button>
      )}
      {modules.status === 'draft' && <p class="draft-label">{ui.draft_label}</p>}
    </section>
  );
}
