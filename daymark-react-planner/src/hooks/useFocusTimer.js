import { useCallback, useEffect, useRef, useState } from "react";

export const FOCUS_PHASES = {
  IDLE: "idle",
  FOCUS: "focus",
  BREAK: "break",
  DONE: "done",
};

export const FOCUS_DEFAULTS = {
  slices: 4,
  focusMinutes: 25,
  breakMinutes: 5,
};

const LIMITS = {
  slices: [1, 24],
  focusMinutes: [1, 180],
  breakMinutes: [0, 60],
};

function clampSetting(value, key) {
  const [min, max] = LIMITS[key];
  const number = Number(value);
  if (!Number.isFinite(number)) return FOCUS_DEFAULTS[key];
  return Math.min(max, Math.max(min, Math.round(number)));
}

export function normalizeFocusSettings(settings = {}) {
  return {
    slices: clampSetting(settings.slices, "slices"),
    focusMinutes: clampSetting(settings.focusMinutes, "focusMinutes"),
    breakMinutes: clampSetting(settings.breakMinutes, "breakMinutes"),
  };
}

function isActivePhase(phase) {
  return phase === FOCUS_PHASES.FOCUS || phase === FOCUS_PHASES.BREAK;
}

function idleState(settings = {}) {
  const normalized = normalizeFocusSettings(settings);
  return {
    ...normalized,
    totalSlices: normalized.slices,
    phase: FOCUS_PHASES.IDLE,
    slice: 0,
    remainingMs: 0,
    endsAt: null,
    running: false,
  };
}

function durationMs(minutes) {
  return minutes * 60_000;
}

/**
 * Move forward through focus/break phases. When `scheduled` is true, the next
 * phase starts from the previous phase's scheduled end time, so a backgrounded
 * tab catches up instead of drifting. Manual skips start from `now`.
 */
function advance(state, now, scheduled) {
  let next = state;
  let guard = 0;
  const maxSteps = next.totalSlices * 2 + 2;

  while (
    isActivePhase(next.phase) &&
    guard < maxSteps &&
    (!scheduled || (next.endsAt !== null && next.endsAt <= now))
  ) {
    guard += 1;
    const endedAt = scheduled ? next.endsAt : now;

    if (next.phase === FOCUS_PHASES.FOCUS) {
      if (next.breakMinutes > 0) {
        const ms = durationMs(next.breakMinutes);
        next = {
          ...next,
          phase: FOCUS_PHASES.BREAK,
          endsAt: endedAt + ms,
          remainingMs: ms,
        };
      } else if (next.slice < next.totalSlices) {
        const ms = durationMs(next.focusMinutes);
        next = {
          ...next,
          slice: next.slice + 1,
          phase: FOCUS_PHASES.FOCUS,
          endsAt: endedAt + ms,
          remainingMs: ms,
        };
      } else {
        return {
          ...next,
          phase: FOCUS_PHASES.DONE,
          remainingMs: 0,
          endsAt: null,
          running: false,
        };
      }
    } else if (next.slice < next.totalSlices) {
      const ms = durationMs(next.focusMinutes);
      next = {
        ...next,
        slice: next.slice + 1,
        phase: FOCUS_PHASES.FOCUS,
        endsAt: endedAt + ms,
        remainingMs: ms,
      };
    } else {
      return {
        ...next,
        phase: FOCUS_PHASES.DONE,
        remainingMs: 0,
        endsAt: null,
        running: false,
      };
    }

    scheduled = true;
  }

  if (next.endsAt !== null) {
    next = { ...next, remainingMs: Math.max(0, next.endsAt - now) };
  }
  return next;
}

export function useFocusTimer() {
  const [state, setState] = useState(() => idleState());
  const stateRef = useRef(state);

  const update = useCallback((next) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const getSnapshot = useCallback(() => stateRef.current, []);

  const start = useCallback(
    (settings) => {
      const normalized = normalizeFocusSettings(settings);
      const ms = durationMs(normalized.focusMinutes);
      const now = Date.now();
      update({
        ...normalized,
        totalSlices: normalized.slices,
        phase: FOCUS_PHASES.FOCUS,
        slice: 1,
        remainingMs: ms,
        endsAt: now + ms,
        running: true,
      });
    },
    [update]
  );

  const pause = useCallback(() => {
    const current = stateRef.current;
    if (!current.running || current.endsAt === null) return;
    update({
      ...current,
      remainingMs: Math.max(0, current.endsAt - Date.now()),
      endsAt: null,
      running: false,
    });
  }, [update]);

  const resume = useCallback(() => {
    const current = stateRef.current;
    if (
      current.running ||
      !isActivePhase(current.phase) ||
      current.remainingMs <= 0
    ) {
      return;
    }
    update({
      ...current,
      endsAt: Date.now() + current.remainingMs,
      running: true,
    });
  }, [update]);

  const skip = useCallback(() => {
    const current = stateRef.current;
    if (!isActivePhase(current.phase)) return;
    update(advance(current, Date.now(), false));
  }, [update]);

  const restore = useCallback(
    (session = {}) => {
      const normalized = normalizeFocusSettings({
        slices: session.totalSlices ?? session.slices,
        focusMinutes: session.focusMinutes,
        breakMinutes: session.breakMinutes,
      });
      const slice = Math.min(
        normalized.slices,
        Math.max(1, Math.round(Number(session.slice) || 1))
      );
      const remainingMs = Math.max(
        0,
        Math.round(
          Number(
            session.remainingMs ??
              (Number(session.remainingSeconds) || 0) * 1000
          )
        )
      );
      const now = Date.now();

      update({
        ...normalized,
        totalSlices: normalized.slices,
        phase:
          session.phase === FOCUS_PHASES.BREAK
            ? FOCUS_PHASES.BREAK
            : FOCUS_PHASES.FOCUS,
        slice,
        remainingMs,
        endsAt: remainingMs > 0 ? now + remainingMs : null,
        running: remainingMs > 0,
      });
    },
    [update]
  );

  const reset = useCallback(() => {
    const current = stateRef.current;
    update(
      idleState({
        slices: current.totalSlices,
        focusMinutes: current.focusMinutes,
        breakMinutes: current.breakMinutes,
      })
    );
  }, [update]);

  useEffect(() => {
    if (!state.running) return undefined;

    const tick = () => {
      const current = stateRef.current;
      if (!current.running || current.endsAt === null) return;
      update(advance(current, Date.now(), true));
    };

    tick();
    const intervalId = setInterval(tick, 250);
    return () => clearInterval(intervalId);
  }, [state.running, update]);

  return {
    ...state,
    isActive: isActivePhase(state.phase),
    hasSession: state.phase !== FOCUS_PHASES.IDLE,
    start,
    pause,
    resume,
    skip,
    restore,
    reset,
    stop: reset,
    getSnapshot,
  };
}
