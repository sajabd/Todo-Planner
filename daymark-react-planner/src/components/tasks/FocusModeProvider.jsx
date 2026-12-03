import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FOCUS_PHASES, useFocusTimer } from "../../hooks/useFocusTimer";
import {
  deleteFocusSession,
  getFocusSession,
  saveFocusSession,
} from "../../api";
import FocusModeModal from "./FocusModeModal";

const FocusActionsContext = createContext(null);
const FALLBACK_ACTIONS = { openForTask: () => {} };

export function useFocusActions() {
  return useContext(FocusActionsContext) || FALLBACK_ACTIONS;
}

function serializeSnapshot(snapshot) {
  return {
    total_periods: snapshot.totalSlices,
    period_number: Math.max(1, snapshot.slice || 1),
    period_state: snapshot.phase === FOCUS_PHASES.BREAK ? "break" : "work",
    time: Math.max(0, Math.ceil(snapshot.remainingMs / 1000)),
    focus_minutes: snapshot.focusMinutes,
    break_minutes: snapshot.breakMinutes,
  };
}

function restorePayload(session) {
  return {
    totalSlices: session.total_periods,
    focusMinutes: session.focus_minutes,
    breakMinutes: session.break_minutes,
    slice: session.period_number,
    phase:
      session.period_state === "break"
        ? FOCUS_PHASES.BREAK
        : FOCUS_PHASES.FOCUS,
    remainingSeconds: session.time,
  };
}

export default function FocusModeProvider({ children, lang = "fa" }) {
  const timer = useFocusTimer();
  const [task, setTask] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const taskId = task?.id ?? null;
  const saveQueue = useRef(Promise.resolve());
  const openRequest = useRef(0);

  // Keep requests in order so a fast series of transitions cannot overwrite a
  // newer saved state with an older one.
  const persist = useCallback((id, snapshot) => {
    if (!id) return;
    const data = serializeSnapshot(snapshot);
    saveQueue.current = saveQueue.current
      .catch(() => {})
      .then(() => saveFocusSession(id, data))
      .catch(() => {});
  }, []);

  const remove = useCallback((id) => {
    if (!id) return;
    saveQueue.current = saveQueue.current
      .catch(() => {})
      .then(() => deleteFocusSession(id))
      .catch(() => {});
  }, []);

  // Sync the server copy whenever the phase/slice changes or the timer is
  // paused/resumed. Remaining time is captured at those moments; the closing
  // action captures the exact final remaining time as well.
  useEffect(() => {
    if (!taskId) return;
    const snapshot = timer.getSnapshot();

    if (snapshot.phase === FOCUS_PHASES.IDLE) return;
    if (snapshot.phase === FOCUS_PHASES.DONE) {
      remove(taskId);
      return;
    }

    persist(taskId, snapshot);
  }, [
    taskId,
    timer.phase,
    timer.slice,
    timer.running,
    timer.getSnapshot,
    persist,
    remove,
  ]);

  const openForTask = useCallback(
    async (nextTask) => {
      const requestId = openRequest.current + 1;
      openRequest.current = requestId;

      const snapshot = timer.getSnapshot();
      if (
        taskId &&
        (snapshot.phase === FOCUS_PHASES.FOCUS ||
          snapshot.phase === FOCUS_PHASES.BREAK)
      ) {
        persist(taskId, snapshot);
        timer.stop();
      }

      setTask(nextTask);
      setOpen(true);
      setLoading(true);

      try {
        const saved = await getFocusSession(nextTask.id);
        if (openRequest.current !== requestId) return;

        if (saved && saved.time > 0) {
          timer.restore(restorePayload(saved));
        } else {
          if (saved) remove(nextTask.id);
          timer.reset();
        }
      } catch {
        if (openRequest.current === requestId) timer.reset();
      } finally {
        if (openRequest.current === requestId) setLoading(false);
      }
    },
    [taskId, timer.getSnapshot, timer.restore, timer.reset, timer.stop, persist, remove]
  );

  const closeModal = useCallback(() => {
    openRequest.current += 1;

    const snapshot = timer.getSnapshot();
    if (taskId && snapshot.phase !== FOCUS_PHASES.IDLE) {
      if (snapshot.phase === FOCUS_PHASES.DONE) {
        remove(taskId);
      } else {
        persist(taskId, snapshot);
      }
    }

    timer.stop();
    setTask(null);
    setOpen(false);
    setLoading(false);
  }, [taskId, timer.getSnapshot, timer.stop, persist, remove]);

  const endSession = useCallback(() => {
    openRequest.current += 1;
    if (taskId) remove(taskId);
    timer.stop();
    setTask(null);
    setOpen(false);
    setLoading(false);
  }, [taskId, timer.stop, remove]);

  const actions = useMemo(() => ({ openForTask }), [openForTask]);

  return (
    <FocusActionsContext.Provider value={actions}>
      {children}

      {open && task && (
        <FocusModeModal
          task={task}
          timer={timer}
          loading={loading}
          onClose={closeModal}
          onEnd={endSession}
          lang={lang}
        />
      )}
    </FocusActionsContext.Provider>
  );
}
