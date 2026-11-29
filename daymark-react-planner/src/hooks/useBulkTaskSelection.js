import { useEffect, useState } from "react";
import { deleteTask } from "../api";
import { fmtNum } from "../utils/i18n";

export function useBulkTaskSelection(
  visibleTasks = [],
  { scopeKey = "", onRefresh, setNotice, lang = "fa" } = {}
) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const visibleIdsKey = visibleTasks.map((task) => task.id).join(",");

  useEffect(() => {
    setSelectedIds([]);
  }, [scopeKey]);

  useEffect(() => {
    const idSet = new Set(visibleTasks.map((task) => task.id));
    setSelectedIds((prev) => prev.filter((id) => idSet.has(id)));
  }, [visibleIdsKey]);

  const selectedCount = selectedIds.length;
  const allSelected =
    visibleTasks.length > 0 &&
    visibleTasks.every((task) => selectedIds.includes(task.id));

  function isSelected(taskId) {
    return selectedIds.includes(taskId);
  }

  function toggleTask(taskId) {
    setSelectedIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId]
    );
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleTasks.map((task) => task.id));
    }
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  async function deleteSelected() {
    if (selectedIds.length === 0 || bulkDeleting) return;
    const countToDelete = selectedIds.length;
    const confirmMsg =
      lang === "fa"
        ? `آیا از حذف ${fmtNum(countToDelete, "fa")} کار انتخاب‌شده مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
        : `Delete ${countToDelete} selected ${
            countToDelete === 1 ? "task" : "tasks"
          }? This cannot be undone.`;
    const confirmed = window.confirm(confirmMsg);
    if (!confirmed) return;

    setBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        selectedIds.map((id) => deleteTask(id))
      );
      const failedCount = results.filter((r) => r.status === "rejected").length;
      const succeededCount = results.length - failedCount;

      setSelectedIds([]);

      if (failedCount === 0) {
        setNotice?.(
          lang === "fa"
            ? succeededCount === 1
              ? "کار حذف شد."
              : `${fmtNum(succeededCount, "fa")} کار حذف شدند.`
            : succeededCount === 1
            ? "Task deleted."
            : `${succeededCount} tasks deleted.`
        );
      } else if (succeededCount > 0) {
        setNotice?.(
          lang === "fa"
            ? `${fmtNum(succeededCount, "fa")} کار حذف شد، اما حذف ${fmtNum(
                failedCount,
                "fa"
              )} مورد ناموفق بود.`
            : `Deleted ${succeededCount} ${
                succeededCount === 1 ? "task" : "tasks"
              }, but ${failedCount} failed.`
        );
      } else {
        setNotice?.(
          lang === "fa"
            ? "حذف کارهای انتخاب‌شده انجام نشد."
            : "Could not delete selected tasks."
        );
      }

      if (onRefresh) {
        await onRefresh();
      }
    } finally {
      setBulkDeleting(false);
    }
  }

  return {
    selectedIds,
    selectedCount,
    allSelected,
    bulkDeleting,
    isSelected,
    toggleTask,
    toggleAll,
    clearSelection,
    deleteSelected,
  };
}
