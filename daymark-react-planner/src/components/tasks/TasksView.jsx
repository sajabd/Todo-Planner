import React, { useMemo, useState } from "react";
import { CheckSquare, Plus, Tag } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import TaskCard from "./TaskCard";

export default function TasksView({
  tasks,
  categories,
  plans,
  loading,
  error,
  actions,
  onRetry,
}) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (categoryFilter !== "all") {
        if (categoryFilter === "none" && t.task_info?.category != null)
          return false;
        if (
          categoryFilter !== "none" &&
          String(t.task_info?.category) !== categoryFilter
        )
          return false;
      }
      return true;
    });
  }, [tasks, statusFilter, categoryFilter]);

  const completedCount = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            DAY-TO-DAY ACTION
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            Tasks
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tasks.length} {tasks.length === 1 ? "task" : "tasks"} ·{" "}
            {completedCount} completed
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 max-md:self-stretch">
          <button
            type="button"
            onClick={actions.categories}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3.5 py-2.5 text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Tag size={15} /> Categories
          </button>
          <button
            type="button"
            onClick={actions.add}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition"
          >
            <Plus size={17} /> New task
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-1">
          {[
            { id: "all", label: "All" },
            { id: "planned", label: "Planned" },
            { id: "completed", label: "Completed" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-[11px] transition ${
                statusFilter === f.id
                  ? "bg-indigo-50 dark:bg-indigo-950/60 font-bold text-indigo-600 dark:text-indigo-300"
                  : "font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {categories.length > 0 && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] px-3 py-2 text-[11px] text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="all">All categories</option>
            <option value="none">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <LoadingState text="Gathering your tasks…" />
      ) : error ? (
        <ErrorState
          title="We couldn't load these tasks"
          error={error}
          onRetry={onRetry}
        />
      ) : !visibleTasks.length ? (
        <EmptyState
          icon={CheckSquare}
          title={
            tasks.length
              ? "No tasks match your filters"
              : "No tasks here yet"
          }
          text={
            tasks.length
              ? "Try clearing your filters to see all tasks."
              : "Add a task to turn an intention into an action."
          }
          actionLabel={!tasks.length ? "Add a task" : undefined}
          onAction={!tasks.length ? actions.add : undefined}
        />
      ) : (
        <div className="grid gap-2.5">
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              categories={categories}
              plans={plans}
              onToggle={actions.toggle}
              onEdit={actions.edit}
              onDelete={actions.remove}
            />
          ))}
        </div>
      )}
    </div>
  );
}
