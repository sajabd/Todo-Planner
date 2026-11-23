import React from "react";
import { CheckSquare, Square, Trash2, X } from "lucide-react";

export default function BulkDeleteToolbar({
  selectedCount,
  allSelected,
  bulkDeleting,
  onToggleAll,
  onDeleteSelected,
  onClear,
}) {
  if (!selectedCount) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/80 dark:bg-indigo-950/40 px-3.5 py-2.5 text-[11px]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleAll}
          disabled={bulkDeleting}
          className="inline-flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 disabled:opacity-60 transition"
        >
          {allSelected ? <CheckSquare size={15} /> : <Square size={15} />}
          <span>{allSelected ? "Deselect all" : "Select all"}</span>
        </button>

        <span className="font-medium text-slate-600 dark:text-slate-300">
          {selectedCount} {selectedCount === 1 ? "task" : "tasks"} selected
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDeleteSelected}
          disabled={bulkDeleting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 transition"
        >
          <Trash2 size={14} />
          <span>{bulkDeleting ? "Deleting..." : "Delete selected"}</span>
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={bulkDeleting}
          aria-label="Clear selection"
          title="Clear selection"
          className="inline-grid h-7 w-7 place-items-center rounded-lg text-slate-500 hover:bg-white/80 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white disabled:opacity-60 transition"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
