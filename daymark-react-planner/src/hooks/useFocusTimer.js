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
    focusedMs: 0,
    focusStartedAt: null,
  };
}

function durationMs(minutes) {
  return minutes * 60_000;
}

// Move the currently running focus interval into the accumulated total. The
// credited interval is capped at the phase end so a delayed tick cannot count
// time that actually belongs to a break or a later phase.
function creditFocus(state, until) {
  if (state.phase !== FOCUS_PHASES.FOCUS || state.focusStartedAt === null) {
    return state;
  }
  const end =
    state.endsAt === null ? until : Math.min(until, state.endsAt);
  return {
    ...state,
    focusedMs: (state.focusedMs || 0) + Math.max(0, end - state.focusStartedAt),
    focusStartedAt: end,
  };
}

function getLiveFocusedMs(state, now = Date.now()) {
  let total = state.focusedMs || 0;
  if (
    state.phase === FOCUS_PHASES.FOCUS &&
    state.running &&
    state.focusStartedAt !== null
  ) {
    const end = state.endsAt === null ? now : Math.min(now, state.endsAt);
    total += Math.max(0, end - state.focusStartedAt);
  }
  return total;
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
    const credited = creditFocus(next, endedAt);

    if (next.phase === FOCUS_PHASES.FOCUS) {
      if (next.breakMinutes > 0) {
        const ms = durationMs(next.breakMinutes);
        next = {
          ...credited,
          phase: FOCUS_PHASES.BREAK,
          endsAt: endedAt + ms,
          remainingMs: ms,
          focusStartedAt: null,
        };
      } else if (next.slice < next.totalSlices) {
        const ms = durationMs(next.focusMinutes);
        next = {
          ...credited,
          slice: next.slice + 1,
          phase: FOCUS_PHASES.FOCUS,
          endsAt: endedAt + ms,
          remainingMs: ms,
          focusStartedAt: endedAt,
        };
      } else {
        return {
          ...credited,
          phase: FOCUS_PHASES.DONE,
          remainingMs: 0,
          endsAt: null,
          running: false,
          focusStartedAt: null,
        };
      }
    } else if (next.slice < next.totalSlices) {
      const ms = durationMs(next.focusMinutes);
      next = {
        ...credited,
        slice: next.slice + 1,
        phase: FOCUS_PHASES.FOCUS,
        endsAt: endedAt + ms,
        remainingMs: ms,
        focusStartedAt: endedAt,
      };
    } else {
      return {
        ...credited,
        phase: FOCUS_PHASES.DONE,
        remainingMs: 0,
        endsAt: null,
        running: false,
        focusStartedAt: null,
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

  const getFocusedMs = useCallback(
    () => getLiveFocusedMs(stateRef.current),
    []
  );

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
        focusedMs: 0,
        focusStartedAt: now,
      });
    },
    [update]
  );

  const pause = useCallback(() => {
    const current = stateRef.current;
    if (!current.running || current.endsAt === null) return;
    const now = Date.now();
    const credited = creditFocus(current, now);
    update({
      ...credited,
      remainingMs: Math.max(0, current.endsAt - now),
      endsAt: null,
      running: false,
      focusStartedAt: null,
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
    const now = Date.now();
    update({
      ...current,
      endsAt: now + current.remainingMs,
      running: true,
      focusStartedAt:
        current.phase === FOCUS_PHASES.FOCUS ? now : null,
    });
  }, [update]);

  const skip = useCallback(() => {
    const current = stateRef.current;
    if (!isActivePhase(current.phase)) return;
    const now = Date.now();
    update(advance(creditFocus(current, now), now, false));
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
      const phase =
        session.phase === FOCUS_PHASES.BREAK
          ? FOCUS_PHASES.BREAK
          : FOCUS_PHASES.FOCUS;
      const running = remainingMs > 0;

      // Time focused before this close was already added to the task's
      // actual_duration, so a restored session starts a fresh focus total.
      update({
        ...normalized,
        totalSlices: normalized.slices,
        phase,
        slice,
        remainingMs,
        endsAt: running ? now + remainingMs : null,
        running,
        focusedMs: 0,
        focusStartedAt:
          running && phase === FOCUS_PHASES.FOCUS ? now : null,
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
    getFocusedMs,
  };
}
