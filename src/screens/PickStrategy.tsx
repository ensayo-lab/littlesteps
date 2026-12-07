import { experience, fill, skillById, skills } from '../content';
import type { ScreenProps } from '../App';
import { NavList, NavRow, StepProgress } from '../components';
import { nextRoundNumber, skillHistory } from '../state';
import { suggestSkills, type Reason } from '../journey';

const c = experience.quick_start.pick_strategy;

function reasonNote(reason: Reason): string {
  switch (reason.kind) {
    case 'first':
      return c.recommended_note;
    case 'builds_on':
      return fill(c.reasons.builds_on, { skill: skillById(reason.skill).title });
    case 'after_parent':
      return c.reasons.after_parent;
    case 'evidence':
      return c.reasons.evidence;
    case 'again':
      return '';
  }
}

/** Pick a skill: three suggestions from the journey rules (src/journey.ts), the recommended one first. */
export function PickStrategy({ state, update, go }: ScreenProps) {
  // The step counter only belongs to the fast start, not to "Try a different skill" later.
  const firstRun = nextRoundNumber(state) === 1;
  const weekly = state.rhythm === 'weekly';
  const history = skillHistory(state);
  const s = suggestSkills({ band: state.ageBand ?? '4-9', rhythm: weekly ? 'weekly' : 'rounds', history, skills });
  const current = state.moduleId ? skillById(state.moduleId) : null;

  const title = firstRun ? c.title : weekly ? c.weekly_title : c.next_title;
  const intro = firstRun ? c.intro : weekly ? c.weekly_intro : c.next_intro;
  const note = reasonNote(s.reason);

  const choose = (id: string) => {
    update({ moduleId: id });
    go('how');
  };

  return (
    <section>
      {firstRun && <StepProgress step={2} total={3} label={c.progress} />}
      <h1>{title}</h1>
      <p class="intro">{intro}</p>
      <NavList label={title}>
        {s.options.map((id) => {
          const m = skillById(id);
          const recommended = id === s.recommended;
          return (
            <NavRow
              key={id}
              serif
              tag={
                recommended
                  ? firstRun
                    ? c.recommended_label
                    : c.suggested_label
                  : s.practised.includes(id)
                    ? c.practised_label
                    : undefined
              }
              title={m.title}
              description={m.teaser}
              extra={
                <>
                  {m.fit && <span class="row-desc fit">{m.fit}</span>}
                  {recommended && note && <span class="margin-note">{note}</span>}
                </>
              }
              onClick={() => choose(id)}
            />
          );
        })}
      </NavList>
      {/* In the weekly rhythm the parent can also stay with the skill they know. */}
      {!firstRun && weekly && current && !s.options.includes(current.id) && (
        <button type="button" class="link-button centred" onClick={() => go('how')}>
          {fill(c.keep_link, { skill: current.title })}
        </button>
      )}
    </section>
  );
}
