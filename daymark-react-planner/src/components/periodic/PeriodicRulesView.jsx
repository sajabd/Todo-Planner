import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Repeat, Clock, Calendar } from "lucide-react";
import {
  deletePeriodicRule,
  listPeriodicRules,
  updatePeriodicRule,
} from "../../api/periodicRules";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import PeriodicRuleFormModal from "./PeriodicRuleFormModal";

const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function formatScheduleSummary(rule) {
  const timeStr = (rule.time_of_day || "").slice(0, 5);
  if (rule.frequency === "daily") {
    return `Daily at ${timeStr}`;
  }
  if (rule.frequency === "weekly") {
    const dayName = WEEKDAY_NAMES[rule.weekday] ?? `#${rule.weekday}`;
    return `Weekly on ${dayName} at ${timeStr}`;
  }
  if (rule.frequency === "monthly") {
    return `Monthly on day ${rule.day_of_month} at ${timeStr}`;
  }
  if (rule.frequency === "yearly") {
    return `Yearly on ${rule.month}/${rule.day_of_month} at ${timeStr}`;
  }
  return `${rule.frequency} at ${timeStr}`;
}

export default function PeriodicRulesView({
  categories = [],
  plans = [],
  onTasksChanged,
  onNotice,
}) {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalState, setModalState] = useState(null);

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listPeriodicRules();
      setRules(data);
    } catch (err) {
      setError(err?.message || "Failed to load periodic rules.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  async function handleToggleActive(rule) {
    try {
      await updatePeriodicRule(rule.id, { is_active: !rule.is_active });
      await loadRules();
      if (!rule.is_active) {
        await onTasksChanged?.();
      }
      onNotice?.("Periodic rule status updated.");
    } catch (err) {
      onNotice?.(err?.message || "Could not toggle periodic rule.");
    }
  }

  async function handleDelete(rule) {
    try {
      await deletePeriodicRule(rule.id);
      await loadRules();
      onNotice?.("Periodic rule deleted.");
    } catch (err) {
      onNotice?.(err?.message || "Could not delete periodic rule.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            RECURRING SCHEDULE
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            Periodic Rules
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {rules.length} {rules.length === 1 ? "rule" : "rules"} configured
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ rule: null })}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition"
        >
          <Plus size={17} /> New periodic rule
        </button>
      </div>

      {loading ? (
        <LoadingState text="Loading periodic rules…" />
      ) : error ? (
        <ErrorState
          title="Could not load periodic rules"
          error={error}
          onRetry={loadRules}
        />
      ) : rules.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No periodic rules yet"
          text="Create a rule to generate normal tasks automatically on a daily, weekly, monthly, or yearly schedule."
          actionLabel="Create a periodic rule"
          onAction={() => setModalState({ rule: null })}
        />
      ) : (
        <div className="grid gap-3">
          {rules.map((rule) => {
            const title =
              typeof rule.task_info === "object" && rule.task_info !== null
                ? rule.task_info.title
                : `BasicTask #${rule.task_info}`;

            return (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-4 max-sm:flex-col max-sm:items-start"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                      <Calendar size={12} /> {formatScheduleSummary(rule)}
                    </span>

                    {rule.duration && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <Clock size={12} /> Duration: {rule.duration}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Task:{" "}
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {title}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(rule)}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                      rule.is_active
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {rule.is_active ? "Active" : "Paused"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalState({ rule })}
                    aria-label="Edit periodic rule"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(rule)}
                    aria-label="Delete periodic rule"
                    className="rounded-xl border border-rose-200 dark:border-rose-900/60 p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalState && (
        <PeriodicRuleFormModal
          key={modalState.rule?.id || "new-periodic-rule"}
          initialRule={modalState.rule}
          categories={categories}
          plans={plans}
          onClose={() => setModalState(null)}
          onSaved={async () => {
            setModalState(null);
            await loadRules();
            await onTasksChanged?.();
            onNotice?.("Periodic rule saved.");
          }}
        />
      )}
    </div>
  );
}
