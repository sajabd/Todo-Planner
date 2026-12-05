import React, { useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Clock3,
  CloudSun,
  Globe,
  LogOut,
  Moon,
  Repeat,
  Sun,
  Target,
  UserCog,
  X,
  Zap,
} from "lucide-react";
import { getTranslations } from "../../utils/i18n";
import ProfileModal from "../auth/ProfileModal";

export default function Sidebar({
  activeTab,
  setActiveTab,
  theme,
  toggleTheme,
  lang = "fa",
  toggleLang,
  onLogout,
  onProfileSaved,
  mobileOpen,
  setMobileOpen,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const t = getTranslations(lang);
  const isRTL = lang === "fa";

  const navItems = [
    {
      id: "yearly",
      label: t.yearly,
      icon: CalendarDays,
      caption: t.yearlyCaption,
    },
    {
      id: "monthly",
      label: t.monthly,
      icon: ClipboardList,
      caption: t.monthlyCaption,
    },
    {
      id: "weekly",
      label: t.weekly,
      icon: Clock3,
      caption: t.weeklyCaption,
    },
    {
      id: "tasks",
      label: t.tasks,
      icon: CheckSquare,
      caption: t.tasksCaption,
    },
    {
      id: "periodic-rules",
      label: t.periodicRules,
      icon: Repeat,
      caption: t.periodicRulesCaption,
    },
    {
      id: "rules",
      label: t.automaticRules,
      icon: Zap,
      caption: t.automaticRulesCaption,
    },
    {
      id: "analytics",
      label: t.analytics,
      icon: BarChart3,
      caption: t.analyticsCaption,
    },
  ];

  const positionClasses = isRTL
    ? `right-0 border-l ${
        mobileOpen ? "max-md:translate-x-0" : "max-md:translate-x-full"
      }`
    : `left-0 border-r ${
        mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
      }`;

  return (
    <>
      <aside
        className={`fixed inset-y-0 z-30 flex w-[254px] flex-col border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1b1e2b] px-4 pt-7 pb-4 transition-transform duration-200 max-md:w-[min(290px,86vw)] max-md:shadow-2xl ${positionClasses}`}
      >
        <div className="flex items-center gap-2.5 px-2.5 font-display text-[22px] font-extrabold tracking-tight text-slate-900 dark:text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/20">
            <Target size={21} />
          </span>
          <span>{t.appName}</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="ms-auto hidden max-md:inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-10 mb-3.5 px-2.5 text-[10px] font-bold tracking-[1.45px] text-slate-400">
          {t.yourWorkspace}
        </div>

        <nav className="grid gap-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl border px-2.5 py-2.5 text-start transition ${
                  active
                    ? "border-indigo-500/15 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300"
                    : "border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
                }`}
              >
                <span
                  className={`grid h-8 w-8 place-items-center rounded-lg ${
                    active
                      ? "bg-white dark:bg-[#1e2130] text-indigo-600 dark:text-indigo-300 shadow-2xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <Icon size={18} />
                </span>
                <span className="grid flex-1 gap-0.5">
                  <strong className="text-[13px] font-bold">
                    {item.label}
                  </strong>
                  <small className="text-[10px] text-slate-400">
                    {item.caption}
                  </small>
                </span>
                {active && (
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto">
          <div className="mx-1 mt-4 mb-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535] p-3.5">
            <span className="mb-2.5 grid h-7 w-7 place-items-center rounded-lg bg-amber-100 text-amber-700">
              <CloudSun size={18} />
            </span>
            <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              {t.makeItMeaningful}
            </strong>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {t.makeItMeaningfulSub}
            </p>
          </div>

          {toggleLang && (
            <button
              type="button"
              onClick={toggleLang}
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 transition"
            >
              <Globe size={17} />
              <span>{t.languageToggle}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setProfileOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
          >
            <UserCog size={17} />
            <span>{t.accountSettings}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            <span>
              {theme === "light" ? t.darkAppearance : t.lightAppearance}
            </span>
            <span
              className={`ms-auto h-4 w-7 rounded-full p-0.5 transition ${
                theme === "dark" ? "bg-indigo-500" : "bg-slate-300"
              }`}
            >
              <i
                className={`block h-3 w-3 rounded-full bg-white shadow-2xs transition-transform ${
                  theme === "dark"
                    ? isRTL
                      ? "-translate-x-3"
                      : "translate-x-3"
                    : ""
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="mt-2 flex w-full items-center gap-2.5 border-t border-slate-200 dark:border-slate-800 px-1.5 pt-3.5 pb-1 text-start text-slate-600 dark:text-slate-300 hover:text-rose-600 transition"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 dark:bg-indigo-950 font-bold text-indigo-600 dark:text-indigo-300">
              {isRTL ? "د" : "D"}
            </span>
            <span className="grid flex-1 gap-0.5">
              <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {t.myPlanner}
              </strong>
              <small className="text-[10px] text-slate-400">{t.signOut}</small>
            </span>
            <LogOut size={16} className={isRTL ? "rotate-180" : ""} />
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-20 hidden max-md:block bg-slate-950/45"
        />
      )}

      {profileOpen && (
        <ProfileModal
          lang={lang}
          onClose={() => setProfileOpen(false)}
          onSaved={(updated) => {
            if (onProfileSaved) onProfileSaved(updated);
          }}
        />
      )}
    </>
  );
}
