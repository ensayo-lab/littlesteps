// Turns a plan into the parent-facing sentences, using content text only (rule 4).
import { experience, fill, reminders, skillById, skills, ui, type Skill, type TrialText } from './content';
import type { AppState } from './state';
import { addDays, dayList, fromIso, iso, type PracticePlan } from './trial';
import { planEvents, type ReminderEvent } from './calendar';

const how = experience.quick_start.how;

const dayWords = { today: how.today, tomorrow: how.tomorrow, and: how.list_and, weekdays: ui.weekdays };

export function planSentence(plan: PracticePlan, today = new Date()): string {
  if (plan.rhythm === 'weekly') {
    // "Every day from tomorrow, early evening." (or once a week)
    const first = dayList([plan.days[0]], today, dayWords);
    const once = plan.days.length > 1 && iso(addDays(fromIso(plan.days[0]), 1)) !== plan.days[1];
    const single = plan.days.length === 1;
    const start = first === how.today || first === how.tomorrow ? first.toLowerCase() : first;
    const [line, custom] =
      once || single ? [how.plan_line_once, how.plan_line_once_custom] : [how.plan_line_weekly, how.plan_line_weekly_custom];
    return plan.whenLabel
      ? fill(line, { first: start, when: plan.whenLabel.toLowerCase() })
      : fill(custom, { first: start, time: plan.time });
  }
  const days = dayList(plan.days, today, dayWords);
  return plan.whenLabel
    ? fill(how.plan_line, { days, when: plan.whenLabel.toLowerCase() })
    : fill(how.plan_line_custom, { days, time: plan.time });
}

export function checkinSentence(plan: PracticePlan, today = new Date()): string {
  const weekday = ui.weekdays[fromIso(plan.checkinDate).getDay()];
  if (plan.rhythm === 'weekly') {
    const n = Math.round((fromIso(plan.checkinDate).getTime() - fromIso(iso(today)).getTime()) / 86_400_000);
    return fill(how.checkin_line_weekly, { weekday, n });
  }
  return fill(how.checkin_line, { checkin_day: weekday });
}

export function moduleFor(state: Pick<AppState, 'moduleId'>): Skill {
  return skillById(state.moduleId);
}

type TrialBlock = TrialText;

/**
 * Trial wording for the chosen module and age band (falls back to special time).
 * A shorter round uses `trial.shorter`; with the full version chosen, `full` overrides.
 *
 * Rule 8: this takes only the module, age band, version and the plan's variant,
 * never the parent's tailoring answers, so those can't reach calendar text.
 */
export function trialContent(
  state: Pick<AppState, 'moduleId' | 'ageBand' | 'short'>,
  plan?: Pick<PracticePlan, 'variant'>,
): TrialBlock {
  const band = state.ageBand ?? '4-9';
  const skill = moduleFor(state);
  const t: TrialBlock = (skill.trial?.[band] ?? skill.trial?.[skill.ages[0]] ?? skills[0].trial![band])!;
  if (plan?.variant === 'shorter' && t.shorter) return { ...t, ...t.shorter };
  return !state.short && t.full ? { ...t, ...t.full } : t;
}

/**
 * Splits an example that ends with words the parent can say ("…you say: 'You're …'")
 * into the lead and the quote, so the quote can be shown in its own voice.
 * Anything else stays one paragraph.
 */
export function splitExample(text: string): { lead: string; quote?: string } {
  const s = text.trim();
  const i = s.lastIndexOf(": '");
  if (i < 0 || !/'\.?$/.test(s)) return { lead: s };
  return { lead: s.slice(0, i + 1), quote: s.slice(i + 3).replace(/'\.?$/, '') };
}

/** Calendar entries for a plan: the practice series + the round (or weekly) check-in. */
export function eventsFor(
  state: Pick<AppState, 'moduleId' | 'ageBand' | 'short'>,
  plan: PracticePlan,
): ReminderEvent[] {
  return planEvents(
    plan,
    trialContent(state, plan),
    reminders.events.trial_practice.notes_suffix,
    plan.rhythm === 'weekly' ? reminders.events.weekly_checkin : reminders.events.trial_checkin,
  );
}
