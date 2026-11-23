import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Zap,
  Tag,
  Type,
  Clock,
} from "lucide-react";
import {
  deleteAutomaticRule,
  listAutomaticRules,
  updateAutomaticRule,
} from "../../api/automaticRules";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import AutomaticRuleFormModal from "./AutomaticRuleFormModal";

export default function AutomaticRulesView({
  categories = [],
  plans = [],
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
      const data = await listAutomaticRules();
      setRules(data);
    } catch (err) {
      setError(err?.message || "Failed to load automatic rules.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const categoryMap = React.useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(Number(c.id), c));
    return map;
  }, [categories]);

  async function handleToggleActive(rule) {
    try {
      await updateAutomaticRule(rule.id, { is_active: !rule.is_active });
      await loadRules();
      onNotice?.("Rule status updated.");
    } catch (err) {
      onNotice?.(err?.message || "Could not toggle rule.");
    }
  }

  async function handleDelete(rule) {
    try {
      await deleteAutomaticRule(rule.id);
      await loadRules();
      onNotice?.("Automatic rule deleted.");
    } catch (err) {
      onNotice?.(err?.message || "Could not delete rule.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            WORKFLOW AUTOMATION
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            Automatic Rules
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
          <Plus size={17} /> New rule
        </button>
      </div>

      {loading ? (
        <LoadingState text="Loading automatic rules…" />
      ) : error ? (
        <ErrorState
          title="Could not load automatic rules"
          error={error}
          onRetry={loadRules}
        />
      ) : rules.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No automatic rules yet"
          text="Create a rule to automatically spawn tasks when others are created or completed."
          actionLabel="Create a rule"
          onAction={() => setModalState({ rule: null })}
        />
      ) : (
        <div className="grid gap-3">
          {rules.map((rule) => {
            const targetTitle =
              typeof rule.task_info === "object" && rule.task_info !== null
                ? rule.task_info.title
                : `BasicTask #${rule.task_info}`;
            const matchedCategory = rule.match_category
              ? categoryMap.get(Number(rule.match_category))
              : null;

            return (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-4 max-sm:flex-col max-sm:items-start"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                      On {rule.trigger_event}
                    </span>

                    {rule.match_title ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                        <Type size={12} /> Title: &quot;{rule.match_title}&quot;
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                        <Tag size={12} /> Category:{" "}
                        {matchedCategory?.name || `#${rule.match_category}`}
                      </span>
                    )}

                    {rule.schedule_delay && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <Clock size={12} /> Delay: {rule.schedule_delay}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Creates task:{" "}
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {targetTitle}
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
                    aria-label="Edit rule"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(rule)}
                    aria-label="Delete rule"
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
        <AutomaticRuleFormModal
          key={modalState.rule?.id || "new-rule"}
          initialRule={modalState.rule}
          categories={categories}
          plans={plans}
          onClose={() => setModalState(null)}
          onSaved={async () => {
            setModalState(null);
            await loadRules();
            onNotice?.("Automatic rule saved.");
          }}
        />
      )}
    </div>
  );
}