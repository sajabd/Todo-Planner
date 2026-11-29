import React from "react";
import { AlertCircle, Plus } from "lucide-react";
import { getTranslations } from "../../utils/i18n";

export function LoadingState({ text, lang = "fa" }) {
  const t = getTranslations(lang);
  return (
    <div className="flex min-h-[120px] items-center justify-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600 dark:border-slate-700 dark:border-t-indigo-400" />
      <span>{text || t.gatheringTasks}</span>
    </div>
  );
}

export function ErrorState({ title, error, onRetry, lang = "fa" }) {
  const t = getTranslations(lang);
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 px-4 py-8 text-center">
      <AlertCircle className="text-rose-500" size={24} />
      <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
        {title}
      </strong>
      <p className="max-w-xs text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {error}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3.5 py-2 text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          {t.tryAgain}
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  actionLabel,
  onAction,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 px-4 py-8 text-center">
      {Icon && (
        <span className="mb-1 grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
          <Icon size={24} />
        </span>
      )}
      <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
        {title}
      </strong>
      <p className="max-w-xs text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {text}
      </p>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3.5 py-2 text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <Plus size={15} /> {actionLabel || t.addPlan}
        </button>
      )}
    </div>
  );
}
