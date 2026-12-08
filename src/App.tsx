import { useEffect, useRef, useState } from 'preact/hooks';
import { experience, ui } from './content';
import { SCREENS, type Screen } from './navigation';
import { deleteEverything, loadState, saveState, type AppState } from './state';
import { Welcome } from './screens/Welcome';
import { Age } from './screens/Age';
import { PickStrategy } from './screens/PickStrategy';
import { How } from './screens/How';
import { Calendar } from './screens/Calendar';
import { ThisWeek } from './screens/ThisWeek';
import { TrialCheckin } from './screens/TrialCheckin';
import { Help } from './screens/Help';
import { Reminders } from './screens/Reminders';
import { Settings } from './screens/Settings';
import { Placeholder } from './screens/Placeholder';
import { ChevronLeft } from './icons';

export interface ScreenProps {
  state: AppState;
  update: (patch: Partial<AppState>) => void;
  go: (s: Screen) => void;
}

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  // Simple state-based navigation (no router). The stack lets Back return
  // to wherever the parent came from, e.g. after opening Help.
  const [stack, setStack] = useState<Screen[]>([]);
  // The test menu only appears when the app is opened again after the fast
  // start, never during the parent's first run through it.
  const [showTestMenu, setShowTestMenu] = useState(false);

  useEffect(() => {
    loadState().then((s) => {
      // The test menu is for building only (A4): hidden unless the app was
      // opened once with ?test. ?test=off hides it again.
      // The native app has no address bar: there the test menu comes with the
      // debug build only (__TEST_MENU__) and is never in a release build.
      const flag = __NATIVE__ ? null : new URLSearchParams(window.location.search).get('test');
      const testMode = __NATIVE__ ? __TEST_MENU__ : flag === null ? !!s.testMode : flag !== 'off';
      if (testMode !== !!s.testMode) saveState({ ...s, testMode });
      setState({ ...s, testMode });
      setStack([s.onboarded ? 'this_week' : 'welcome']);
      setShowTestMenu(s.onboarded && testMode);
    });
  }, []);

  // Android back button (native app only; __NATIVE__ is fixed at build time).
  const nativeBack = __NATIVE__ ? useNativeBack() : undefined;
  // Native app: on-phone reminders kept in step with the plan and ticks.
  const nativeHandlers = __NATIVE__ ? useNativeReminders(state) : undefined;

  if (!state || stack.length === 0) return null;

  const screen = stack[stack.length - 1];

  const update = (patch: Partial<AppState>) => {
    setState((prev) => {
      const next = { ...(prev as AppState), ...patch };
      saveState(next);
      return next;
    });
  };
  const go = (next: Screen) => {
    // This week is home: going there always starts a fresh history.
    if (next === 'this_week') setStack(['this_week']);
    else if (next !== screen) setStack([...stack, next]);
    window.scrollTo(0, 0);
  };
  const back = () => {
    if (stack.length > 1) setStack(stack.slice(0, -1));
    window.scrollTo(0, 0);
  };
  if (nativeBack) {
    nativeBack.current = () => {
      if (stack.length <= 1) return false;
      back();
      return true;
    };
  }
  if (nativeHandlers) {
    nativeHandlers.current = {
      // Done on a notification: open This week, then tick, so the highlighter stroke plays.
      tick: (day) =>
        setTimeout(
          () =>
            setState((prev) => {
              if (!prev || prev.ticks.includes(day)) return prev;
              const next = { ...prev, ticks: [...prev.ticks, day] };
              saveState(next);
              return next;
            }),
          400,
        ),
      open: go,
    };
  }
  const props: ScreenProps = { state, update, go };

  return (
    <div class="app">
      <header class="topbar">
        {stack.length > 1 ? (
          <button type="button" class="link-button back" onClick={back}>
            <ChevronLeft />
            {ui.back_button}
          </button>
        ) : screen === 'welcome' ? (
          // The subtitle stays inside the app (rule 8): only on Welcome, under the name.
          <span class="brand">
            <span class="app-name">{ui.app_short_name}</span>
            <span class="app-subtitle">{ui.app_subtitle}</span>
          </span>
        ) : (
          <span class="app-name">{ui.app_short_name}</span>
        )}
        {screen !== 'help' && (
          <button type="button" class="help-button" onClick={() => go('help')}>
            {ui.help_button}
          </button>
        )}
      </header>

      <main class="screen">
        {screen === 'welcome' && <Welcome go={go} />}
        {screen === 'age' && <Age {...props} />}
        {screen === 'pick_strategy' && <PickStrategy {...props} />}
        {screen === 'how' && <How {...props} />}
        {screen === 'calendar' && <Calendar {...props} />}
        {screen === 'this_week' && <ThisWeek {...props} />}
        {screen === 'trial_checkin' && <TrialCheckin {...props} />}
        {screen === 'help' && <Help />}
        {__NATIVE__ && screen === 'reminders' && <Reminders {...props} />}
        {__NATIVE__ && screen === 'settings' && <Settings {...props} />}
        {!BUILT.has(screen) && <Placeholder screen={screen} />}
      </main>

      {showTestMenu && <TestMenu current={screen} go={go} state={state} update={update} />}
    </div>
  );
}

/** Native app: the Android back button does what the Back link does. */
function useNativeBack() {
  const ref = useRef<() => boolean>(() => false);
  useEffect(() => {
    void import('./native').then((n) => n.onBackButton(() => ref.current()));
  }, []);
  return ref;
}

/**
 * Native app: once the saved state is loaded, set up the notification channels and
 * what Done and taps do, then keep pending notifications in step after every change
 * and whenever the app comes back to the front (docs/native-notifications.md, Part 3).
 */
function useNativeReminders(state: AppState | null) {
  const handlers = useRef<import('./native').NotificationHandlers | null>(null);
  const latest = useRef(state);
  latest.current = state;
  const loaded = !!state;
  useEffect(() => {
    if (!loaded) return;
    let off: (() => void) | undefined;
    void import('./native').then(async (native) => {
      await native.initNotifications({
        tick: (day) => handlers.current?.tick(day),
        open: (s) => handlers.current?.open(s),
      });
      off = native.onResume(() => latest.current && void native.syncNotifications(latest.current));
    });
    return () => off?.();
  }, [loaded]);
  useEffect(() => {
    if (state) void import('./native').then((native) => native.syncNotifications(state));
  }, [state]);
  return handlers;
}

const BUILT = new Set<Screen>([
  'welcome',
  'age',
  'pick_strategy',
  'how',
  'calendar',
  'this_week',
  'trial_checkin',
  'help',
  ...(__NATIVE__ ? (['reminders', 'settings'] as const) : []),
]);

/** Temporary: lets us jump to any screen while the app is being built. */
function TestMenu({ current, go, state, update }: { current: Screen; go: (s: Screen) => void } & Omit<ScreenProps, 'go'>) {
  const reset = async () => {
    await deleteEverything();
    window.location.reload();
  };
  return (
    <details class="dev-menu">
      <summary>{ui.dev_menu_title}</summary>
      <ul>
        {SCREENS.map((s) => (
          <li key={s}>
            <button
              type="button"
              class="link-button"
              aria-current={s === current ? 'page' : undefined}
              onClick={() => go(s)}
            >
              {ui.screens[s]}
            </button>
          </li>
        ))}
        <li>
          <button type="button" class="link-button" onClick={reset}>
            {ui.test_menu_reset}
          </button>
        </li>
      </ul>
      {__NATIVE__ && <NativeTestTools state={state} update={update} />}
    </details>
  );
}

/** Debug builds of the native app: see and nudge the pending reminders. */
function NativeTestTools({ state, update }: Omit<ScreenProps, 'go'>) {
  const t = ui.test_menu_native;
  const [pending, setPending] = useState<import('./native').PendingInfo[] | null>(null);
  const [moved, setMoved] = useState(false);
  const refresh = async () => setPending(await (await import('./native')).pendingReminders());
  useEffect(() => {
    void refresh();
  }, [state]);
  const moveToday = async () => {
    await (await import('./native')).copyTodaysReminders(state);
    setMoved(true);
    await refresh();
  };
  return (
    <div class="dev-tools">
      <p class="dev-title">{t.pending_title}</p>
      {pending && pending.length === 0 && <p class="note small">{t.pending_none}</p>}
      <ul>
        {pending?.map((p) => (
          <li key={p.id} class="note small">
            {p.at} · {p.kind} · {p.title}
          </li>
        ))}
      </ul>
      <button type="button" class="link-button" onClick={refresh}>
        {t.refresh}
      </button>
      <button type="button" class="link-button" onClick={moveToday}>
        {t.move_today}
      </button>
      {moved && <p class="note small">{t.moved}</p>}
      <p class="dev-title">{t.mode_title}</p>
      {(['notifications', 'calendar', 'none'] as const).map((m) => (
        <button
          key={m}
          type="button"
          class="link-button"
          aria-pressed={state.reminders === m}
          onClick={() => update({ reminders: m })}
        >
          {experience.settings_native.modes[m]}
        </button>
      ))}
    </div>
  );
}
