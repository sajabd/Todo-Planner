import React, { useMemo, useState } from "react";
import { CheckSquare, Plus, Tag, CalendarCheck2 } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import TaskCard from "./TaskCard";
import BulkDeleteToolbar from "./BulkDeleteToolbar";
import { useBulkTaskSelection } from "../../hooks";
import { today } from "../../utils/constants";
import { fmtNum, getTranslations } from "../../utils/i18n";

function toLocalDayKey(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeTaskCategoryIds(rawCategory) {
  if (!Array.isArray(rawCategory)) {
    if (rawCategory == null || rawCategory === "") return [];
    const num = Number(
      typeof rawCategory === "object" ? rawCategory.id : rawCategory
    );
    return Number.isFinite(num) ? [num] : [];
  }
  return rawCategory
    .map((item) => (typeof item === "object" && item !== null ? item.id : item))
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

export default function TasksView({
  tasks,
  categories,
  plans,
  loading,
  error,
  actions,
  onRetry,
  onNotice,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [onlyToday, setOnlyToday] = useState(false);

  const todayKey = useMemo(() => toLocalDayKey(today), []);

  const visibleTasks = useMemo(() => {
    return tasks.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;

      if (categoryFilter !== "all") {
        const catIds = normalizeTaskCategoryIds(item.task_info?.category);
        if (categoryFilter === "none" && catIds.length > 0) return false;
        if (
          categoryFilter !== "none" &&
          !catIds.includes(Number(categoryFilter))
        )
          return false;
      }

      if (onlyToday) {
        const startKey = toLocalDayKey(item.start_time);
        const endKey = toLocalDayKey(item.end_time);
        if (startKey && endKey) {
          if (!(todayKey >= startKey && todayKey <= endKey)) return false;
        } else if (startKey !== todayKey && endKey !== todayKey) {
          return false;
        }
      }

      return true;
    });
  }, [tasks, statusFilter, categoryFilter, onlyToday, todayKey]);

  const {
    selectedCount,
    allSelected,
    bulkDeleting,
    isSelected,
    toggleTask,
    toggleAll,
    clearSelection,
    deleteSelected,
  } = useBulkTaskSelection(visibleTasks, {
    scopeKey: `${statusFilter}|${categoryFilter}|${onlyToday}`,
    onRefresh: onRetry,
    setNotice: onNotice,
    lang,
  });

  const completedCount = tasks.filter((item) => item.status === "completed")
    .length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            {t.dayToDayAction}
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            {t.tasksTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.tasksSub(
              fmtNum(tasks.length, lang),
              fmtNum(completedCount, lang)
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 max-md:self-stretch">
          <button
            type="button"
            onClick={actions.categories}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3.5 py-2.5 text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Tag size={15} /> {t.categories}
          </button>
          <button
            type="button"
            onClick={actions.add}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition"
          >
            <Plus size={17} /> {t.newTask}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-1">
            {[
              { id: "all", label: t.all },
              { id: "planned", label: t.planned },
              { id: "completed", label: t.completed },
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

          <button
            type="button"
            onClick={() => setOnlyToday((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
              onlyToday
                ? "border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <CalendarCheck2 size={15} />
            <span>{t.todayTasks}</span>
          </button>
        </div>

        {categories.length > 0 && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] px-3 py-2 text-[11px] text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="all">{t.allCategories}</option>
            <option value="none">{t.uncategorized}</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <LoadingState text={t.gatheringTasks} lang={lang} />
      ) : error ? (
        <ErrorState
          title={t.loadTasksError}
          error={error}
          onRetry={onRetry}
          lang={lang}
        />
      ) : !visibleTasks.length ? (
        <EmptyState
          icon={CheckSquare}
          title={
            tasks.length || onlyToday
              ? t.noTasksFilterTitle
              : t.noTasksEmptyTitle
          }
          text={
            tasks.length || onlyToday ? t.noTasksFilterText : t.noTasksEmptyText
          }
          actionLabel={!tasks.length ? t.addTask : undefined}
          onAction={!tasks.length ? actions.add : undefined}
          lang={lang}
        />
      ) : (
        <div className="grid gap-2.5">
          <BulkDeleteToolbar
            selectedCount={selectedCount}
            allSelected={allSelected}
            bulkDeleting={bulkDeleting}
            onToggleAll={toggleAll}
            onDeleteSelected={deleteSelected}
            onClear={clearSelection}
            lang={lang}
          />

          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              categories={categories}
              plans={plans}
              selectable
              selected={isSelected(task.id)}
              onSelectToggle={toggleTask}
              onToggle={actions.toggle}
              onEdit={actions.edit}
              onDelete={actions.remove}
              lang={lang}
            />
          ))}
        </div>
      )}
    </div>
  );
}
