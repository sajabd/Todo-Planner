import React, { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import {
  createPeriodicRule,
  updatePeriodicRule,
} from "../../api/periodicRules";
import Modal from "../common/Modal";

const WEEKDAYS = [
  { value: 0, label: "Monday" },
  { value: 1, label: "Tuesday" },
  { value: 2, label: "Wednesday" },
  { value: 3, label: "Thursday" },
  { value: 4, label: "Friday" },
  { value: 5, label: "Saturday" },
  { value: 6, label: "Sunday" },
];

const MONTHS = [
  { value: 1, label: "January (1)" },
  { value: 2, label: "February (2)" },
  { value: 3, label: "March (3)" },
  { value: 4, label: "April (4)" },
  { value: 5, label: "May (5)" },
  { value: 6, label: "June (6)" },
  { value: 7, label: "July (7)" },
  { value: 8, label: "August (8)" },
  { value: 9, label: "September (9)" },
  { value: 10, label: "October (10)" },
  { value: 11, label: "November (11)" },
  { value: 12, label: "December (12)" },
];

function normalizeCategoryIds(rawCategory) {
  if (!Array.isArray(rawCategory)) return [];
  return rawCategory
    .map((item) => (typeof item === "object" && item !== null ? item.id : item))
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

function parseMinutesFromDuration(duration) {
  if (!duration) return "";
  if (typeof duration === "number") return String(Math.round(duration / 60));
  const match = String(duration).match(/^(?:(\d+)\s+)?(\d+):(\d+):(\d+)$/);
  if (!match) return "";
  const days = Number(match[1] || 0);
  const hours = Number(match[2] || 0);
  const minutes = Number(match[3] || 0);
  return String(days * 1440 + hours * 60 + minutes);
}

function formatDurationFromMinutes(minutesInput) {
  const mins = Number(minutesInput);
  if (!Number.isFinite(mins) || mins <= 0) return null;
  const totalSeconds = Math.floor(mins * 60);
  const days = Math.floor(totalSeconds / 86400);
  const rem = totalSeconds % 86400;
  const hours = Math.floor(rem / 3600);
  const minutes = Math.floor((rem % 3600) / 60);
  const seconds = rem % 60;
  const pad = (n) => String(n).padStart(2, "0");
  const hms = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days} ${hms}` : hms;
}

export default function PeriodicRuleFormModal({
  initialRule,
  categories = [],
  plans = [],
  onClose,
  onSaved,
}) {
  const editing = Boolean(initialRule?.id);
  const info =
    initialRule?.task_info && typeof initialRule.task_info === "object"
      ? initialRule.task_info
      : {};

  const [form, setForm] = useState(() => ({
    title: info.title || "",
    description: info.description || "",
    category: normalizeCategoryIds(info.category),
    plan: info.plan || "",
    frequency: initialRule?.frequency || "daily",
    time_of_day: (initialRule?.time_of_day || "09:00:00").slice(0, 5),
    weekday: initialRule?.weekday ?? 0,
    day_of_month: initialRule?.day_of_month ?? 1,
    month: initialRule?.month ?? 1,
    durationMinutes: parseMinutesFromDuration(initialRule?.duration),
    is_active: initialRule?.is_active ?? true,
  }));

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  const toggleCategory = (catId) => {
    const numericId = Number(catId);
    setForm((old) => {
      const exists = old.category.includes(numericId);
      return {
        ...old,
        category: exists
          ? old.category.filter((id) => id !== numericId)
          : [...old.category, numericId],
      };
    });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanTitle = form.title.trim();
    if (!cleanTitle) {
      setError("Please enter a task title.");
      return;
    }

    if (!form.time_of_day) {
      setError("Please choose a time of day.");
      return;
    }

    const dayNum = Number(form.day_of_month);
    if (
      (form.frequency === "monthly" || form.frequency === "yearly") &&
      (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > 31)
    ) {
      setError("Day of month must be between 1 and 31.");
      return;
    }

    setBusy(true);
    try {
      const normalizedTime =
        form.time_of_day.length === 5
          ? `${form.time_of_day}:00`
          : form.time_of_day;

      const payload = {
        task_info: {
          title: cleanTitle,
          description: form.description || "",
          category: form.category.map((id) => Number(id)),
          plan: form.plan ? Number(form.plan) : null,
        },
        frequency: form.frequency,
        time_of_day: normalizedTime,
        weekday: form.frequency === "weekly" ? Number(form.weekday) : null,
        day_of_month:
          form.frequency === "monthly" || form.frequency === "yearly"
            ? dayNum
            : null,
        month: form.frequency === "yearly" ? Number(form.month) : null,
        duration: formatDurationFromMinutes(form.durationMinutes),
        is_active: Boolean(form.is_active),
      };

      if (editing) {
        await updatePeriodicRule(initialRule.id, payload);
      } else {
        await createPeriodicRule(payload);
      }
      onSaved();
    } catch (err) {
      setError(err?.message || "Could not save periodic rule.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? "Edit periodic rule" : "New periodic rule"}
      subtitle={
        editing
          ? "Changes apply to future occurrences; existing tasks remain independent."
          : "Configure recurrence schedule and base task info."
      }
      onClose={onClose}
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          Task title
          <input
            autoFocus
            type="text"
            required
            maxLength={255}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Daily standup notes"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>
            Description{" "}
            <span className="font-normal text-slate-400">Optional</span>
          </span>
          <textarea
            rows="2"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Details for generated tasks..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              Categories{" "}
              <span className="font-normal text-slate-400">Optional</span>
            </span>
            {categories.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] p-2">
                {categories.map((c) => {
                  const selected = form.category.includes(Number(c.id));
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCategory(c.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                        selected
                          ? "border-indigo-500 bg-indigo-600/20 text-indigo-700 dark:text-indigo-200"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e2130] text-slate-600 dark:text-slate-300 hover:border-slate-400"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: c.color || "#6558d9" }}
                      />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-[11px] font-normal text-slate-400">
                No categories available
              </div>
            )}
          </div>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              Linked plan{" "}
              <span className="font-normal text-slate-400">Optional</span>
            </span>
            <select
              value={form.plan}
              onChange={(e) => set("plan", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              <option value="">None</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.plan_type})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Frequency
            <select
              value={form.frequency}
              onChange={(e) => set("frequency", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </label>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Time of day
            <input
              type="time"
              required
              value={form.time_of_day}
              onChange={(e) => set("time_of_day", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>
        </div>

        {form.frequency === "weekly" && (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Weekday
            <select
              value={form.weekday}
              onChange={(e) => set("weekday", Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              {WEEKDAYS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {form.frequency === "monthly" && (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Day of month (1–31)
            <input
              type="number"
              min="1"
              max="31"
              required
              value={form.day_of_month}
              onChange={(e) => set("day_of_month", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>
        )}

        {form.frequency === "yearly" && (
          <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Month
              <select
                value={form.month}
                onChange={(e) => set("month", Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Day of month (1–31)
              <input
                type="number"
                min="1"
                max="31"
                required
                value={form.day_of_month}
                onChange={(e) => set("day_of_month", e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1 items-end">
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              Duration (minutes){" "}
              <span className="font-normal text-slate-400">Optional</span>
            </span>
            <input
              type="number"
              min="1"
              value={form.durationMinutes}
              onChange={(e) => set("durationMinutes", e.target.value)}
              placeholder="e.g. 30"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => set("is_active", e.target.checked)}
              className="h-4 w-4 rounded accent-indigo-600"
            />
            <span>Rule is active</span>
          </label>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-2.5 text-[11px] text-rose-600 dark:text-rose-300 whitespace-pre-wrap">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            {busy ? (
              "Saving…"
            ) : (
              <>
                <Check size={16} /> {editing ? "Save changes" : "Create rule"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
