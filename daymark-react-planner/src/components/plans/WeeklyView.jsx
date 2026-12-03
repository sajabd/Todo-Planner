import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  currentJalaliMonth,
  currentJalaliYear,
  currentYear,
  getMonthNames,
  getWeekDays,
  today,
} from "../../utils/constants";
import {
  dateOverlaps,
  dateString,
  fmtDate,
  formatRange,
  getJalaliDayNumber,
  getWeeksInJalaliMonth,
  getWeeksInMonth,
} from "../../utils/dateUtils";
import { fmtNum, getTranslations } from "../../utils/i18n";
import PlanCollection from "./PlanCollection";
import DayTasksModal from "./DayTasksModal";

function toLocalDayKey(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function WeeklyView({
  plans,
  tasks = [],
  categories = [],
  weekMonth,
  setWeekMonth,
  jalaliWeekPeriod,
  setJalaliWeekPeriod,
  selectedWeek,
  setSelectedWeek,
  loading,
  error,
  actions,
  onRetry,
  onNotice,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onAddTaskForDay,
  lang = "fa",
}) {
  const [selectedDay, setSelectedDay] = useState(null);
  const t = getTranslations(lang);
  const isRTL = lang === "fa";
  const monthsList = getMonthNames(lang);
  const daysHeader = getWeekDays(lang);

  const taskDayKeys = useMemo(() => {
    const keys = new Set();
    for (const task of tasks) {
      const start = task.start_time ? new Date(task.start_time) : null;
      const end = task.end_time ? new Date(task.end_time) : null;

      if (
        start &&
        end &&
        !Number.isNaN(start.getTime()) &&
        !Number.isNaN(end.getTime()) &&
        end >= start
      ) {
        const cursor = new Date(
          start.getFullYear(),
          start.getMonth(),
          start.getDate()
        );
        const endDay = new Date(
          end.getFullYear(),
          end.getMonth(),
          end.getDate()
        );
        while (cursor <= endDay) {
          keys.add(toLocalDayKey(cursor));
          cursor.setDate(cursor.getDate() + 1);
        }
      } else {
        if (start && !Number.isNaN(start.getTime())) {
          keys.add(toLocalDayKey(start));
        }
        if (end && !Number.isNaN(end.getTime())) {
          keys.add(toLocalDayKey(end));
        }
      }
    }
    return keys;
  }, [tasks]);

  const activeJy = jalaliWeekPeriod?.jy ?? currentJalaliYear;
  const activeJm = jalaliWeekPeriod?.jm ?? currentJalaliMonth;

  const weeks = useMemo(() => {
    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
      0,
      0,
      0,
      0
    );

    if (isRTL) {
      const allWeeks = getWeeksInJalaliMonth(activeJy, activeJm).map(
        (w, idx) => ({
          ...w,
          weekNumber: idx + 1,
        })
      );
      const isCurrentMonth =
        activeJy === currentJalaliYear && activeJm === currentJalaliMonth;
      return isCurrentMonth
        ? allWeeks.filter((w) => w.end >= todayStart)
        : allWeeks;
    }

    const year = weekMonth.getFullYear();
    const monthIndex = weekMonth.getMonth();
    const allWeeks = getWeeksInMonth(year, monthIndex).map((w, idx) => ({
      ...w,
      weekNumber: idx + 1,
    }));

    const isCurrentMonth =
      year === today.getFullYear() && monthIndex === today.getMonth();

    return isCurrentMonth
      ? allWeeks.filter((w) => w.end >= todayStart)
      : allWeeks;
  }, [isRTL, activeJy, activeJm, weekMonth]);

  const selected =
    weeks.find((w) => w.key === selectedWeek) ||
    weeks.find((w) => today >= w.start && today <= w.end) ||
    weeks[0];

  const visiblePlans = selected
    ? plans.filter(
        (p) =>
          p.plan_type === "weekly" &&
          dateOverlaps(p, selected.start, selected.end)
      )
    : [];

  const moveMonth = (offset) => {
    if (isRTL && setJalaliWeekPeriod) {
      let nextM = activeJm + offset;
      let nextY = activeJy;
      if (nextM > 12) {
        nextM = 1;
        nextY += 1;
      } else if (nextM < 1) {
        nextM = 12;
        nextY -= 1;
      }
      setJalaliWeekPeriod({ jy: nextY, jm: nextM });
      setSelectedWeek(null);
      return;
    }
    const d = new Date(weekMonth);
    d.setDate(1);
    d.setMonth(d.getMonth() + offset);
    setWeekMonth(d);
    setSelectedWeek(null);
  };

  const handleDaySelect = (e, weekKey, dayDate) => {
    e.stopPropagation();
    setSelectedWeek(weekKey);
    setSelectedDay(dayDate);
  };

  const handleToggle = onToggleTask || actions?.toggleTask;
  const handleEdit = onEditTask || actions?.editTask;
  const handleDelete =
    onDeleteTask || actions?.removeTask || actions?.deleteTask;
  const handleAddForDay =
    onAddTaskForDay || actions?.addTaskForDay || actions?.addTask;

  const headerTitle = isRTL
    ? `${monthsList[activeJm - 1]} ${fmtNum(activeJy, "fa")}`
    : `${monthsList[weekMonth.getMonth()]} ${weekMonth.getFullYear()}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            {t.smallSteps}
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            {t.weeklyPlansTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.weeklySub}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            actions.add(
              "weekly",
              isRTL ? activeJy : weekMonth.getFullYear(),
              isRTL ? activeJm : weekMonth.getMonth() + 1,
              selected ? dateString(selected.start) : dateString(today)
            )
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 max-md:self-stretch transition"
        >
          <Plus size={17} /> {t.newWeeklyPlan}
        </button>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
        >
          {isRTL ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
        <div className="grid min-w-[150px] gap-0.5 text-center">
          <strong className="font-display text-base font-bold">
            {headerTitle}
          </strong>
          <span className="text-[10px] text-slate-400">
            {t.calendarWeeks(fmtNum(weeks.length, lang))}
          </span>
        </div>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
        >
          {isRTL ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
        <button
          type="button"
          onClick={() => {
            if (isRTL && setJalaliWeekPeriod) {
              setJalaliWeekPeriod({
                jy: currentJalaliYear,
                jm: currentJalaliMonth,
              });
            } else {
              setWeekMonth(new Date(currentYear, today.getMonth(), 1));
            }
            setSelectedWeek(null);
          }}
          className="ms-2 text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {t.todayBtn}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130]">
        <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535]">
          {daysHeader.map((d) => (
            <span
              key={d}
              className="py-3 text-center text-[10px] font-bold text-slate-400"
            >
              {d}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 max-md:grid-cols-1">
          {weeks.map((week) => {
            const active = selected?.key === week.key;
            const hasPlans = plans.some(
              (p) =>
                p.plan_type === "weekly" &&
                dateOverlaps(p, week.start, week.end)
            );
            const dayNumbers = Array.from({ length: 7 }, (_, d) => {
              const x = new Date(week.start);
              x.setDate(x.getDate() + d);
              return x;
            });

            return (
              <div
                key={week.key}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedWeek(week.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedWeek(week.key);
                  }
                }}
                className={`cursor-pointer border-b border-slate-200 dark:border-slate-800 ${
                  isRTL ? "odd:border-l" : "odd:border-r"
                } max-md:odd:border-x-0 p-4 text-start transition ${
                  active
                    ? `bg-indigo-50/70 dark:bg-indigo-950/40 ${
                        isRTL
                          ? "shadow-[inset_-3px_0_0_#6558d9]"
                          : "shadow-[inset_3px_0_0_#6558d9]"
                      }`
                    : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                }`}
              >
                <span className="flex items-center justify-between text-[9px] font-bold tracking-wider text-slate-400">
                  <span>{t.weekLabel(fmtNum(week.weekNumber, lang))}</span>
                  {hasPlans && (
                    <i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  )}
                </span>

                <span className="my-2.5 grid grid-cols-7 gap-1">
                  {dayNumbers.map((d) => {
                    const isToday = d.toDateString() === today.toDateString();
                    const hasTasks = taskDayKeys.has(toLocalDayKey(d));
                    const dayNum = isRTL ? getJalaliDayNumber(d) : d.getDate();
                    return (
                      <button
                        key={d.toISOString()}
                        type="button"
                        title={t.viewTasksOn(
                          fmtDate(
                            dateString(d),
                            { month: "short", day: "numeric" },
                            lang
                          )
                        )}
                        onClick={(e) => handleDaySelect(e, week.key, d)}
                        className={`relative grid min-h-[28px] w-full place-items-center rounded-lg text-[10px] transition ${
                          isToday
                            ? "bg-indigo-600 font-bold text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/50"
                        }`}
                      >
                        <span>{fmtNum(dayNum, lang)}</span>
                        {hasTasks && (
                          <span
                            className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                              isToday
                                ? "bg-white"
                                : "bg-indigo-600 dark:bg-indigo-400"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </span>

                <span className="block text-[11px] font-bold">
                  {fmtDate(
                    dateString(week.start),
                    { month: "short", day: "numeric" },
                    lang
                  )}{" "}
                  –{" "}
                  {fmtDate(
                    dateString(week.end),
                    { month: "short", day: "numeric" },
                    lang
                  )}
                </span>
                <span className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{hasPlans ? t.plansScheduled : t.openWeek}</span>
                  {isRTL ? (
                    <ChevronLeft size={14} />
                  ) : (
                    <ChevronRight size={14} />
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {selected && (
        <section className="grid gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
                {t.weeklyFocus}
              </span>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight">
                {formatRange(
                  dateString(selected.start),
                  dateString(selected.end),
                  lang
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                actions.add(
                  "weekly",
                  isRTL ? activeJy : weekMonth.getFullYear(),
                  isRTL ? activeJm : weekMonth.getMonth() + 1,
                  dateString(selected.start)
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3.5 py-2 text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <Plus size={16} /> {t.addPlan}
            </button>
          </div>

          <PlanCollection
            plans={visiblePlans}
            loading={loading}
            error={error}
            onRetry={onRetry}
            onAdd={() =>
              actions.add(
                "weekly",
                isRTL ? activeJy : weekMonth.getFullYear(),
                isRTL ? activeJm : weekMonth.getMonth() + 1,
                dateString(selected.start)
              )
            }
            onEdit={actions.edit}
            onDelete={actions.remove}
            onToggle={actions.toggle}
            onAttachments={actions.attachments}
            onOpen={actions.open}
            onNotice={onNotice}
            scopeKey={`weekly-${selected?.key ?? "none"}`}
            emptyTitle={t.clearWeekTitle}
            emptyText={t.clearWeekText}
            lang={lang}
          />
        </section>
      )}

      {selectedDay && (
        <DayTasksModal
          date={selectedDay}
          tasks={tasks}
          categories={categories}
          plans={plans}
          onClose={() => setSelectedDay(null)}
          onToggleTask={handleToggle}
          onEditTask={handleEdit}
          onDeleteTask={handleDelete}
          onAddTaskForDay={handleAddForDay}
          onRefreshTasks={onRetry}
          onNotice={onNotice}
          lang={lang}
        />
      )}
    </div>
  );
}
