import React, { useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Circle,
  ListChecks,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Square,
  Trash2,
} from "lucide-react";
import { priorityMeta } from "../../utils/constants";
import { formatRange, isPlanOverdue } from "../../utils/dateUtils";
import { fmtNum, getTranslations } from "../../utils/i18n";

export default function PlanCard({
  plan,
  selectable = false,
  selected = false,
  onSelectToggle,
  onOpen,
  onToggle,
  onEdit,
  onDelete,
  onAttachments,
  lang = "fa",
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const meta = priorityMeta[plan.priority] || priorityMeta.low;
  const isCompleted = plan.status === "completed";
  const t = getTranslations(lang);
  const overdue = isPlanOverdue(plan);
  const isRTL = lang === "fa";

  const priorityText = isRTL
    ? plan.priority === "high"
      ? t.high
      : plan.priority === "medium"
        ? t.medium
        : t.low
    : plan.priority;

  return (
    <article
      role="button"
      tabIndex={0}
      title={t.viewPlanTasks}
      onClick={() => onOpen?.(plan)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen?.(plan);
        }
      }}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
        selected ? "ring-1 ring-indigo-500/30" : ""
      } ${
        overdue
          ? "border-dashed border-amber-400/80 dark:border-amber-500/50 border-s-4 border-s-amber-500"
          : "border-transparent hover:border-slate-300 dark:hover:border-slate-700"
      } ${meta.cardClass} ${isCompleted ? "opacity-75" : ""}`}
    >
      {selectable && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectToggle?.(plan.id);
          }}
          aria-label={selected ? "Deselect plan" : "Select plan"}
          title={selected ? "Deselect plan" : "Select plan"}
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
        onClick={(e) => {
          e.stopPropagation();
          onToggle(plan);
        }}
        aria-label="Toggle plan status"
        className={`mt-0.5 shrink-0 ${
          isCompleted ? "text-emerald-500" : meta.iconColor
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
            {plan.title}
          </h3>
          <span
            className={`inline-flex items-center rounded px-2 py-0.5 text-[9px] font-bold capitalize ${meta.badgeClass}`}
          >
            {priorityText}
          </span>
          {overdue && (
            <span className="inline-flex items-center gap-1 rounded border border-amber-300 dark:border-amber-700/70 bg-amber-100/90 dark:bg-amber-950/80 px-2 py-0.5 text-[9px] font-bold text-amber-800 dark:text-amber-300">
              <AlertTriangle size={11} />
              {isRTL ? "عقب‌افتاده" : "Overdue"}
            </span>
          )}
        </div>

        {plan.description && (
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 break-words">
            {plan.description}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
          <span
            className={`inline-flex items-center gap-1.5 ${
              overdue
                ? "font-bold text-amber-700 dark:text-amber-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <CalendarDays size={13} />
            {formatRange(plan.start_date, plan.end_date, lang)}
          </span>
          {plan.attachments?.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip size={13} />
              {fmtNum(plan.attachments.length, lang)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-bold text-indigo-600 dark:text-indigo-400">
            <ListChecks size={13} />
            {t.viewPlanTasks}
          </span>
        </div>
      </div>

      <div
        className="ms-1 flex items-center gap-0.5 text-slate-400 max-md:flex-col"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title={t.editPlanAction}
          onClick={() => onEdit(plan)}
          className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-white/80 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          title={t.planAttachments}
          onClick={() => onAttachments(plan)}
          className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-white/80 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
        >
          <Paperclip size={15} />
        </button>

        <div className="relative">
          <button
            type="button"
            title="More actions"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-white/80 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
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
                    onEdit(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Pencil size={14} /> {t.editPlanAction}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-[11px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                >
                  <Trash2 size={14} /> {t.deletePlanAction}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
