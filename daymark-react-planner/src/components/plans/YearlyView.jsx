import React, { useMemo } from "react";
import { CalendarDays, ChevronDown, Plus } from "lucide-react";
import { currentYear } from "../../utils/constants";
import PlanCollection from "./PlanCollection";

export default function YearlyView({
  plans,
  years,
  openYear,
  setOpenYear,
  loading,
  error,
  actions,
  onRetry,
}) {
  const yearsToShow = useMemo(() => {
    const set = new Set([currentYear, currentYear - 1, currentYear + 1, ...years]);
    return [...set].sort((a, b) => b - a);
  }, [years]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            LONG-TERM VISION
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            Yearly plans
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Big-picture goals, one year at a time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => actions.add("yearly", currentYear)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 max-md:self-stretch transition"
        >
          <Plus size={17} /> New yearly plan
        </button>
      </div>

      <div className="grid gap-3">
        {yearsToShow.map((year) => {
          const isOpen = openYear === year;
          const items = plans.filter(
            (p) =>
              p.plan_type === "yearly" &&
              Number((p.start_date || `${year}`).slice(0, 4)) === year
          );
          const completedCount = items.filter(
            (p) => p.status === "completed"
          ).length;
          const progress = items.length
            ? (completedCount / items.length) * 100
            : 0;

          return (
            <section
              key={year}
              className={`overflow-hidden rounded-2xl border bg-white dark:bg-[#1e2130] transition ${
                isOpen
                  ? "border-indigo-500/40 shadow-md shadow-indigo-500/5"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenYear(isOpen ? null : year)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-3.5 px-5 py-4 text-left"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                  <CalendarDays size={20} />
                </span>
                <span className="grid min-w-[100px] gap-1">
                  <strong className="font-display text-base font-bold">
                    {year}
                  </strong>
                  <small className="text-[10px] text-slate-400">
                    {items.length} {items.length === 1 ? "plan" : "plans"} ·{" "}
                    {completedCount} completed
                  </small>
                </span>
                <span className="ml-auto h-1.5 w-24 max-xs:hidden overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <span
                    className="block h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </span>
                <ChevronDown
                  size={19}
                  className={`text-slate-400 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-slate-200 dark:border-slate-800 px-5 pt-4 pb-4">
                  <PlanCollection
                    plans={items}
                    loading={loading}
                    error={error}
                    onRetry={onRetry}
                    onAdd={() => actions.add("yearly", year)}
                    onEdit={actions.edit}
                    onDelete={actions.remove}
                    onToggle={actions.toggle}
                    onAttachments={actions.attachments}
                    emptyTitle={`Your ${year} is a blank canvas`}
                    emptyText="Add a yearly goal to get started."
                  />
                  <button
                    type="button"
                    onClick={() => actions.add("yearly", year)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-3 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30 transition"
                  >
                    <Plus size={16} /> Add a plan for {year}
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
