import React, { useState } from "react";
import {
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Clock3,
  CloudSun,
  LogOut,
  Moon,
  Repeat,
  Sun,
  Target,
  UserCog,
  X,
  Zap,
} from "lucide-react";
import ProfileModal from "../auth/ProfileModal";

const navItems = [
  {
    id: "yearly",
    label: "Yearly",
    icon: CalendarDays,
    caption: "Big-picture goals",
  },
  {
    id: "monthly",
    label: "Monthly",
    icon: ClipboardList,
    caption: "Month by month",
  },
  {
    id: "weekly",
    label: "Weekly",
    icon: Clock3,
    caption: "Your next seven days",
  },
  {
    id: "tasks",
    label: "Tasks",
    icon: CheckSquare,
    caption: "Day-to-day actions",
  },
  {
    id: "periodic-rules",
    label: "Periodic rules",
    icon: Repeat,
    caption: "Recurring task schedules",
  },
  {
    id: "rules",
    label: "Automatic rules",
    icon: Zap,
    caption: "Automated task triggers",
  },
];

export default function Sidebar({
  activeTab,
  setActiveTab,
  theme,
  toggleTheme,
  onLogout,
  onProfileSaved,
  mobileOpen,
  setMobileOpen,
}) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-[254px] flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1b1e2b] px-4 pt-7 pb-4 transition-transform duration-200 max-md:w-[min(290px,86vw)] max-md:shadow-2xl ${
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 px-2.5 font-display text-[22px] font-extrabold tracking-tight text-slate-900 dark:text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/20">
            <Target size={21} />
          </span>
          <span>daymark</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="ml-auto hidden max-md:inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-12 mb-3.5 px-2.5 text-[10px] font-bold tracking-[1.45px] text-slate-400">
          YOUR WORKSPACE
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
                className={`flex w-full items-center gap-3 rounded-xl border px-2.5 py-2.5 text-left transition ${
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
          <div className="mx-1 mt-5 mb-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535] p-3.5">
            <span className="mb-3 grid h-7 w-7 place-items-center rounded-lg bg-amber-100 text-amber-700">
              <CloudSun size={18} />
            </span>
            <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              Make it meaningful.
            </strong>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Progress is built from small, consistent steps.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setProfileOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2.5 text-left text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
          >
            <UserCog size={17} />
            <span>Account settings</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2.5 text-left text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            <span>
              {theme === "light" ? "Dark appearance" : "Light appearance"}
            </span>
            <span
              className={`ml-auto h-4 w-7 rounded-full p-0.5 transition ${
                theme === "dark" ? "bg-indigo-500" : "bg-slate-300"
              }`}
            >
              <i
                className={`block h-3 w-3 rounded-full bg-white shadow-2xs transition-transform ${
                  theme === "dark" ? "translate-x-3" : ""
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="mt-2.5 flex w-full items-center gap-2.5 border-t border-slate-200 dark:border-slate-800 px-1.5 pt-4 pb-1 text-left text-slate-600 dark:text-slate-300 hover:text-rose-600 transition"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 dark:bg-indigo-950 font-bold text-indigo-600 dark:text-indigo-300">
              D
            </span>
            <span className="grid flex-1 gap-0.5">
              <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                My planner
              </strong>
              <small className="text-[10px] text-slate-400">Sign out</small>
            </span>
            <LogOut size={16} />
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
          onClose={() => setProfileOpen(false)}
          onSaved={(updated) => {
            if (onProfileSaved) onProfileSaved(updated);
          }}
        />
      )}
    </>
  );
}
