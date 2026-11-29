import React, { useState } from "react";
import { Bell } from "lucide-react";
import { fmtDateTime } from "../../utils/dateUtils";
import { fmtNum, getTranslations } from "../../utils/i18n";

export default function NotificationBell({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  lang = "fa",
}) {
  const [open, setOpen] = useState(false);
  const t = getTranslations(lang);
  const isRTL = lang === "fa";

  return (
    <div className="relative flex items-center">
      <button
        type="button"
        title={t.notifications}
        aria-label={t.notifications}
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-grid h-8 w-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -end-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold leading-none text-white shadow-xs">
            {unreadCount > 99
              ? fmtNum("99+", lang)
              : fmtNum(unreadCount, lang)}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-30 cursor-default bg-transparent"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
          />
          <div
            className={`absolute top-10 ${
              isRTL ? "left-0" : "right-0"
            } z-40 flex max-h-[400px] w-[min(340px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] shadow-xl`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3 text-xs">
              <strong className="font-bold text-slate-800 dark:text-slate-100">
                {t.notifications}
              </strong>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                >
                  {t.markAllRead}
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto">
              {notifications.length > 0 ? (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.is_read && onMarkRead(n.id)}
                    className={`flex cursor-pointer items-start gap-2.5 px-4 py-3 text-start transition hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                      !n.is_read
                        ? "bg-indigo-50/50 dark:bg-indigo-950/30"
                        : "opacity-80"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        !n.is_read
                          ? "bg-indigo-600 dark:bg-indigo-400"
                          : "bg-transparent"
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                        {n.title || t.taskReminder}
                      </strong>
                      <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {n.message}
                      </p>
                      {n.created_at && (
                        <small className="block text-[10px] text-slate-400">
                          {fmtDateTime(n.created_at, lang)}
                        </small>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  {t.noNotifications}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
