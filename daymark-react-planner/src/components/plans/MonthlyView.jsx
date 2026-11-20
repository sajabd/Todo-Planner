import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { currentYear, monthNames, today } from "../../utils/constants";
import PlanCollection from "./PlanCollection";

export default function MonthlyView({
  plans,
  year,
  setYear,
  selectedMonth,
  setSelectedMonth,
  loading,
  error,
  actions,
  onRetry,
}) {
  const monthPlans =
    selectedMonth == null
      ? []
      : plans.filter(
          (p) =>
            p.plan_type === "monthly" &&
            Number((p.start_date || `${year}-01`).slice(0, 4)) === year &&
            Number((p.start_date || `${year}-01`).slice(5, 7)) === selectedMonth
        );

  const counts = useMemo(() => {
    const result = {};
    for (let m = 1; m <= 12; m++) {
      result[m] = plans.filter(
        (p) =>
          p.plan_type === "monthly" &&
          Number((p.start_date || "").slice(0, 4)) === year &&
          Number((p.start_date || "").slice(5, 7)) === m
      ).length;
    }
    return result;
  }, [plans, year]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            THE YEAR IN VIEW
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            Monthly plans
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Give each month its own focus.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            actions.add("monthly", year, selectedMonth || today.getMonth() + 1)
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 max-md:self-stretch transition"
        >
          <Plus size={17} /> New monthly plan
        </button>
      </div>

      <div className="flex items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setYear(year - 1);
            setSelectedMonth(null);
          }}
          className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
        >
          <ChevronLeft size={18} />
        </button>
        <strong className="min-w-[55px] text-center font-display text-base font-bold">
          {year}
        </strong>
        <button
          type="button"
          onClick={() => {
            setYear(year + 1);
            setSelectedMonth(null);
          }}
          className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
        >
          <ChevronRight size={18} />
        </button>
        <button
          type="button"
          onClick={() => {
            setYear(currentYear);
            setSelectedMonth(null);
          }}
          className="ml-2.5 text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Current year
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-3 max-md:grid-cols-2">
        {monthNames.map((month, i) => {
          const number = i + 1;
          const active = selectedMonth === number;
          const count = counts[number] || 0;
          return (
            <button
              key={month}
              type="button"
              onClick={() => setSelectedMonth(active ? null : number)}
              className={`relative flex min-h-[130px] flex-col items-start gap-2 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 ${
                active
                  ? "border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 ring-2 ring-indigo-500/15"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] hover:border-indigo-400/50"
              }`}
            >
              <span className="font-display text-[10px] font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
                {String(number).padStart(2, "0")}
              </span>
              <strong className="font-display text-base font-bold tracking-tight">
                {month}
              </strong>
              <span className="mt-auto flex w-full items-center justify-between text-[10px] text-slate-400">
                <span>
                  {count} {count === 1 ? "plan" : "plans"}
                </span>
                <ChevronRight size={15} />
              </span>
              {count > 0 && (
                <span className="absolute top-4 right-4 h-1.5 w-1.5 rounded-full bg-emerald-500" />
              )}
            </button>
          );
        })}
      </div>

      {selectedMonth != null && (
        <section className="grid gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
                MONTHLY FOCUS
              </span>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight">
                {monthNames[selectedMonth - 1]} {year}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => actions.add("monthly", year, selectedMonth)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3.5 py-2 text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <Plus size={16} /> Add plan
            </button>
          </div>

          <PlanCollection
            plans={monthPlans}
            loading={loading}
            error={error}
            onRetry={onRetry}
            onAdd={() => actions.add("monthly", year, selectedMonth)}
            onEdit={actions.edit}
            onDelete={actions.remove}
            onToggle={actions.toggle}
            onAttachments={actions.attachments}
            emptyTitle={`No plans for ${monthNames[selectedMonth - 1]} yet`}
          />
        </section>
      )}
    </div>
  );
}
