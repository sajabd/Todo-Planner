import { useEffect, useState } from "react";

export function useBulkItemSelection(
  visibleItems = [],
  {
    scopeKey = "",
    onRefresh,
    setNotice,
    lang = "fa",
    deleteItem,
    getConfirmMessage,
    getSuccessMessage,
    getPartialMessage,
    getFailureMessage,
  } = {}
) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const visibleIdsKey = visibleItems.map((item) => item.id).join(",");

  useEffect(() => {
    setSelectedIds([]);
  }, [scopeKey]);

  useEffect(() => {
    const idSet = new Set(visibleItems.map((item) => item.id));
    setSelectedIds((prev) => prev.filter((id) => idSet.has(id)));
  }, [visibleIdsKey]);

  const selectedCount = selectedIds.length;
  const allSelected =
    visibleItems.length > 0 &&
    visibleItems.every((item) => selectedIds.includes(item.id));

  function isSelected(itemId) {
    return selectedIds.includes(itemId);
  }

  function toggleItem(itemId) {
    setSelectedIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleItems.map((item) => item.id));
    }
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  async function deleteSelected() {
    if (selectedIds.length === 0 || bulkDeleting || !deleteItem) return;
    const countToDelete = selectedIds.length;
    const confirmed = window.confirm(
      getConfirmMessage
        ? getConfirmMessage(countToDelete, lang)
        : lang === "fa"
        ? `آیا از حذف ${countToDelete} مورد انتخاب‌شده مطمئن هستید؟`
        : `Delete ${countToDelete} selected items?`
    );
    if (!confirmed) return;

    setBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        selectedIds.map((id) => deleteItem(id))
      );
      const failedCount = results.filter((r) => r.status === "rejected").length;
      const succeededCount = results.length - failedCount;

      setSelectedIds([]);

      if (failedCount === 0) {
        setNotice?.(
          getSuccessMessage
            ? getSuccessMessage(succeededCount, lang)
            : lang === "fa"
            ? `${succeededCount} مورد حذف شد.`
            : `${succeededCount} items deleted.`
        );
      } else if (succeededCount > 0) {
        setNotice?.(
          getPartialMessage
            ? getPartialMessage(succeededCount, failedCount, lang)
            : lang === "fa"
            ? `${succeededCount} مورد حذف شد، اما حذف ${failedCount} مورد ناموفق بود.`
            : `Deleted ${succeededCount} items, but ${failedCount} failed.`
        );
      } else {
        setNotice?.(
          getFailureMessage
            ? getFailureMessage(lang)
            : lang === "fa"
            ? "حذف موارد انتخاب‌شده انجام نشد."
            : "Could not delete selected items."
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
    toggleItem,
    toggleAll,
    clearSelection,
    deleteSelected,
  };
}
