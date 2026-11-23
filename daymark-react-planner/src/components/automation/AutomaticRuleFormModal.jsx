import React, { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import {
  createAutomaticRule,
  updateAutomaticRule,
} from "../../api/automaticRules";
import Modal from "../common/Modal";

function normalizeCategoryIds(rawCategory) {
  if (!Array.isArray(rawCategory)) return [];
  return rawCategory
    .map((item) =>
      typeof item === "object" && item !== null ? item.id : item,
    )
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

function parseMinutesFromDuration(duration) {
  if (!duration) return "";
  if (typeof duration === "number") return String(duration);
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

export default function AutomaticRuleFormModal({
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

  const initialMatchType = initialRule?.match_category ? "category" : "title";

  const [form, setForm] = useState(() => ({
    title: info.title || "",
    description: info.description || "",
    category: normalizeCategoryIds(info.category),
    plan: info.plan || "",
    trigger_event: initialRule?.trigger_event || "created",
    matchType: initialMatchType,
    match_title: initialRule?.match_title || "",
    match_category: initialRule?.match_category || categories[0]?.id || "",
    delayMinutes: parseMinutesFromDuration(initialRule?.schedule_delay),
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

  const handleMatchTypeChange = (nextType) => {
    setForm((old) => ({
      ...old,
      matchType: nextType,
      match_title: nextType === "title" ? old.match_title : "",
      match_category:
        nextType === "category"
          ? old.match_category || categories[0]?.id || ""
          : null,
    }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanTitle = form.title.trim();
    if (!cleanTitle) {
      setError("Please enter a generated task title.");
      return;
    }

    const cleanMatchTitle = form.match_title.trim();
    if (form.matchType === "title" && !cleanMatchTitle) {
      setError("Please enter a match title.");
      return;
    }
    if (form.matchType === "category" && !form.match_category) {
      setError("Please select a match category.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        task_info: {
          title: cleanTitle,
          description: form.description || "",
          category: form.category.map((id) => Number(id)),
          plan: form.plan ? Number(form.plan) : null,
        },
        trigger_event: form.trigger_event,
        match_title: form.matchType === "title" ? cleanMatchTitle : null,
        match_category:
          form.matchType === "category" ? Number(form.match_category) : null,
        schedule_delay: formatDurationFromMinutes(form.delayMinutes),
        is_active: Boolean(form.is_active),
      };

      if (editing) {
        await updateAutomaticRule(initialRule.id, payload);
      } else {
        await createAutomaticRule(payload);
      }
      onSaved();
    } catch (err) {
      setError(err?.message || "Could not save rule.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? "Edit automatic rule" : "New automatic rule"}
      subtitle={
        editing
          ? "Update trigger conditions, generated task info, or delay."
          : "Define the generated task info and trigger condition."
      }
      onClose={onClose}
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          Generated task title
          <input
            autoFocus
            type="text"
            required
            maxLength={255}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Run post-deploy checklist"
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
            placeholder="Details for the generated task..."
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

        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          Trigger event
          <select
            value={form.trigger_event}
            onChange={(e) => set("trigger_event", e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          >
            <option value="created">Task created</option>
            <option value="completed">Task completed</option>
          </select>
        </label>

        <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>Match condition (choose one)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleMatchTypeChange("title")}
              className={`flex-1 rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                form.matchType === "title"
                  ? "border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e2130] text-slate-500"
              }`}
            >
              Match Title
            </button>
            <button
              type="button"
              onClick={() => handleMatchTypeChange("category")}
              className={`flex-1 rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                form.matchType === "category"
                  ? "border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e2130] text-slate-500"
              }`}
            >
              Match Category
            </button>
          </div>
        </div>

        {form.matchType === "title" ? (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Exact title (case-insensitive)
            <input
              type="text"
              required
              maxLength={255}
              value={form.match_title}
              onChange={(e) => set("match_title", e.target.value)}
              placeholder="e.g. Deploy release"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>
        ) : (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Matching category
            <select
              required
              value={form.match_category || ""}
              onChange={(e) => set("match_category", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              {categories.length === 0 ? (
                <option value="">No categories available</option>
              ) : (
                categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </label>
        )}

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1 items-end">
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              Schedule delay (minutes){" "}
              <span className="font-normal text-slate-400">Optional</span>
            </span>
            <input
              type="number"
              min="0"
              value={form.delayMinutes}
              onChange={(e) => set("delayMinutes", e.target.value)}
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