import React, { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Trash2,
} from "lucide-react";
import { priorityMeta } from "../../utils/constants";
import { formatRange } from "../../utils/dateUtils";

export default function PlanCard({
  plan,
  onToggle,
  onEdit,
  onDelete,
  onAttachments,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const meta = priorityMeta[plan.priority] || priorityMeta.low;
  const isCompleted = plan.status === "completed";

  return (
    <article
      className={`flex items-start gap-3 rounded-xl border border-transparent p-3.5 transition hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700 ${
        meta.cardClass
      } ${isCompleted ? "opacity-75" : ""}`}
    >
      <button
        type="button"
        title={isCompleted ? "Mark as planned" : "Mark as completed"}
        onClick={() => onToggle(plan)}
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
            {plan.priority}
          </span>
        </div>

        {plan.description && (
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 break-words">
            {plan.description}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={13} />
            {formatRange(plan.start_date, plan.end_date)}
          </span>
          {plan.attachments?.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip size={13} />
              {plan.attachments.length}
            </span>
          )}
        </div>
      </div>

      <div className="ml-1 flex items-center gap-0.5 text-slate-400 max-md:flex-col">
        <button
          type="button"
          title="Edit plan"
          onClick={() => onEdit(plan)}
          className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-white/80 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          title="Attachments"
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
              <div className="absolute top-9 right-0 z-30 w-36 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Pencil size={14} /> Edit plan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(plan);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                >
                  <Trash2 size={14} /> Delete plan
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
