// Which three skills to suggest next, and which one first (Tim, 7 Dec 2026).
// Pure and unit-tested. The rules, in order of weight:
// 1. Most effective first: skills are ordered by the strength of their evidence
//    (literature review, 7 Dec 2026).
// 2. Three suggestions that fit the rhythm: short skills for 3-day rounds,
//    skills that need set-up or take a week or two to settle for the weekly rhythm.
// 3. A cohesive path: what comes next builds on what the parent has practised,
//    accepting a small loss of evidence strength for that.

export type Rhythm = 'rounds' | 'weekly';
export type Band = '4-9' | '10-16';

export interface SkillInfo {
  id: string;
  rhythm: 'short' | 'weekly' | 'support';
  ages: Band[];
  for_parent?: boolean;
}

/**
 * Evidence order (strongest first), from the literature review:
 * - short: praise with small rewards (reinforcement, the strongest component),
 *   special time (positive interaction, groundwork), emotion coaching (moderate),
 *   staying calm (for the parent), self-compassion (for the parent, only after the pause).
 * - weekly: rewards chart or deal, calm consequences (strongest, but only after a
 *   reward skill), then the routine that fits the age (bedtime or the family check-in).
 */
export const SHORT_ORDER = [
  'm2_praise',
  'm1_special_time',
  'm7_emotion_coaching',
  'm6_staying_calm',
  'm10_self_compassion',
];
export const WEEKLY_ORDER = ['m4_rewards_consistency', 'm5_calm_consequences', 'm8_bedtime_routine', 'm9_family_checkin'];

/** A skill is only suggested once the skills it needs have been practised. */
const NEEDS_ONE_OF: Record<string, string[]> = {
  // Consequences work best once praise and rewards are in place (replaces the old m3/m4 gate).
  m5_calm_consequences: ['m2_praise', 'm4_rewards_consistency'],
  // Self-compassion grows out of the pause.
  m10_self_compassion: ['m6_staying_calm'],
};

/** What each skill builds on, for the "Builds on …" note. */
const BUILDS_ON: Record<string, string[]> = {
  m4_rewards_consistency: ['m2_praise'],
  m5_calm_consequences: ['m4_rewards_consistency', 'm2_praise'],
  m7_emotion_coaching: ['m1_special_time'],
  m10_self_compassion: ['m6_staying_calm'],
};

export type Reason =
  | { kind: 'evidence' }
  | { kind: 'builds_on'; skill: string }
  | { kind: 'after_parent' }
  | { kind: 'first' }
  /** The recommended skill was practised before (all new ones are used up). */
  | { kind: 'again' };

export interface Suggestion {
  /** Three skill ids (fewer only if there aren't three for this age), recommended first. */
  options: string[];
  recommended: string;
  /** Skills among the options the parent has practised before. */
  practised: string[];
  reason: Reason;
}

export interface SuggestInput {
  band: Band;
  rhythm: Rhythm;
  /** Skills practised so far, oldest first (repeats allowed). */
  history: string[];
  skills: SkillInfo[];
}

export function suggestSkills({ band, rhythm, history, skills }: SuggestInput): Suggestion {
  const info = new Map(skills.map((s) => [s.id, s]));
  const fits = (id: string) => !!info.get(id)?.ages.includes(band);
  const done = new Set(history);
  const last = history[history.length - 1];
  const unlocked = (id: string) => (NEEDS_ONE_OF[id] ?? []).length === 0 || NEEDS_ONE_OF[id].some((d) => done.has(d));
  const childFacing = (id: string) => !info.get(id)?.for_parent;

  const fresh = (order: string[]) => order.filter((id) => fits(id) && !done.has(id) && unlocked(id));

  let options: string[];
  if (rhythm === 'rounds') {
    options = fresh(SHORT_ORDER);
    // After a skill for the parent, the next one is done with the child,
    // but self-compassion stays on offer as the natural next step after the pause.
    if (last && !childFacing(last)) {
      const child = options.filter(childFacing);
      const parent = options.filter((id) => !childFacing(id));
      options = [...child.slice(0, 2), ...parent.slice(0, 1), ...child.slice(2), ...parent.slice(1)];
    }
  } else {
    options = fresh(WEEKLY_ORDER);
    // Cohesion: once praise with small rewards is done, consequences (strongest evidence)
    // come first; otherwise the chart or deal, which builds straight on praise.
    const rewardsDone = done.has('m2_praise') || done.has('m4_rewards_consistency');
    if (rewardsDone && options.includes('m5_calm_consequences')) {
      options = ['m5_calm_consequences', ...options.filter((id) => id !== 'm5_calm_consequences')];
    }
    // Room left: short skills the parent hasn't tried, done with the child, in evidence order.
    options = [...options, ...fresh(SHORT_ORDER).filter(childFacing)];
  }
  options = options.slice(0, 3);

  // Fewer than three new skills: fill with ones practised before, the last one first.
  if (options.length < 3) {
    const pool = rhythm === 'rounds' ? SHORT_ORDER : [...WEEKLY_ORDER, ...SHORT_ORDER];
    const again = [last, ...pool].filter(
      (id): id is string => !!id && done.has(id) && fits(id) && pool.includes(id) && !options.includes(id),
    );
    options = [...options, ...[...new Set(again)]].slice(0, 3);
  }

  const recommended = options[0];
  return {
    options,
    recommended,
    practised: options.filter((id) => done.has(id)),
    reason: reasonFor(recommended, history, childFacing),
  };
}

function reasonFor(id: string, history: string[], childFacing: (id: string) => boolean): Reason {
  if (history.length === 0) return { kind: 'first' };
  const done = new Set(history);
  if (done.has(id)) return { kind: 'again' };
  const base = (BUILDS_ON[id] ?? []).find((d) => done.has(d));
  if (base) return { kind: 'builds_on', skill: base };
  const last = history[history.length - 1];
  if (!childFacing(last) && childFacing(id)) return { kind: 'after_parent' };
  return { kind: 'evidence' };
}
