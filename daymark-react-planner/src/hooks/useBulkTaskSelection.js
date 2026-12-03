import { deleteTask } from "../api";
import { fmtNum } from "../utils/i18n";
import { useBulkItemSelection } from "./useBulkItemSelection";

export function useBulkTaskSelection(
  visibleTasks = [],
  { scopeKey = "", onRefresh, setNotice, lang = "fa" } = {}
) {
  const result = useBulkItemSelection(visibleTasks, {
    scopeKey,
    onRefresh,
    setNotice,
    lang,
    deleteItem: deleteTask,
    getConfirmMessage: (count, currentLang) =>
      currentLang === "fa"
        ? `آیا از حذف ${fmtNum(count, "fa")} کار انتخاب‌شده مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
        : `Delete ${count} selected ${
            count === 1 ? "task" : "tasks"
          }? This cannot be undone.`,
    getSuccessMessage: (succeeded, currentLang) =>
      currentLang === "fa"
        ? succeeded === 1
          ? "کار حذف شد."
          : `${fmtNum(succeeded, "fa")} کار حذف شدند.`
        : succeeded === 1
        ? "Task deleted."
        : `${succeeded} tasks deleted.`,
    getPartialMessage: (succeeded, failed, currentLang) =>
      currentLang === "fa"
        ? `${fmtNum(succeeded, "fa")} کار حذف شد، اما حذف ${fmtNum(
            failed,
            "fa"
          )} مورد ناموفق بود.`
        : `Deleted ${succeeded} ${
            succeeded === 1 ? "task" : "tasks"
          }, but ${failed} failed.`,
    getFailureMessage: (currentLang) =>
      currentLang === "fa"
        ? "حذف کارهای انتخاب‌شده انجام نشد."
        : "Could not delete selected tasks.",
  });

  return {
    ...result,
    toggleTask: result.toggleItem,
  };
}
