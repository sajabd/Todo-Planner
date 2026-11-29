import React from "react";
import { getTranslations } from "../../utils/i18n";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell({
  onLogout,
  theme,
  toggleTheme,
  lang = "fa",
  toggleLang,
  activeTab,
  setActiveTab,
  children,
  search,
  setSearch,
  mobileOpen,
  setMobileOpen,
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) {
  const isRulesTab = activeTab === "rules" || activeTab === "periodic-rules";
  const isRTL = lang === "fa";
  const t = getTranslations(lang);

  return (
    <div
      data-active-tab={activeTab}
      className="min-h-screen bg-[#f6f7fb] dark:bg-[#151722] text-slate-800 dark:text-slate-100"
    >
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        toggleTheme={toggleTheme}
        lang={lang}
        toggleLang={toggleLang}
        onLogout={onLogout}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <main
        className={`${
          isRTL ? "mr-[254px] max-md:mr-0" : "ml-[254px] max-md:ml-0"
        } flex min-h-screen flex-col`}
      >
        <Topbar
          activeTab={activeTab}
          search={search}
          setSearch={setSearch}
          theme={theme}
          toggleTheme={toggleTheme}
          lang={lang}
          toggleLang={toggleLang}
          setMobileOpen={setMobileOpen}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkNotificationRead={onMarkNotificationRead}
          onMarkAllNotificationsRead={onMarkAllNotificationsRead}
        />

        <div className="mx-auto w-full max-w-[1440px] flex-1 px-10 pt-9 pb-6 max-lg:px-5 max-md:px-4">
          {children}
        </div>

        <footer className="flex items-center justify-between gap-4 px-10 pt-4 pb-6 max-lg:px-5 max-md:px-4 text-[10px] tracking-wider text-slate-400">
          <span>
            {t.appName} <span className="px-1 text-indigo-500">·</span>{" "}
            {t.footerTagline}
          </span>
          <span className="max-md:hidden">
            {isRulesTab ? t.footerRules : t.footerDefault}
          </span>
        </footer>
      </main>
    </div>
  );
}
