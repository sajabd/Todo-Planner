import { deletePlan } from "../api";
import { fmtNum } from "../utils/i18n";
import { useBulkItemSelection } from "./useBulkItemSelection";

export function useBulkPlanSelection(
  visiblePlans = [],
  { scopeKey = "", onRefresh, setNotice, lang = "fa" } = {}
) {
  return useBulkItemSelection(visiblePlans, {
    scopeKey,
    onRefresh,
    setNotice,
    lang,
    deleteItem: deletePlan,
    getConfirmMessage: (count, currentLang) =>
      currentLang === "fa"
        ? `آیا از حذف ${fmtNum(
            count,
            "fa"
          )} برنامه انتخاب‌شده مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
        : `Delete ${count} selected ${
            count === 1 ? "plan" : "plans"
          }? This cannot be undone.`,
    getSuccessMessage: (succeeded, currentLang) =>
      currentLang === "fa"
        ? succeeded === 1
          ? "برنامه حذف شد."
          : `${fmtNum(succeeded, "fa")} برنامه حذف شدند.`
        : succeeded === 1
        ? "Plan deleted."
        : `${succeeded} plans deleted.`,
    getPartialMessage: (succeeded, failed, currentLang) =>
      currentLang === "fa"
        ? `${fmtNum(succeeded, "fa")} برنامه حذف شد، اما حذف ${fmtNum(
            failed,
            "fa"
          )} مورد ناموفق بود.`
        : `Deleted ${succeeded} ${
            succeeded === 1 ? "plan" : "plans"
          }, but ${failed} failed.`,
    getFailureMessage: (currentLang) =>
      currentLang === "fa"
        ? "حذف برنامه‌های انتخاب‌شده انجام نشد."
        : "Could not delete selected plans.",
  });
}
