import React, { useMemo } from "react";
import { CalendarDays, CheckSquare, Plus } from "lucide-react";
import Modal from "../common/Modal";
import TaskCard from "../tasks/TaskCard";
import BulkDeleteToolbar from "../tasks/BulkDeleteToolbar";
import { useBulkTaskSelection } from "../../hooks";

function toLocalDayKey(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDayHeading(dateObj) {
  if (!dateObj) return "";
  return dateObj.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DayTasksModal({
  date,
  tasks = [],
  categories = [],
  plans = [],
  onClose,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onAddTaskForDay,
  onRefreshTasks,
  onNotice,
}) {
  const dayKey = useMemo(() => toLocalDayKey(date), [date]);

  const dayTasks = useMemo(() => {
    if (!dayKey) return [];
    return tasks.filter((task) => {
      const startKey = toLocalDayKey(task.start_time);
      const endKey = toLocalDayKey(task.end_time);
      if (startKey && endKey) {
        return dayKey >= startKey && dayKey <= endKey;
      }
      return startKey === dayKey || endKey === dayKey;
    });
  }, [tasks, dayKey]);

  const {
    selectedCount,
    allSelected,
    bulkDeleting,
    isSelected,
    toggleTask,
    toggleAll,
    clearSelection,
    deleteSelected,
  } = useBulkTaskSelection(dayTasks, {
    scopeKey: dayKey,
    onRefresh: onRefreshTasks,
    setNotice: onNotice,
  });

  const completedCount = dayTasks.filter((t) => t.status === "completed").length;

  return (
    <Modal
      title={formatDayHeading(date)}
      subtitle={`${dayTasks.length} ${dayTasks.length === 1 ? "task" : "tasks"} · ${completedCount} completed`}
      onClose={onClose}
      wide
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <CalendarDays size={15} />
            <span>Scheduled tasks for this day</span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              if (onAddTaskForDay) {
                onAddTaskForDay(date);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-indigo-700 transition"
          >
            <Plus size={15} /> Add task
          </button>
        </div>

        <BulkDeleteToolbar
          selectedCount={selectedCount}
          allSelected={allSelected}
          bulkDeleting={bulkDeleting}
          onToggleAll={toggleAll}
          onDeleteSelected={deleteSelected}
          onClear={clearSelection}
        />

        {dayTasks.length === 0 ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-slate-400">
            <CheckSquare size={24} />
            <strong className="text-xs text-slate-700 dark:text-slate-200">
              No tasks scheduled on this day
            </strong>
            <span className="text-[11px]">
              Tasks with a start or end time on this date will appear here.
            </span>
          </div>
        ) : (
          <div className="grid max-h-[60vh] gap-2.5 overflow-y-auto pr-1">
            {dayTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                categories={categories}
                plans={plans}
                selectable
                selected={isSelected(task.id)}
                onSelectToggle={toggleTask}
                onToggle={onToggleTask}
                onEdit={(t) => {
                  onClose();
                  onEditTask(t);
                }}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
