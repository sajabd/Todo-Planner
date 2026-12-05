import React from "react";
import { ChevronLeft, ChevronRight, Globe, Menu, Moon, Search, Sun } from "lucide-react";
import { today } from "../../utils/constants";
import { fmtDate } from "../../utils/dateUtils";
import { getTranslations } from "../../utils/i18n";
import NotificationBell from "../common/NotificationBell";

export default function Topbar({
  activeTab,
  search,
  setSearch,
  theme,
  toggleTheme,
  lang = "fa",
  toggleLang,
  setMobileOpen,
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) {
  const t = getTranslations(lang);
  const isRTL = lang === "fa";

  const tabLabels = {
    yearly: t.yearlyPlansTitle,
    monthly: t.monthlyPlansTitle,
    weekly: t.weeklyPlansTitle,
    tasks: t.tasksTitle,
    "periodic-rules": t.periodicRulesTitle,
    rules: t.automaticRulesTitle,
    analytics: t.analyticsTitle,
  };

  const todayFormatted = fmtDate(
    today,
    { weekday: "long", month: "short", day: "numeric" },
    lang
  );

  return (
    <header className="flex h-[75px] max-md:h-[63px] items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] px-10 max-lg:px-5 max-md:px-4">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="hidden max-md:inline-grid h-8 w-8 place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="max-md:hidden">{t.workspace}</span>
          {isRTL ? (
            <ChevronLeft size={14} className="max-md:hidden" />
          ) : (
            <ChevronRight size={14} className="max-md:hidden" />
          )}
          <strong className="font-semibold text-slate-800 dark:text-slate-100">
            {tabLabels[activeTab] || t.workspace}
          </strong>
        </div>
      </div>

      <div className="flex items-center gap-3.5 max-md:gap-2">
        <label className="flex h-9 w-[245px] max-lg:w-[200px] max-md:w-9 max-md:focus-within:w-[175px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-2.5 text-slate-400 transition-all">
          <Search size={16} className="shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === "tasks"
                ? t.searchTasks
                : activeTab === "rules" || activeTab === "periodic-rules"
                ? t.searchRules
                : t.searchPlans
            }
            className="w-full min-w-0 bg-transparent text-[11px] text-slate-800 dark:text-slate-100 outline-none max-md:w-0 max-md:focus:w-full"
          />
          <kbd
            dir="ltr"
            className="max-md:hidden rounded border border-slate-200 dark:border-slate-700 px-1 py-0.5 text-[9px] text-slate-400"
          >
            ⌘ K
          </kbd>
        </label>

        <span className="max-lg:hidden whitespace-nowrap text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {todayFormatted}
        </span>

        {toggleLang && (
          <button
            type="button"
            title={t.languageToggle}
            onClick={toggleLang}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <Globe size={14} />
            <span className="max-sm:hidden">{isRTL ? "EN" : "فا"}</span>
          </button>
        )}

        <NotificationBell
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={onMarkNotificationRead}
          onMarkAllRead={onMarkAllNotificationsRead}
          lang={lang}
        />

        <button
          type="button"
          title="Toggle theme"
          onClick={toggleTheme}
          className="hidden max-md:inline-grid h-8 w-8 place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
        </button>
      </div>
    </header>
  );
}
