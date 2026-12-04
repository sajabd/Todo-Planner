import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock3,
  MoreHorizontal,
  Pencil,
  Repeat,
  Square,
  Timer,
  Trash2,
} from "lucide-react";
import {
  fmtDateTime,
  formatDateTimeRange,
  formatDurationLabel,
  isTaskOverdue,
} from "../../utils/dateUtils";
import { getTranslations } from "../../utils/i18n";
import { normalizePlanIds } from "../common/PlanSearchSelect";
import { useFocusActions } from "./FocusModeProvider";

export default function TaskCard({
  task,
  categories,
  plans,
  selectable = false,
  selected = false,
  onSelectToggle,
  onToggle,
  onEdit,
  onDelete,
  lang = "fa",
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = getTranslations(lang);
  const { openForTask } = useFocusActions();
  const overdue = isTaskOverdue(task);
  const isRTL = lang === "fa";

  const rawCategories = Array.isArray(task.task_info?.category)
    ? task.task_info.category
    : [];
  const taskCategoryIds = rawCategories.map((item) =>
    typeof item === "object" && item !== null ? Number(item.id) : Number(item),
  );
  const taskCategories = categories.filter((c) =>
    taskCategoryIds.includes(Number(c.id)),
  );

  const taskPlanIds = normalizePlanIds(task.task_info?.plan);
  const taskPlans = plans.filter((p) => taskPlanIds.includes(Number(p.id)));
  const isCompleted = task.status === "completed";
  const timeRange = formatDateTimeRange(task.start_time, task.end_time, lang);
  const isPeriodic = Boolean(task.occurrence_date || task.periodic_rule);

  return (
    <article
      className={`flex items-start gap-3 rounded-xl border p-3.5 transition hover:-translate-y-0.5 ${
        selected
          ? "bg-white dark:bg-[#1e2130] border-indigo-400 dark:border-indigo-500 ring-1 ring-indigo-500/30"
          : overdue
            ? "bg-amber-50/50 dark:bg-amber-950/20 border-dashed border-amber-400/80 dark:border-amber-500/50 border-s-4 border-s-amber-500"
            : "bg-white dark:bg-[#1e2130] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
      } ${isCompleted ? "opacity-75" : ""}`}
    >
      {selectable && (
        <button
          type="button"
          onClick={() => onSelectToggle?.(task.id)}
          aria-label={selected ? "Deselect task" : "Select task"}
          title={selected ? "Deselect task" : "Select task"}
          className={`mt-0.5 shrink-0 rounded-md transition ${
            selected
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
          }`}
        >
          {selected ? <CheckSquare size={19} /> : <Square size={19} />}
        </button>
      )}

      <button
        type="button"
        title={isCompleted ? t.planned : t.completed}
        onClick={() => onToggle(task)}
        aria-label="Toggle task status"
        className={`mt-0.5 shrink-0 ${
          isCompleted
            ? "text-emerald-500"
            : "text-indigo-600 dark:text-indigo-400"
        }`}
      >
        {isCompleted ? <CheckCircle2 size={20} /> : <Circle size={20} />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={`text-xs font-bold leading-snug break-words ${
              isCompleted
                ? "line-through text-slate-500 dark:text-slate-400"
                : "text-slate-800 dark:text-slate-100"
            }`}
          >
            {task.task_info?.title}
          </h3>

          {isPeriodic && (
            <span className="inline-flex items-center gap-1 rounded bg-purple-50 dark:bg-purple-950/50 px-2 py-0.5 text-[9px] font-bold text-purple-600 dark:text-purple-300">
              <Repeat size={10} />
              {isRTL ? "دوره‌ای" : "Periodic"}
            </span>
          )}

          {taskCategories.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center rounded px-2 py-0.5 text-[9px] font-bold"
              style={{
                background: cat.color ? `${cat.color}22` : "#efedff",
                color: cat.color || "#6558d9",
              }}
            >
              {cat.name}
            </span>
          ))}

          {taskPlans.map((plan) => (
            <span
              key={plan.id}
              className="inline-flex items-center rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[9px] font-bold text-slate-600 dark:text-slate-300"
            >
              {plan.title}
            </span>
          ))}

          {overdue && (
            <span className="inline-flex items-center gap-1 rounded border border-amber-300 dark:border-amber-700/70 bg-amber-100/90 dark:bg-amber-950/80 px-2 py-0.5 text-[9px] font-bold text-amber-800 dark:text-amber-300">
              <AlertTriangle size={11} />
              {lang === "fa" ? "عقب‌افتاده" : "Overdue"}
            </span>
          )}
        </div>

        {task.task_info?.description && (
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 break-words">
            {task.task_info.description}
          </p>
        )}

        {(timeRange || isCompleted || task.actual_duration) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
            {timeRange && (
              <span
                className={`inline-flex items-center gap-1.5 ${
                  overdue
                    ? "font-bold text-amber-700 dark:text-amber-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Clock3 size={13} />
                {timeRange}
              </span>
            )}
            {isCompleted && task.completed_at && (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Check size={13} />
                {t.doneAt} {fmtDateTime(task.completed_at, lang)}
              </span>
            )}
            {task.actual_duration && (
              <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                <Clock3 size={13} />
                {t.actualDuration}:{" "}
                {formatDurationLabel(task.actual_duration, lang)}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="ms-1 flex items-center gap-0.5 text-slate-400">
        <button
          type="button"
          title={t.focusMode}
          aria-label={t.focusMode}
          onClick={() => openForTask(task)}
          className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 transition"
        >
          <Timer size={15} />
        </button>

        <button
          type="button"
          title={t.editTaskAction}
          onClick={() => onEdit(task)}
          className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
        >
          <Pencil size={15} />
        </button>

        <div className="relative">
          <button
            type="button"
            title="More actions"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
          >
            <MoreHorizontal size={17} />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-20 cursor-default bg-transparent"
              />
              <div
                className={`absolute top-9 ${
                  isRTL ? "left-0" : "right-0"
                } z-30 w-36 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-1 shadow-xl`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(task);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Pencil size={14} /> {t.editTaskAction}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openForTask(task);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Timer size={14} /> {t.focusMode}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(task);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-[11px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                >
                  <Trash2 size={14} /> {t.deleteTaskAction}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
