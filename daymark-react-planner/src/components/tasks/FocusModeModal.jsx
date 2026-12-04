import React, { useState } from "react";
import {
  BellOff,
  BellRing,
  CheckCircle2,
  Coffee,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Timer,
} from "lucide-react";
import { fmtNum, getTranslations } from "../../utils/i18n";
import { FOCUS_DEFAULTS, FOCUS_PHASES } from "../../hooks/useFocusTimer";
import { primeFocusAudio } from "../../utils/focusRing";
import Modal from "../common/Modal";

const SETTINGS_KEY = "daymark_focus_settings";

function readSavedSettings() {
  const fallback = {
    slices: String(FOCUS_DEFAULTS.slices),
    focusMinutes: String(FOCUS_DEFAULTS.focusMinutes),
    breakMinutes: String(FOCUS_DEFAULTS.breakMinutes),
    ring: false,
  };
  if (typeof window === "undefined") return fallback;
  try {
    const saved = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || "{}");
    return {
      slices: String(saved.slices ?? fallback.slices),
      focusMinutes: String(saved.focusMinutes ?? fallback.focusMinutes),
      breakMinutes: String(saved.breakMinutes ?? fallback.breakMinutes),
      ring: Boolean(saved.ring ?? fallback.ring),
    };
  } catch {
    return fallback;
  }
}

function saveSettings(settings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be disabled; focus mode still works without persistence.
  }
}

function formatCountdown(ms, lang) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts =
    hours > 0
      ? [hours, minutes, seconds]
      : [minutes, seconds];
  return parts
    .map((part) => fmtNum(String(part).padStart(2, "0"), lang))
    .join(":");
}

function NumberField({ label, value, onChange, min, max, hint }) {
  return (
    <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step="1"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
      />
      {hint && (
        <span className="text-[10px] font-normal text-slate-400">{hint}</span>
      )}
    </label>
  );
}

export default function FocusModeModal({
  task,
  timer,
  loading = false,
  onClose,
  onEnd,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  const [form, setForm] = useState(readSavedSettings);
  const [error, setError] = useState("");

  const isDone = timer.phase === FOCUS_PHASES.DONE;
  const isBreak = timer.phase === FOCUS_PHASES.BREAK;
  const active = timer.isActive;
  const ringing = timer.ringing;
  const phaseLabel = isDone
    ? t.focusDoneTitle
    : isBreak
      ? t.breakPhase
      : t.focusPhase;

  const totalMs = isBreak
    ? timer.breakMinutes * 60_000
    : timer.focusMinutes * 60_000;
  const progress =
    active && totalMs > 0
      ? Math.min(100, Math.max(0, ((totalMs - timer.remainingMs) / totalMs) * 100))
      : isDone
        ? 100
        : 0;
  const completedSlices = isDone
    ? timer.totalSlices
    : ringing || isBreak
      ? timer.slice
      : Math.max(0, timer.slice - 1);

  const nextLabel = isBreak
    ? timer.slice < timer.totalSlices
      ? t.focusNextFocus
      : t.focusDoneTitle
    : timer.breakMinutes > 0
      ? t.focusNextBreak
      : timer.slice < timer.totalSlices
        ? t.focusNextFocus
        : t.focusDoneTitle;

  function handleStart(e) {
    e.preventDefault();
    const values = {
      slices: Number(form.slices),
      focusMinutes: Number(form.focusMinutes),
      breakMinutes: Number(form.breakMinutes),
      ring: Boolean(form.ring),
    };

    const valid =
      Number.isInteger(values.slices) &&
      values.slices >= 1 &&
      values.slices <= 24 &&
      Number.isInteger(values.focusMinutes) &&
      values.focusMinutes >= 1 &&
      values.focusMinutes <= 180 &&
      Number.isInteger(values.breakMinutes) &&
      values.breakMinutes >= 0 &&
      values.breakMinutes <= 60;

    if (!valid) {
      setError(t.focusValidation);
      return;
    }

    setError("");
    primeFocusAudio();
    saveSettings(values);
    timer.start({
      slices: values.slices,
      focusMinutes: values.focusMinutes,
      breakMinutes: values.breakMinutes,
      ringEnabled: values.ring,
    });
  }

  function restart() {
    primeFocusAudio();
    timer.start({
      slices: timer.totalSlices,
      focusMinutes: timer.focusMinutes,
      breakMinutes: timer.breakMinutes,
      ringEnabled: timer.ringEnabled,
    });
  }

  return (
    <Modal
      title={t.focusMode}
      subtitle={task?.task_info?.title || t.focusModeSub}
      onClose={onClose}
    >
      {loading ? (
        <div className="grid place-items-center gap-3 py-12 text-slate-500 dark:text-slate-400">
          <Loader2 className="animate-spin" size={28} />
          <span className="text-xs font-bold">{t.loadingFocus}</span>
        </div>
      ) : !active && !isDone ? (
        <form className="grid gap-4" onSubmit={handleStart}>
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {t.focusModeSub}
          </p>

          <div className="grid grid-cols-3 gap-3 max-xs:grid-cols-1">
            <NumberField
              label={t.focusSlices}
              value={form.slices}
              onChange={(value) => {
                setForm((old) => ({ ...old, slices: value }));
                setError("");
              }}
              min={1}
              max={24}
            />
            <NumberField
              label={t.focusMinutesEach}
              value={form.focusMinutes}
              onChange={(value) => {
                setForm((old) => ({ ...old, focusMinutes: value }));
                setError("");
              }}
              min={1}
              max={180}
            />
            <NumberField
              label={t.breakMinutes}
              value={form.breakMinutes}
              onChange={(value) => {
                setForm((old) => ({ ...old, breakMinutes: value }));
                setError("");
              }}
              min={0}
              max={60}
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] p-3">
            <div className="flex items-start gap-2.5">
              <BellRing
                size={17}
                className="mt-0.5 shrink-0 text-indigo-500 dark:text-indigo-300"
              />
              <div>
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  {t.focusRing}
                </div>
                <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.focusRingHint}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              dir="ltr"
              aria-checked={form.ring}
              aria-label={t.focusRing}
              onClick={() => setForm((old) => ({ ...old, ring: !old.ring }))}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                form.ring
                  ? "bg-indigo-600"
                  : "bg-slate-300 dark:bg-slate-600"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  form.ring ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-2.5 text-[11px] text-rose-600 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition"
            >
              <Play size={15} /> {t.startFocus}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                isBreak
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : isDone
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
              }`}
            >
              {ringing ? (
                <BellRing size={13} className="animate-pulse" />
              ) : isBreak ? (
                <Coffee size={13} />
              ) : isDone ? (
                <CheckCircle2 size={13} />
              ) : (
                <Timer size={13} />
              )}
              {phaseLabel}
            </span>
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {t.focusRound(fmtNum(timer.slice, lang), fmtNum(timer.totalSlices, lang))}
            </span>
          </div>

          {ringing && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 p-3">
              <BellRing
                size={19}
                className="shrink-0 animate-pulse text-amber-600 dark:text-amber-300"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-amber-700 dark:text-amber-200">
                  {t.focusRingingTitle}
                </div>
                <p className="mt-0.5 text-[10px] leading-relaxed text-amber-700/80 dark:text-amber-200/80">
                  {t.focusRingingText}
                </p>
              </div>
              <button
                type="button"
                onClick={timer.skip}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-[11px] font-bold text-white shadow-sm hover:bg-amber-700 transition"
              >
                {t.focusRingNext} <SkipForward size={13} />
              </button>
            </div>
          )}

          <div className="grid place-items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535] px-4 py-6">
            <div
              aria-live="polite"
              className="font-display text-5xl font-extrabold tracking-tight tabular-nums text-slate-800 dark:text-white sm:text-6xl"
            >
              {formatCountdown(timer.remainingMs, lang)}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {isDone
                ? t.focusDoneText
                : `${t.focusRunningFor}: ${task?.task_info?.title || ""}`}
            </span>
          </div>

          <div className="grid gap-2">
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className={`h-full rounded-full transition-[width] duration-200 ${
                  isBreak ? "bg-emerald-500" : "bg-indigo-600"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: timer.totalSlices }).map((_, index) => {
                const isComplete = index < completedSlices;
                const isCurrent = index === timer.slice - 1 && !isDone;
                return (
                  <span
                    key={index}
                    className={`h-1.5 w-6 rounded-full transition ${
                      isComplete
                        ? "bg-indigo-600 dark:bg-indigo-400"
                        : isCurrent
                          ? "bg-indigo-300 dark:bg-indigo-600"
                          : "bg-slate-200 dark:bg-slate-700"
                    }`}
                  />
                );
              })}
            </div>
            {!isDone && (
              <span className="text-[10px] text-slate-400">
                {t.focusNext}: {nextLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {t.close}
            </button>

            {!isDone && !ringing && (
              <>
                <button
                  type="button"
                  onClick={timer.running ? timer.pause : timer.resume}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  {timer.running ? (
                    <Pause size={14} />
                  ) : (
                    <Play size={14} />
                  )}
                  {timer.running ? t.pauseFocus : t.resumeFocus}
                </button>
                <button
                  type="button"
                  onClick={timer.skip}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <SkipForward size={14} /> {t.skipPhase}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!timer.ringEnabled) primeFocusAudio();
                    timer.setRingEnabled(!timer.ringEnabled);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                    timer.ringEnabled
                      ? "border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {timer.ringEnabled ? (
                    <BellRing size={14} />
                  ) : (
                    <BellOff size={14} />
                  )}
                  {timer.ringEnabled ? t.focusRingOn : t.focusRingOff}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={restart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <RotateCcw size={14} /> {t.resetFocus}
            </button>
            <button
              type="button"
              onClick={onEnd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-rose-700 transition"
            >
              <Square size={13} /> {t.endFocus}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
