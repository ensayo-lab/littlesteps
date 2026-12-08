import { useState } from 'preact/hooks';
import { afterPlanScreen } from '../notifications';
import { experience } from '../content';
import { BecauseNote, NavList, NavRow, RadioList } from '../components';
import type { ScreenProps } from '../App';
import { isAndroid } from '../calendar';
import { currentPlan, nextWeekNumber, type AppState, type RoundCheckin } from '../state';
import {
  DEFAULT_CHECKIN_WEEKDAY,
  daysDone,
  iso,
  makePlan,
  nextRoundDays,
  roundDays,
  WEEKLY_MIN_DAYS_SAME_SKILL,
  weeklyRound,
  type PracticePlan,
} from '../trial';
import { trialContent } from '../planText';
import {
  hardRoundsInARow,
  resultFromTicks,
  roundNextStep,
  type Easier,
  type NextOption,
  type Result,
} from '../rounds';

const c = experience.trial_checkin;
type Band = '4-9' | '10-16';

export function easierLabel(value: string, band: Band): string {
  const o = c.easier_options.find((x) => x.value === value);
  if (!o) return value;
  return typeof o.label === 'string' ? o.label : o.label[band];
}

export function resultLabel(value: string): string {
  return c.result_options.find((x) => x.value === value)?.label ?? value;
}

type Stage = 'questions' | 'rhythm' | 'next' | 'full';

/**
 * The round check-in: how it went, what would make the next round easier, then
 * the next step. After round 2 (3-day rounds) a page of its own asks about the
 * rhythm first: keep 3-day rounds, move to a weekly rhythm, or pause.
 * Weekly rounds use the same check-in in weekly wording.
 */
export function TrialCheckin({ state, update, go }: ScreenProps) {
  const plan = currentPlan(state);
  const band: Band = state.ageBand ?? '4-9';
  const total = plan ? roundDays(plan).length : 3;
  const done = plan ? daysDone(plan, state.ticks) : 0;
  const [result, setResult] = useState<Result>(resultFromTicks(done, total));
  // undefined = not answered yet; null = skipped.
  const [easier, setEasier] = useState<Easier | null | undefined>(undefined);
  const [stage, setStage] = useState<Stage>('questions');
  if (!plan) return null;

  const round = plan.round ?? 1;
  const weekly = plan.rhythm === 'weekly';
  // Tim, 6 Dec 2026: after the first two rounds, ask whether to move to a weekly rhythm.
  const askRhythm = round === 2 && !weekly;
  const skill = state.moduleId ?? 'm1_special_time';
  const step =
    easier === undefined
      ? null
      : roundNextStep({
          round,
          result,
          easier: easier ?? undefined,
          skill,
          hardRoundsInARowWithSkill: hardRoundsInARow(state.roundCheckins ?? [], skill),
          rhythm: weekly ? 'weekly' : 'rounds',
        });
  const optionLabel = (o: NextOption) =>
    (weekly && (c.next_options_weekly as Record<string, string>)[o]) || c.next_options[o];

  const record = (choice: NextOption): Partial<AppState> => {
    const entry: RoundCheckin = {
      round,
      skill,
      daysDone: done,
      result,
      easier: easier ?? undefined,
      recommended: step!.recommended,
      choice,
      date: iso(new Date()),
      ...(weekly ? { rhythm: 'weekly' as const } : {}),
    };
    return {
      trial: { ...plan, checkedIn: true },
      followUp: undefined,
      roundCheckins: [...(state.roundCheckins ?? []), entry],
    };
  };

  /**
   * Next round, same time: 3 more days from today if the time is still ahead, or
   * in the weekly rhythm practice until the next weekly check-in day.
   */
  const nextRound = (choice: NextOption, short: boolean, toWeekly = weekly) => {
    const patch = record(choice);
    // Rounds always run on the next 3 days, weekends included (Tim, 5 Dec 2026);
    // plans saved with the old school-day rule continue every day from here.
    const rule = 'any';
    let next: PracticePlan;
    if (toWeekly) {
      const once = trialContent(state).sessions === 'once_a_week';
      const weekday = state.checkinWeekday ?? DEFAULT_CHECKIN_WEEKDAY;
      const { days, checkin } = weeklyRound(new Date(), plan.time, weekday, WEEKLY_MIN_DAYS_SAME_SKILL, once);
      next = {
        ...makePlan(days, plan.time, plan.whenLabel, rule, checkin),
        round: round + 1,
        plannedOn: iso(new Date()),
        rhythm: 'weekly',
        week: nextWeekNumber({ ...state, ...patch }),
      };
    } else {
      next = {
        ...makePlan(nextRoundDays(new Date(), rule, plan.time), plan.time, plan.whenLabel, rule),
        round: round + 1,
        plannedOn: iso(new Date()),
      };
    }
    if (choice === 'keep_going_shorter') next.variant = 'shorter';
    else if (plan.variant === 'shorter' && easier !== 'ready_more') next.variant = 'shorter';
    if (choice === 'keep_going' && (easier === 'pushback' || easier === 'natural')) next.focus = easier;

    const full: Partial<AppState> = { ...patch, trial: next, phase: 'trial', short };
    if (__NATIVE__) {
      // Native app: notifications follow the new round by themselves; the calendar
      // or the Reminders screen only when that's what the parent chose (or hasn't yet).
      update(full);
      go(afterPlanScreen(state));
      return;
    }
    // Android: the Google Calendar links are optional on the next screen.
    // Elsewhere the next screen asks first ("Add reminders" or "Not now").
    update({ ...full, reminders: isAndroid() ? 'google' : 'offer' });
    go('calendar');
  };

  const choose = (choice: NextOption) => {
    switch (choice) {
      case 'keep_going': {
        const readyForMore = easier === 'ready_more' || (easier === null && result !== 'none');
        const offer =
          round === 1 && readyForMore && skill === 'm1_special_time' && band === '4-9' && state.short;
        if (offer) setStage('full');
        else nextRound(choice, state.short);
        return;
      }
      case 'keep_going_shorter':
      case 'keep_as_is':
        nextRound(choice, state.short);
        return;
      case 'change_time':
      case 'change':
        update(record(choice));
        go('how');
        return;
      case 'other_skill':
        update(record(choice));
        go('pick_strategy');
        return;
      case 'pause':
        // No new plan: This week offers "Plan the next round" whenever the parent is ready.
        update(record(choice));
        go('this_week');
        return;
      case 'rhythm':
        // The weekly rhythm starts with a skill for the week (src/journey.ts), straight away.
        update({ ...record(choice), rhythm: 'weekly' });
        go('pick_strategy');
        return;
      case 'rounds':
        update({ rhythm: 'rounds' });
        nextRound(choice, state.short, false);
        return;
    }
  };

  if (stage === 'full') {
    return (
      <section>
        <h1>{c.full_version_offer}</h1>
        <NavList label={c.full_version_offer}>
          <NavRow title={c.full_version_options[0]} onClick={() => nextRound('keep_going', false)} />
          <NavRow title={c.full_version_options[1]} onClick={() => nextRound('keep_going', true)} />
        </NavList>
      </section>
    );
  }

  const becauseAnswer = step
    ? step.because.kind === 'easier'
      ? easierLabel(step.because.value, band)
      : resultLabel(step.because.value)
    : '';

  const nextList = (options: NextOption[]) =>
    step && (
      <>
        <p class="margin-note">
          {(weekly && (c.messages_weekly as Record<string, string>)[step.message]) || c.messages[step.message]}
        </p>
        <NavList label={c.next_title}>
          {options.map((o) => (
            <NavRow
              key={o}
              title={optionLabel(o)}
              tag={o === step.recommended ? c.recommended_label : undefined}
              extra={o === step.recommended ? <BecauseNote answer={becauseAnswer} /> : undefined}
              onClick={() => choose(o)}
            />
          ))}
        </NavList>
      </>
    );

  if (stage === 'rhythm' && step) {
    const r = c.rhythm;
    // A round that went well points to the weekly rhythm; otherwise short rounds keep it light.
    const weeklyFirst = result === 'all' || easier === 'ready_more';
    const rows = weeklyFirst ? (['weekly', 'rounds'] as const) : (['rounds', 'weekly'] as const);
    const because = <BecauseNote answer={easier === 'ready_more' ? easierLabel('ready_more', band) : resultLabel(result)} />;
    return (
      <section>
        <h1>{r.title}</h1>
        <p class="intro">{r.intro}</p>
        <NavList label={r.title}>
          {rows.map((o, i) => (
            <NavRow
              key={o}
              title={r.options[o].label}
              description={r.options[o].description}
              tag={i === 0 ? c.recommended_label : undefined}
              extra={
                <>
                  {i === 0 && because}
                  {o === 'weekly' && <span class="margin-note">{r.weekly_note}</span>}
                </>
              }
              onClick={() => (o === 'weekly' ? choose('rhythm') : setStage('next'))}
            />
          ))}
          <NavRow quiet title={r.options.pause.label} onClick={() => choose('pause')} />
        </NavList>
      </section>
    );
  }

  if (stage === 'next' && step) {
    return (
      <section>
        <h1>{c.next_title}</h1>
        {nextList(step.options.filter((o) => o !== 'rhythm' && o !== 'pause'))}
      </section>
    );
  }

  return (
    <section>
      <h1>{weekly ? c.title_weekly : round === 2 ? c.round2_title : c.title}</h1>
      {askRhythm && <p>{c.round2_intro}</p>}

      <RadioList
        name="result"
        legend={weekly ? c.result_question_weekly : c.result_question}
        options={c.result_options}
        value={result}
        onChange={(v) => setResult(v as Result)}
      />

      <RadioList
        name="easier"
        legend={weekly ? c.easier_question_weekly : c.easier_question}
        options={c.easier_options.map((o) => ({ value: o.value, label: easierLabel(o.value, band) }))}
        value={easier}
        onChange={(v) => setEasier(v as Easier)}
      >
        <p class="margin-note">{c.easier_note}</p>
        {easier === undefined && (
          <button type="button" class="secondary" onClick={() => setEasier(null)}>
            {c.easier_skip}
          </button>
        )}
      </RadioList>

      {step && askRhythm && (
        <div class="actions">
          <button type="button" class="primary" onClick={() => setStage('rhythm')}>
            {c.continue_button}
          </button>
        </div>
      )}
      {step && !askRhythm && (
        <div class="group" aria-live="polite">
          <h2>{c.next_title}</h2>
          {nextList(step.options)}
        </div>
      )}
    </section>
  );
}
