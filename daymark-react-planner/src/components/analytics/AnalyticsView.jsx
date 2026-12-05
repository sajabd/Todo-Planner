import React, { useEffect, useMemo, useState } from "react";
import { BarChart3, Clock3, Flame, PieChart as PieChartIcon } from "lucide-react";
import {
  formatFocusMinutes,
  getMonthDays,
  getTaskReferenceDate,
  getWeekDaysForDate,
  parseDurationMinutesValue,
  startOfWeek,
} from "../../utils/dateUtils";
import { jalaliMonthLength, jalaliToGregorian } from "../../utils/jalali";
import { getCurrentCalendarMonth, getCurrentCalendarYear, today } from "../../utils/constants";
import { fmtNum, getTranslations } from "../../utils/i18n";

const PALETTE = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
  "#84cc16",
  "#f97316",
  "#14b8a6",
];

function normalizeCategoryIds(rawCategory) {
  if (!Array.isArray(rawCategory)) {
    if (rawCategory == null || rawCategory === "") return [];
    const raw = typeof rawCategory === "object" ? rawCategory.id : rawCategory;
    const num = Number(raw);
    return Number.isFinite(num) ? [num] : [];
  }
  return rawCategory
    .map((item) => (typeof item === "object" && item !== null ? item.id : item))
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

function getTaskCategoryIds(task) {
  return normalizeCategoryIds(task?.task_info?.category);
}

function getTaskFocusMinutes(task) {
  return parseDurationMinutesValue(task?.actual_duration);
}

function inRangeDate(date, start, end) {
  if (!date) return false;
  return date >= start && date <= end;
}

function weekdayLabel(date, lang) {
  return date.toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US", { weekday: "short" });
}

function dayLabel(date, lang) {
  return date.toLocaleDateString(lang === "fa" ? "fa-IR-u-ca-persian" : "en-US", { day: "numeric" });
}

function monthDayLabel(date, lang) {
  return date.toLocaleDateString(lang === "fa" ? "fa-IR-u-ca-persian" : "en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatAxisMinutes(value, lang) {
  const mins = Math.max(0, Math.round(Number(value) || 0));
  if (mins < 60) return lang === "fa" ? `${fmtNum(mins, "fa")}د` : `${mins}m`;
  const hours = mins / 60;
  const rounded = hours >= 10 ? Math.round(hours) : Math.round(hours * 10) / 10;
  return lang === "fa" ? `${fmtNum(rounded, "fa")}س` : `${rounded}h`;
}

function buildCategoryMeta(categories, tasks, t) {
  const known = categories.map((c, index) => ({
    id: Number(c.id),
    name: c.name,
    color: c.color || PALETTE[index % PALETTE.length],
  }));
  const knownIds = new Set(known.map((c) => c.id));
  let hasUncategorized = false;

  for (const task of tasks) {
    const ids = getTaskCategoryIds(task);
    if (ids.length === 0) hasUncategorized = true;
    else if (ids.some((id) => !knownIds.has(id))) hasUncategorized = true;
  }

  if (hasUncategorized) {
    known.push({ id: "uncategorized", name: t.analyticsNoCategory, color: "#94a3b8" });
  }
  return known;
}

function categoryIdsForTaskOrFallback(task) {
  const ids = getTaskCategoryIds(task);
  return ids.length ? ids : ["uncategorized"];
}

function sumFocus(tasks) {
  return tasks.reduce((sum, task) => sum + getTaskFocusMinutes(task), 0);
}

function DonutChart({ segments, centerValue, centerLabel, emptyLabel, size = 180 }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="12" />
          {total > 0 &&
            segments.filter((segment) => segment.value > 0).map((segment) => {
              const dash = (segment.value / total) * circumference;
              const circle = (
                <circle
                  key={segment.key}
                  cx="50" cy="50" r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="12"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              );
              offset += dash;
              return circle;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{centerValue}</div>
            <div className="text-[10px] font-medium text-slate-400">{centerLabel}</div>
          </div>
        </div>
      </div>

      <div className="min-w-0 flex-1 grid gap-2 content-start">
        {segments.length === 0 ? (
          <div className="text-[11px] text-slate-400">{emptyLabel}</div>
        ) : (
          segments.map((segment) => {
            const pct = total ? (segment.value / total) * 100 : 0;
            return (
              <div key={segment.key} className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: segment.color }} />
                <span className="min-w-0 flex-1 truncate text-[11px] text-slate-600 dark:text-slate-300">{segment.label}</span>
                <span className="shrink-0 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {segment.displayValue} · {Math.round(pct)}%
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function SimpleBarChart({ items, valueFormatter, emptyLabel, maxHeight = 180 }) {
  const max = Math.max(1, ...items.map((item) => item.value || 0));
  if (!items.length) return <div className="text-[11px] text-slate-400">{emptyLabel}</div>;

  return (
    <div className="overflow-x-auto">
      <div className="flex items-end gap-2 min-w-[320px]" style={{ height: maxHeight + 42 }}>
        {items.map((item) => {
          const h = item.value > 0 ? Math.max(6, (item.value / max) * maxHeight) : 2;
          return (
            <div key={item.key} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <div className="text-[9px] font-medium text-slate-400 whitespace-nowrap">
                {item.value > 0 ? valueFormatter(item.value) : ""}
              </div>
              <div className="flex w-full items-end justify-center" style={{ height: maxHeight }}>
                <div
                  className="w-full max-w-10 rounded-t-lg transition-all"
                  style={{ height: `${h}px`, background: item.color || "#6366f1", opacity: item.value > 0 ? 1 : 0.25 }}
                  title={`${item.label}: ${valueFormatter(item.value)}`}
                />
              </div>
              <div className="w-full truncate text-center text-[9px] text-slate-500 dark:text-slate-400">{item.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StackedBarChart({ rows, series, valueFormatter, emptyLabel, maxHeight = 190 }) {
  const max = Math.max(1, ...rows.map((row) => series.reduce((sum, s) => sum + (row.values[s.id] || 0), 0)));
  if (!rows.length || !series.length) return <div className="text-[11px] text-slate-400">{emptyLabel}</div>;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-x-3 gap-y-1.5">
        {series.map((s) => (
          <div key={s.id} className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            <span>{s.name}</span>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <div className="flex items-end gap-2 min-w-[360px]" style={{ height: maxHeight + 42 }}>
          {rows.map((row) => {
            const total = series.reduce((sum, s) => sum + (row.values[s.id] || 0), 0);
            return (
              <div key={row.key} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <div className="text-[9px] font-medium text-slate-400 whitespace-nowrap">{total > 0 ? valueFormatter(total) : ""}</div>
                <div className="flex w-full max-w-10 flex-col-reverse overflow-hidden rounded-t-lg bg-slate-100 dark:bg-slate-800" style={{ height: maxHeight }} title={`${row.label}: ${valueFormatter(total)}`}>
                  {series.map((s) => {
                    const value = row.values[s.id] || 0;
                    if (!value) return null;
                    return <div key={s.id} style={{ height: `${(value / max) * maxHeight}px`, background: s.color }} title={`${s.name}: ${valueFormatter(value)}`} />;
                  })}
                  {total === 0 && <div className="h-[2px] w-full bg-slate-200 dark:bg-slate-700" />}
                </div>
                <div className="w-full truncate text-center text-[9px] text-slate-500 dark:text-slate-400">{row.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ReportCard({ title, subtitle, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-4 sm:p-5 ${className}`}>
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h3>
        {subtitle && <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function StatCard({ icon: Icon, label, value, hint, tone = "indigo" }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
  };
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-4">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tones[tone] || tones.indigo}`}><Icon size={18} /></span>
        <div className="min-w-0">
          <div className="text-[10px] font-bold tracking-[0.8px] text-slate-400">{label}</div>
          <div className="mt-1 text-lg font-extrabold text-slate-800 dark:text-slate-100">{value}</div>
          {hint && <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{hint}</div>}
        </div>
      </div>
    </div>
  );
}
export default function AnalyticsView({ tasks = [], categories = [], lang = "fa" }) {
  const t = getTranslations(lang);
  const [report, setReport] = useState("weekly");

  const [weekAnchor, setWeekAnchor] = useState(() => {
    const d = new Date(today);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [monthYear, setMonthYear] = useState(() => getCurrentCalendarYear(lang));
  const [month, setMonth] = useState(() => getCurrentCalendarMonth(lang));
  const [year, setYear] = useState(() => getCurrentCalendarYear(lang));

  useEffect(() => {
    setMonthYear(getCurrentCalendarYear(lang));
    setMonth(getCurrentCalendarMonth(lang));
    setYear(getCurrentCalendarYear(lang));
  }, [lang]);

  const categoryMeta = useMemo(() => buildCategoryMeta(categories, tasks, t), [categories, tasks, t]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(["__all__"]);

  useEffect(() => {
    setSelectedCategoryIds((prev) => {
      if (prev.includes("__all__")) return ["__all__"];
      const valid = new Set(categoryMeta.map((c) => String(c.id)));
      const next = prev.filter((id) => valid.has(String(id)));
      return next.length ? next : ["__all__"];
    });
  }, [categoryMeta]);

  const allCategoryIds = useMemo(() => categoryMeta.map((c) => String(c.id)), [categoryMeta]);
  const activeCategoryIds = useMemo(() => {
    if (selectedCategoryIds.includes("__all__")) return new Set(allCategoryIds);
    return new Set(selectedCategoryIds.map(String));
  }, [selectedCategoryIds, allCategoryIds]);

  const selectedCategoryMeta = useMemo(
    () => categoryMeta.filter((c) => activeCategoryIds.has(String(c.id))),
    [categoryMeta, activeCategoryIds]
  );

  function toggleCategory(id) {
    const sid = String(id);
    setSelectedCategoryIds((prev) => {
      if (prev.includes("__all__")) {
        const next = allCategoryIds.filter((x) => x !== sid);
        return next.length ? next : ["__all__"];
      }
      const has = prev.includes(sid);
      const next = has ? prev.filter((x) => x !== sid) : [...prev, sid];
      if (next.length === 0 || next.length === allCategoryIds.length) return ["__all__"];
      return next;
    });
  }

  const scopedTasks = useMemo(() => {
    return tasks.filter((task) => {
      const ids = categoryIdsForTaskOrFallback(task).map(String);
      return ids.some((id) => activeCategoryIds.has(id));
    });
  }, [tasks, activeCategoryIds]);

  const period = useMemo(() => {
    if (report === "weekly") {
      const anchor = new Date(`${weekAnchor}T12:00:00`);
      const start = startOfWeek(anchor, lang);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      const days = getWeekDaysForDate(anchor, lang);
      return { start, end, days, label: `${monthDayLabel(start, lang)} – ${monthDayLabel(end, lang)}` };
    }
    if (report === "monthly") {
      const days = getMonthDays(monthYear, month, lang);
      const start = new Date(days[0]);
      start.setHours(0, 0, 0, 0);
      const end = new Date(days[days.length - 1]);
      end.setHours(23, 59, 59, 999);
      const label = days[0].toLocaleDateString(lang === "fa" ? "fa-IR-u-ca-persian" : "en-US", {
        month: "long",
        year: "numeric",
      });
      return { start, end, days, label };
    }
    if (report === "yearly") {
      if (lang === "fa") {
        const y = Number(year);
        const startG = jalaliToGregorian(y, 1, 1);
        const endG = jalaliToGregorian(y, 12, jalaliMonthLength(y, 12));
        const start = new Date(startG.gy, startG.gm - 1, startG.gd, 0, 0, 0, 0);
        const end = new Date(endG.gy, endG.gm - 1, endG.gd, 23, 59, 59, 999);
        return { start, end, days: [], label: fmtNum(y, "fa") };
      }
      const y = Number(year);
      return {
        start: new Date(y, 0, 1, 0, 0, 0, 0),
        end: new Date(y, 11, 31, 23, 59, 59, 999),
        days: [],
        label: String(y),
      };
    }
    return { start: null, end: null, days: [], label: t.analyticsTotal };
  }, [report, weekAnchor, lang, monthYear, month, year, t.analyticsTotal]);

  const tasksInPeriod = useMemo(() => {
    if (report === "total") return scopedTasks;
    return scopedTasks.filter((task) => inRangeDate(getTaskReferenceDate(task), period.start, period.end));
  }, [scopedTasks, report, period]);

  const focusTasksInPeriod = useMemo(() => {
    return tasksInPeriod.filter((task) => getTaskFocusMinutes(task) > 0);
  }, [tasksInPeriod]);

  const totalFocus = useMemo(() => sumFocus(tasksInPeriod), [tasksInPeriod]);

  const peakDay = useMemo(() => {
    const map = new Map();
    for (const task of tasksInPeriod) {
      const date = getTaskReferenceDate(task);
      const mins = getTaskFocusMinutes(task);
      if (!date || mins <= 0) continue;
      const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
      const prev = map.get(key);
      if (prev) prev.minutes += mins;
      else map.set(key, { date, minutes: mins });
    }
    let best = null;
    for (const item of map.values()) {
      if (!best || item.minutes > best.minutes) best = item;
    }
    return best;
  }, [tasksInPeriod]);

  const categoryDistribution = useMemo(() => {
    return selectedCategoryMeta
      .map((cat) => {
        const value = tasksInPeriod.filter((task) =>
          categoryIdsForTaskOrFallback(task).map(String).includes(String(cat.id))
        ).length;
        return {
          key: String(cat.id),
          label: cat.name,
          color: cat.color,
          value,
          displayValue: fmtNum(value, lang),
        };
      })
      .filter((item) => item.value > 0);
  }, [selectedCategoryMeta, tasksInPeriod, lang]);

  const completionSegments = useMemo(() => {
    const completed = tasksInPeriod.filter((task) => task.status === "completed").length;
    const incomplete = Math.max(0, tasksInPeriod.length - completed);
    return [
      {
        key: "completed",
        label: t.analyticsCompleted,
        color: "#10b981",
        value: completed,
        displayValue: fmtNum(completed, lang),
      },
      {
        key: "incomplete",
        label: t.analyticsIncomplete,
        color: "#f59e0b",
        value: incomplete,
        displayValue: fmtNum(incomplete, lang),
      },
    ].filter((item) => item.value > 0);
  }, [tasksInPeriod, t, lang]);

  const dailyRows = useMemo(() => {
    if (!period.days.length) return [];
    return period.days.map((day) => {
      const next = new Date(day);
      next.setHours(23, 59, 59, 999);
      const dayStart = new Date(day);
      dayStart.setHours(0, 0, 0, 0);
      const dayTasks = tasksInPeriod.filter((task) =>
        inRangeDate(getTaskReferenceDate(task), dayStart, next)
      );
      const values = {};
      for (const cat of selectedCategoryMeta) {
        const catId = String(cat.id);
        values[cat.id] = dayTasks.reduce((sum, task) => {
          const mins = getTaskFocusMinutes(task);
          if (mins <= 0) return sum;
          const ids = categoryIdsForTaskOrFallback(task)
            .map(String)
            .filter((id) => activeCategoryIds.has(id));
          if (!ids.includes(catId) || ids.length === 0) return sum;
          // Split focus across matching selected categories to avoid double-counting.
          return sum + mins / ids.length;
        }, 0);
      }
      const total = sumFocus(dayTasks);
      return {
        key: dayStart.toISOString(),
        label: report === "weekly" ? weekdayLabel(day, lang) : dayLabel(day, lang),
        values,
        total,
      };
    });
  }, [period.days, tasksInPeriod, selectedCategoryMeta, activeCategoryIds, report, lang]);

  const dailyTotalItems = useMemo(
    () =>
      dailyRows.map((row) => ({
        key: row.key,
        label: row.label,
        value: row.total,
        color: "#6366f1",
      })),
    [dailyRows]
  );

  const yearlyOrTotalCategoryItems = useMemo(() => {
    return selectedCategoryMeta
      .map((cat) => {
        const catId = String(cat.id);
        const value = tasksInPeriod.reduce((sum, task) => {
          const mins = getTaskFocusMinutes(task);
          if (mins <= 0) return sum;
          const ids = categoryIdsForTaskOrFallback(task)
            .map(String)
            .filter((id) => activeCategoryIds.has(id));
          if (!ids.includes(catId) || ids.length === 0) return sum;
          // Split focus across matching selected categories to avoid double-counting.
          return sum + mins / ids.length;
        }, 0);
        return {
          key: String(cat.id),
          label: cat.name,
          value,
          color: cat.color,
        };
      })
      .filter((item) => item.value > 0 || selectedCategoryMeta.length <= 8);
  }, [selectedCategoryMeta, tasksInPeriod, activeCategoryIds]);

  const yearOptions = useMemo(() => {
    const current = getCurrentCalendarYear(lang);
    const set = new Set([current - 1, current, current + 1]);
    for (const task of tasks) {
      const d = getTaskReferenceDate(task);
      if (!d) continue;
      if (lang === "fa") {
        // derive jalali year via Intl
        const jy = Number(new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric" }).format(d));
        if (Number.isFinite(jy)) set.add(jy);
      } else {
        set.add(d.getFullYear());
      }
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [tasks, lang]);

  const reportTabs = [
    { id: "weekly", label: t.analyticsWeekly },
    { id: "monthly", label: t.analyticsMonthly },
    { id: "yearly", label: t.analyticsYearly },
    { id: "total", label: t.analyticsTotal },
  ];

  const peakHint = peakDay
    ? `${monthDayLabel(peakDay.date, lang)} · ${formatFocusMinutes(peakDay.minutes, lang)}`
    : t.analyticsPeakDayEmpty;

  const monthOptions = Array.from({ length: 12 }).map((_, i) => {
    const monthIndex = i + 1;
    const d = lang === "fa"
      ? new Date(jalaliToGregorian(Number(monthYear), monthIndex, 1).gy, jalaliToGregorian(Number(monthYear), monthIndex, 1).gm - 1, jalaliToGregorian(Number(monthYear), monthIndex, 1).gd)
      : new Date(Number(monthYear), i, 1);
    const label = d.toLocaleDateString(lang === "fa" ? "fa-IR-u-ca-persian" : "en-US", { month: "long" });
    return { value: monthIndex, label };
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-lg:flex-col max-lg:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            {t.analyticsEyebrow}
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            {t.analyticsTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.analyticsSub}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-lg:w-full">
          {reportTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReport(tab.id)}
              className={`rounded-xl px-3.5 py-2.5 text-[11px] font-bold transition ${
                report === tab.id
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                  : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e2130] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-4">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{t.analyticsPeriod}</span>
            {report === "weekly" && (
              <input
                type="date"
                value={weekAnchor}
                onChange={(e) => setWeekAnchor(e.target.value || weekAnchor)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            )}
            {report === "monthly" && (
              <>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2 text-xs outline-none focus:border-indigo-500"
                >
                  {monthOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <select
                  value={monthYear}
                  onChange={(e) => setMonthYear(Number(e.target.value))}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2 text-xs outline-none focus:border-indigo-500"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{fmtNum(y, lang)}</option>
                  ))}
                </select>
              </>
            )}
            {report === "yearly" && (
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2 text-xs outline-none focus:border-indigo-500"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{fmtNum(y, lang)}</option>
                ))}
              </select>
            )}
            {report === "total" && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.analyticsTotalByCategorySub}</span>
            )}
          </div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {period.label}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{t.analyticsCategory}</span>
            <button
              type="button"
              onClick={() => setSelectedCategoryIds(["__all__"])}
              className={`text-[10px] font-bold px-2 py-1 rounded-lg transition ${
                selectedCategoryIds.includes("__all__")
                  ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {t.analyticsAllCategories}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categoryMeta.map((cat) => {
              const active = activeCategoryIds.has(String(cat.id));
              return (
                <button
                  key={String(cat.id)}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition ${
                    active
                      ? "border-transparent text-slate-800 dark:text-slate-100"
                      : "border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 opacity-60"
                  }`}
                  style={active ? { background: `${cat.color}22`, color: cat.color } : undefined}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: cat.color }} />
                  {cat.name}
                </button>
              );
            })}
            {categoryMeta.length === 0 && (
              <span className="text-[11px] text-slate-400">{t.analyticsNoData}</span>
            )}
          </div>
          <p className="mt-2 text-[10px] text-slate-400">{t.analyticsSelectCategories}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={Clock3}
          label={t.analyticsTotalFocus}
          value={formatFocusMinutes(totalFocus, lang)}
          hint={period.label}
          tone="indigo"
        />
        <StatCard
          icon={Flame}
          label={t.analyticsPeakDay}
          value={peakDay ? formatFocusMinutes(peakDay.minutes, lang) : "—"}
          hint={peakHint}
          tone="amber"
        />
        <StatCard
          icon={BarChart3}
          label={t.analyticsTasksCount}
          value={fmtNum(tasksInPeriod.length, lang)}
          hint={`${t.analyticsCompleted}: ${fmtNum(tasksInPeriod.filter((x) => x.status === "completed").length, lang)}`}
          tone="emerald"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ReportCard title={t.analyticsCategoryDistribution} subtitle={t.analyticsCategoryDistributionSub}>
          <DonutChart
            segments={categoryDistribution}
            centerValue={fmtNum(tasksInPeriod.length, lang)}
            centerLabel={t.analyticsTasksCount}
            emptyLabel={t.analyticsNoData}
          />
        </ReportCard>

        <ReportCard title={t.analyticsCompletion} subtitle={t.analyticsCompletionSub}>
          <DonutChart
            segments={completionSegments}
            centerValue={tasksInPeriod.length ? `${Math.round((tasksInPeriod.filter((x) => x.status === "completed").length / tasksInPeriod.length) * 100)}%` : "0%"}
            centerLabel={t.analyticsCompleted}
            emptyLabel={t.analyticsNoData}
          />
        </ReportCard>
      </div>

      {(report === "weekly" || report === "monthly") && (
        <>
          <ReportCard title={t.analyticsDailyBreakdown} subtitle={t.analyticsDailyBreakdownSub}>
            <SimpleBarChart
              items={dailyTotalItems}
              valueFormatter={(value) => formatAxisMinutes(value, lang)}
              emptyLabel={t.analyticsNoData}
              maxHeight={report === "monthly" ? 170 : 200}
            />
          </ReportCard>

          <ReportCard title={t.analyticsCategoryByDay} subtitle={t.analyticsCategoryByDaySub}>
            <StackedBarChart
              rows={dailyRows}
              series={selectedCategoryMeta.map((c) => ({ id: c.id, name: c.name, color: c.color }))}
              valueFormatter={(value) => formatAxisMinutes(value, lang)}
              emptyLabel={t.analyticsNoData}
              maxHeight={report === "monthly" ? 180 : 210}
            />
          </ReportCard>
        </>
      )}

      {report === "yearly" && (
        <ReportCard title={t.analyticsYearlyByCategory} subtitle={t.analyticsYearlyByCategorySub}>
          <SimpleBarChart
            items={yearlyOrTotalCategoryItems}
            valueFormatter={(value) => formatFocusMinutes(value, lang)}
            emptyLabel={t.analyticsNoData}
            maxHeight={220}
          />
        </ReportCard>
      )}

      {report === "total" && (
        <ReportCard title={t.analyticsTotalByCategory} subtitle={t.analyticsTotalByCategorySub}>
          <SimpleBarChart
            items={yearlyOrTotalCategoryItems}
            valueFormatter={(value) => formatFocusMinutes(value, lang)}
            emptyLabel={t.analyticsNoData}
            maxHeight={220}
          />
        </ReportCard>
      )}

      <p className="text-[10px] leading-relaxed text-slate-400">
        {lang === "fa"
          ? "زمان تمرکز بر اساس «مدت واقعی» ثبت‌شده روی کارها محاسبه می‌شود (شامل زمان تمرکز ثبت‌شده در حالت تمرکز). برای گزارش‌های زمانی، تاریخ مرجع کار زمان شروع/پایان/تکمیل/ایجاد است."
          : "Focus time is calculated from each task’s recorded actual duration (including focus sessions saved to the task). For period reports, a task’s reference date uses start/end/completion/creation time."}
      </p>
    </div>
  );
}
