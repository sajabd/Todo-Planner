import React, { useMemo, useState } from "react";
import { clearTokens, getAccessToken, getPlan } from "./api";
import {
  useLanguage,
  useNotifications,
  usePlans,
  useTasks,
  useTheme,
} from "./hooks";
import {
  currentJalaliMonth,
  currentJalaliYear,
  currentYear,
  getCurrentCalendarMonth,
  getCurrentCalendarYear,
  today,
} from "./utils/constants";
import {
  dateString,
  getPlanCalendarYearMonth,
  normalizePlan,
} from "./utils/dateUtils";

import AuthScreen from "./components/auth/AuthScreen";
import { normalizePlanIds } from "./components/common/PlanSearchSelect";
import Toast from "./components/common/Toast";
import AppShell from "./components/layout/AppShell";
import AttachmentsModal from "./components/plans/AttachmentsModal";
import MonthlyView from "./components/plans/MonthlyView";
import PlanFormModal from "./components/plans/PlanFormModal";
import PlanTasksModal from "./components/plans/PlanTasksModal";
import WeeklyView from "./components/plans/WeeklyView";
import YearlyView from "./components/plans/YearlyView";
import CategoriesModal from "./components/tasks/CategoriesModal";
import FocusModeProvider from "./components/tasks/FocusModeProvider";
import TaskFormModal from "./components/tasks/TaskFormModal";
import TasksView from "./components/tasks/TasksView";
import AutomaticRulesView from "./components/automation/AutomaticRulesView";
import PeriodicRulesView from "./components/periodic/PeriodicRulesView";
import AnalyticsView from "./components/analytics/AnalyticsView";

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(getAccessToken()));
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang } = useLanguage();

  const [activeTab, setActiveTab] = useState("yearly");
  const [openYear, setOpenYear] = useState(() =>
    getCurrentCalendarYear(localStorage.getItem("planner_lang") || "fa")
  );
  const [monthlyYear, setMonthlyYear] = useState(() =>
    getCurrentCalendarYear(localStorage.getItem("planner_lang") || "fa")
  );
  const [selectedMonth, setSelectedMonth] = useState(() =>
    getCurrentCalendarMonth(localStorage.getItem("planner_lang") || "fa")
  );
  const [weekMonth, setWeekMonth] = useState(
    new Date(currentYear, today.getMonth(), 1)
  );
  const [jalaliWeekPeriod, setJalaliWeekPeriod] = useState({
    jy: currentJalaliYear,
    jm: currentJalaliMonth,
  });
  const [selectedWeek, setSelectedWeek] = useState(null);

  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = () => setRefreshKey((k) => k + 1);

  const handleToggleLanguage = () => {
    const nextLang = lang === "fa" ? "en" : "fa";
    toggleLang();
    setOpenYear(getCurrentCalendarYear(nextLang));
    setMonthlyYear(getCurrentCalendarYear(nextLang));
    setSelectedMonth(getCurrentCalendarMonth(nextLang));
    setSelectedWeek(null);
  };

  const {
    plans,
    loading: plansLoading,
    error: plansError,
    removePlan,
    togglePlanStatus,
  } = usePlans(
    authenticated,
    refreshKey,
    weekMonth,
    setNotice,
    lang,
    jalaliWeekPeriod
  );

  const {
    tasks,
    categories,
    loading: tasksLoading,
    error: tasksError,
    removeTask,
    toggleTaskStatus,
  } = useTasks(authenticated, refreshKey, setNotice, lang);

  const {
    notifications,
    unreadCount,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  } = useNotifications(authenticated, refreshKey, setNotice, lang);

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return plans;
    return plans.filter((p) =>
      [p.title, p.description, p.priority, p.status, p.plan_type].some((v) =>
        String(v || "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [plans, search]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((t) => {
      const catIds = Array.isArray(t.task_info?.category)
        ? t.task_info.category.map((c) =>
            typeof c === "object" && c !== null ? c.id : c
          )
        : [t.task_info?.category];
      const catNames = categories
        .filter((c) => catIds.includes(c.id))
        .map((c) => c.name)
        .join(" ");
      const taskPlanIds = normalizePlanIds(t.task_info?.plan);
      const planNames = plans
        .filter((p) => taskPlanIds.includes(Number(p.id)))
        .map((p) => p.title)
        .join(" ");
      return [
        t.task_info?.title,
        t.task_info?.description,
        t.status,
        catNames,
        planNames,
      ].some((v) =>
        String(v || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [tasks, categories, plans, search]);

  const planActions = {
    add: (
      type,
      year = getCurrentCalendarYear(lang),
      month = getCurrentCalendarMonth(lang),
      week = dateString(today)
    ) =>
      setModal({ type: "plan", plan: null, planType: type, year, month, week }),
    edit: async (plan) => {
      try {
        const detail = await getPlan(plan.id);
        setModal({
          type: "plan",
          plan: normalizePlan(detail),
          planType: detail.plan_type,
        });
      } catch (err) {
        setNotice(
          err.message ||
            (lang === "fa"
              ? "باز کردن برنامه انجام نشد."
              : "Could not open plan.")
        );
      }
    },
    remove: (plan) => removePlan(plan, refresh),
    toggle: (plan) => togglePlanStatus(plan, refresh),
    attachments: (plan) => setModal({ type: "attachments", plan }),
    open: (plan) => setModal({ type: "plan-tasks", plan }),
  };

  const taskActions = {
    add: () => setModal({ type: "task", task: null }),
    addForPlan: (plan) =>
      setModal({ type: "task", task: { task_info: { plan: [plan.id] } } }),
    addForDay: (dayDate) => {
      const d = new Date(dayDate);
      const pad = (n) => String(n).padStart(2, "0");
      const midnightLocal = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
        d.getDate()
      )}T00:00`;
      setModal({
        type: "task",
        task: {
          start_time: midnightLocal,
          end_time: midnightLocal,
        },
      });
    },
    edit: (task) => setModal({ type: "task", task }),
    remove: (task) => removeTask(task, refresh),
    toggle: (task) => toggleTaskStatus(task, refresh),
    categories: () => setModal({ type: "categories" }),
  };

  function handleLogout() {
    clearTokens();
    setAuthenticated(false);
  }

  if (!authenticated) {
    return (
      <AuthScreen
        onAuthenticated={() => setAuthenticated(true)}
        lang={lang}
        toggleLang={handleToggleLanguage}
      />
    );
  }

  return (
    <AppShell
      onLogout={handleLogout}
      theme={theme}
      toggleTheme={toggleTheme}
      lang={lang}
      toggleLang={handleToggleLanguage}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      search={search}
      setSearch={setSearch}
      mobileOpen={mobileOpen}
      setMobileOpen={setMobileOpen}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkNotificationRead={markNotificationRead}
      onMarkAllNotificationsRead={markAllNotificationsRead}
    >
      <FocusModeProvider lang={lang} onTaskUpdated={refresh}>
        <Toast message={notice} onClose={() => setNotice("")} lang={lang} />

      {activeTab === "yearly" && (
        <YearlyView
          plans={filteredPlans}
          years={filteredPlans
            .map((p) => getPlanCalendarYearMonth(p, lang).year)
            .filter(Boolean)}
          openYear={openYear}
          setOpenYear={setOpenYear}
          loading={plansLoading}
          error={plansError}
          actions={planActions}
          onRetry={refresh}
          onNotice={setNotice}
          lang={lang}
        />
      )}

      {activeTab === "monthly" && (
        <MonthlyView
          plans={filteredPlans}
          year={monthlyYear}
          setYear={setMonthlyYear}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
          loading={plansLoading}
          error={plansError}
          actions={planActions}
          onRetry={refresh}
          onNotice={setNotice}
          lang={lang}
        />
      )}

      {activeTab === "weekly" && (
        <WeeklyView
          plans={filteredPlans}
          tasks={tasks}
          categories={categories}
          weekMonth={weekMonth}
          setWeekMonth={setWeekMonth}
          jalaliWeekPeriod={jalaliWeekPeriod}
          setJalaliWeekPeriod={setJalaliWeekPeriod}
          selectedWeek={selectedWeek}
          setSelectedWeek={setSelectedWeek}
          loading={plansLoading}
          error={plansError}
          actions={planActions}
          onRetry={refresh}
          onNotice={setNotice}
          onToggleTask={taskActions?.toggle}
          onEditTask={taskActions?.edit}
          onDeleteTask={taskActions?.remove}
          onAddTaskForDay={taskActions?.addForDay}
          lang={lang}
        />
      )}

      {activeTab === "tasks" && (
        <TasksView
          tasks={filteredTasks}
          categories={categories}
          plans={plans}
          loading={tasksLoading}
          error={tasksError}
          actions={taskActions}
          onRetry={refresh}
          onNotice={setNotice}
          lang={lang}
        />
      )}

      {activeTab === "periodic-rules" && (
        <PeriodicRulesView
          categories={categories}
          plans={plans}
          onTasksChanged={refresh}
          onNotice={setNotice}
          lang={lang}
        />
      )}

      {activeTab === "rules" && (
        <AutomaticRulesView
          categories={categories}
          plans={plans}
          tasks={tasks}
          onNotice={setNotice}
          lang={lang}
        />
      )}

      {activeTab === "analytics" && (
        <AnalyticsView tasks={tasks} categories={categories} lang={lang} />
      )}

      {modal?.type === "plan" && (
        <PlanFormModal
          key={`${modal.plan?.id || "new"}-${modal.planType}-${modal.year}-${
            modal.month
          }-${modal.week}-${lang}`}
          initialPlan={modal.plan}
          planType={modal.planType}
          initialYear={modal.year}
          initialMonth={modal.month}
          initialWeek={modal.week}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            setNotice(
              lang === "fa" ? "برنامه شما ذخیره شد." : "Your plan has been saved."
            );
            refresh();
          }}
          lang={lang}
        />
      )}

      {modal?.type === "attachments" && (
        <AttachmentsModal
          key={modal.plan.id}
          plan={modal.plan}
          onClose={() => setModal(null)}
          onChanged={refresh}
          lang={lang}
        />
      )}

      {modal?.type === "plan-tasks" && (
        <PlanTasksModal
          key={modal.plan.id}
          plan={modal.plan}
          tasks={tasks}
          categories={categories}
          plans={plans}
          onClose={() => setModal(null)}
          onToggleTask={taskActions.toggle}
          onEditTask={taskActions.edit}
          onDeleteTask={taskActions.remove}
          onAddTask={taskActions.addForPlan}
          onRefreshTasks={refresh}
          onNotice={setNotice}
          lang={lang}
        />
      )}

      {modal?.type === "task" && (
        <TaskFormModal
          key={`${modal.task?.id || "new-task"}-${
            modal.task?.start_time || ""
          }-${lang}`}
          initialTask={modal.task}
          categories={categories}
          plans={plans}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            setNotice(
              lang === "fa" ? "کار شما ذخیره شد." : "Your task has been saved."
            );
            refresh();
          }}
          lang={lang}
        />
      )}

      {modal?.type === "categories" && (
        <CategoriesModal
          categories={categories}
          onClose={() => setModal(null)}
          onChanged={refresh}
          lang={lang}
        />
      )}
      </FocusModeProvider>
    </AppShell>
  );
}
