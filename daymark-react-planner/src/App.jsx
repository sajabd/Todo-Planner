import React, { useMemo, useState } from "react";
import { clearTokens, getAccessToken, getPlan } from "./api";
import { useNotifications, usePlans, useTheme, useTasks } from "./hooks";
import { currentYear, today } from "./utils/constants";
import { dateString, normalizePlan } from "./utils/dateUtils";

import AuthScreen from "./components/auth/AuthScreen";
import Toast from "./components/common/Toast";
import AppShell from "./components/layout/AppShell";
import AttachmentsModal from "./components/plans/AttachmentsModal";
import MonthlyView from "./components/plans/MonthlyView";
import PlanFormModal from "./components/plans/PlanFormModal";
import WeeklyView from "./components/plans/WeeklyView";
import YearlyView from "./components/plans/YearlyView";
import CategoriesModal from "./components/tasks/CategoriesModal";
import TaskFormModal from "./components/tasks/TaskFormModal";
import TasksView from "./components/tasks/TasksView";
import AutomaticRulesView from "./components/automation/AutomaticRulesView";
import PeriodicRulesView from "./components/periodic/PeriodicRulesView";

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(getAccessToken()));
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState("yearly");
  const [openYear, setOpenYear] = useState(currentYear);
  const [monthlyYear, setMonthlyYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
  const [weekMonth, setWeekMonth] = useState(
    new Date(currentYear, today.getMonth(), 1),
  );
  const [selectedWeek, setSelectedWeek] = useState(null);

  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = () => setRefreshKey((k) => k + 1);

  const {
    plans,
    loading: plansLoading,
    error: plansError,
    removePlan,
    togglePlanStatus,
  } = usePlans(authenticated, refreshKey, weekMonth, setNotice);

  const {
    tasks,
    categories,
    loading: tasksLoading,
    error: tasksError,
    removeTask,
    toggleTaskStatus,
  } = useTasks(authenticated, refreshKey, setNotice);

  const {
    notifications,
    unreadCount,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  } = useNotifications(authenticated, refreshKey, setNotice);

  const basicTasks = useMemo(() => {
    const map = new Map();
    tasks.forEach((t) => {
      const info = t.task_info;
      if (!info) return;
      const id = typeof info === "object" ? info.id : info;
      if (!id) return;
      if (!map.has(Number(id))) {
        map.set(Number(id), {
          id: Number(id),
          title:
            (typeof info === "object" && info.title) ||
            t.title ||
            `Task #${id}`,
        });
      }
    });
    return Array.from(map.values());
  }, [tasks]);

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return plans;
    return plans.filter((p) =>
      [p.title, p.description, p.priority, p.status, p.plan_type].some((v) =>
        String(v || "")
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [plans, search]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((t) => {
      const catIds = Array.isArray(t.task_info?.category)
        ? t.task_info.category.map((c) =>
            typeof c === "object" && c !== null ? c.id : c,
          )
        : [t.task_info?.category];
      const catNames = categories
        .filter((c) => catIds.includes(c.id))
        .map((c) => c.name)
        .join(" ");
      const plan = plans.find((p) => p.id === t.task_info?.plan);
      return [
        t.task_info?.title,
        t.task_info?.description,
        t.status,
        catNames,
        plan?.title,
      ].some((v) =>
        String(v || "")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [tasks, categories, plans, search]);

  const planActions = {
    add: (
      type,
      year = currentYear,
      month = today.getMonth() + 1,
      week = dateString(today),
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
        setNotice(err.message || "Could not open plan.");
      }
    },
    remove: (plan) => removePlan(plan, refresh),
    toggle: (plan) => togglePlanStatus(plan, refresh),
    attachments: (plan) => setModal({ type: "attachments", plan }),
  };

  const taskActions = {
    add: () => setModal({ type: "task", task: null }),
    addForDay: (dayDate) => {
      const d = new Date(dayDate);
      const pad = (n) => String(n).padStart(2, "0");
      const midnightLocal = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00`;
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
    return <AuthScreen onAuthenticated={() => setAuthenticated(true)} />;
  }

  return (
    <AppShell
      onLogout={handleLogout}
      theme={theme}
      toggleTheme={toggleTheme}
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
      <Toast message={notice} onClose={() => setNotice("")} />

      {activeTab === "yearly" && (
        <YearlyView
          plans={filteredPlans}
          years={filteredPlans
            .map((p) => Number((p.start_date || "").slice(0, 4)))
            .filter(Boolean)}
          openYear={openYear}
          setOpenYear={setOpenYear}
          loading={plansLoading}
          error={plansError}
          actions={planActions}
          onRetry={refresh}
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
        />
      )}

      {activeTab === "weekly" && (
        <WeeklyView
          plans={filteredPlans}
          tasks={tasks}
          categories={categories}
          weekMonth={weekMonth}
          setWeekMonth={setWeekMonth}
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
        />
      )}

      {activeTab === "periodic-rules" && (
        <PeriodicRulesView
          categories={categories}
          plans={plans}
          onTasksChanged={refresh}
          onNotice={setNotice}
        />
      )}

      {activeTab === "rules" && (
        <AutomaticRulesView
          categories={categories}
          plans={plans}
          onNotice={setNotice}
        />
      )}

      {modal?.type === "plan" && (
        <PlanFormModal
          key={`${modal.plan?.id || "new"}-${modal.planType}-${modal.year}-${
            modal.month
          }-${modal.week}`}
          initialPlan={modal.plan}
          planType={modal.planType}
          initialYear={modal.year}
          initialMonth={modal.month}
          initialWeek={modal.week}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            setNotice("Your plan has been saved.");
            refresh();
          }}
        />
      )}

      {modal?.type === "attachments" && (
        <AttachmentsModal
          key={modal.plan.id}
          plan={modal.plan}
          onClose={() => setModal(null)}
          onChanged={refresh}
        />
      )}

      {modal?.type === "task" && (
        <TaskFormModal
          key={`${modal.task?.id || "new-task"}-${modal.task?.start_time || ""}`}
          initialTask={modal.task}
          categories={categories}
          plans={plans}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            setNotice("Your task has been saved.");
            refresh();
          }}
        />
      )}

      {modal?.type === "categories" && (
        <CategoriesModal
          categories={categories}
          onClose={() => setModal(null)}
          onChanged={refresh}
        />
      )}
    </AppShell>
  );
}
