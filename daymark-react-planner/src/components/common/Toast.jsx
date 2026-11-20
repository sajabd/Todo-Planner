import React from "react";
import { X } from "lucide-react";

export default function Toast({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="fixed top-20 right-6 z-50 flex max-w-[min(420px,calc(100vw-30px))] items-center gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] py-2.5 pr-3 pl-4 text-xs font-medium text-slate-800 dark:text-slate-100 shadow-lg">
      <span>{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="inline-grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
        aria-label="Dismiss notification"
      >
        <X size={15} />
      </button>
    </div>
  );
}
