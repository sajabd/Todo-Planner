import React, { useMemo } from "react";
import { CheckSquare, ListChecks, Plus } from "lucide-react";
import { fmtNum, getTranslations } from "../../utils/i18n";
import Modal from "../common/Modal";
import TaskCard from "../tasks/TaskCard";
import BulkDeleteToolbar from "../tasks/BulkDeleteToolbar";
import { useBulkTaskSelection } from "../../hooks";

function taskPlanId(task) {
  const raw = task?.task_info?.plan;
  if (raw === null || raw === undefined || raw === "") return null;
  return typeof raw === "object" ? Number(raw.id) : Number(raw);
}

export default function PlanTasksModal({
  plan,
  tasks = [],
  categories = [],
  plans = [],
  onClose,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onAddTask,
  onRefreshTasks,
  onNotice,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  const planId = Number(plan.id);

  const planTasks = useMemo(
    () => tasks.filter((task) => taskPlanId(task) === planId),
    [tasks, planId]
  );

  const {
    selectedCount,
    allSelected,
    bulkDeleting,
    isSelected,
    toggleTask,
    toggleAll,
    clearSelection,
    deleteSelected,
  } = useBulkTaskSelection(planTasks, {
    scopeKey: `plan-${planId}`,
    onRefresh: onRefreshTasks,
    setNotice: onNotice,
    lang,
  });

  const completedCount = planTasks.filter(
    (item) => item.status === "completed"
  ).length;

  return (
    <Modal
      title={plan.title}
      subtitle={t.tasksSub(
        fmtNum(planTasks.length, lang),
        fmtNum(completedCount, lang)
      )}
      onClose={onClose}
      wide
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <ListChecks size={15} />
            <span>{t.scheduledTasksPlan}</span>
          </div>

          {onAddTask && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddTask(plan);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-indigo-700 transition"
            >
              <Plus size={15} /> {t.addTaskToPlan}
            </button>
          )}
        </div>

        <BulkDeleteToolbar
          selectedCount={selectedCount}
          allSelected={allSelected}
          bulkDeleting={bulkDeleting}
          onToggleAll={toggleAll}
          onDeleteSelected={deleteSelected}
          onClear={clearSelection}
          lang={lang}
        />

        {planTasks.length === 0 ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-slate-400">
            <CheckSquare size={24} />
            <strong className="text-xs text-slate-700 dark:text-slate-200">
              {t.noPlanTasksTitle}
            </strong>
            <span className="text-[11px]">{t.noPlanTasksText}</span>
          </div>
        ) : (
          <div className="grid max-h-[60vh] gap-2.5 overflow-y-auto pe-1">
            {planTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                categories={categories}
                plans={plans}
                selectable
                selected={isSelected(task.id)}
                onSelectToggle={toggleTask}
                onToggle={onToggleTask}
                onEdit={(item) => {
                  onClose();
                  onEditTask(item);
                }}
                onDelete={onDeleteTask}
                lang={lang}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
