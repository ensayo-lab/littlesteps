// All content is bundled at build time (rule 2: never fetched at runtime).
import ui from '../content/ui.json';
import experience from '../content/experience.json';
import intake from '../content/intake.json';
import routing from '../content/routing.json';
import modules from '../content/modules.json';
import checkin from '../content/checkin.json';
import reminders from '../content/reminders.json';
import safety from '../content/safety.json';
import tailoring from '../content/tailoring.json';

export { ui, experience, intake, routing, modules, checkin, reminders, safety, tailoring };

export type Band = '4-9' | '10-16';

/** fixed: at a planned time; watch: any time of day; situation: only when something comes up. */
export type Timing = 'fixed' | 'watch' | 'situation';

/** One age band's text for a skill. */
export interface BandText {
  why: string;
  example: string;
  exercise: string[];
  short_exercise: string;
  when_it_doesnt_work: string[];
  co_parent_step?: string;
}

/** Calendar wording for one session (rule 8: checked by src/discretion.test.ts). */
export interface SessionText {
  minutes: number;
  event_title: string;
  event_notes: string;
}

/** A skill's practice block: the "when" question, calendar text and the step-3 preview. */
export interface TrialText extends SessionText {
  question: string;
  /** 'once_a_week': one session a week instead of every day (weekly rhythm only). */
  sessions?: 'once_a_week';
  preview?: string;
  why_short?: string;
  when_hint?: string;
  first_time?: string;
  full?: { minutes: number; event_title: string };
  shorter?: SessionText;
}

export interface Skill {
  id: string;
  /** 'short': fits 3-day rounds; 'weekly': needs the weekly rhythm; 'support': not suggested. */
  rhythm: 'short' | 'weekly' | 'support';
  /** Age bands the skill is written for. */
  ages: Band[];
  /** Practised by the parent alone. */
  for_parent?: boolean;
  /** Reminder type in the native app (src/notifications.ts). Missing for skills without practice content. */
  timing?: Timing;
  title: string;
  summary: string;
  teaser: string;
  fit?: string;
  how_it_works: string;
  bands: Partial<Record<Band, BandText>>;
  trial?: Partial<Record<Band, TrialText>>;
}

/** All skills, typed. Some are written for one age band only (`ages`). */
export const skills = modules.modules as unknown as Skill[];

export function skillById(id: string | undefined): Skill {
  return skills.find((m) => m.id === id) ?? skills[0];
}

/** A skill's text for an age band, falling back to the band it is written for. */
export function bandText(skill: Skill, band: Band): BandText {
  return (skill.bands[band] ?? skill.bands[skill.ages[0]])!;
}

/** Replace {name} placeholders in a content string. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
