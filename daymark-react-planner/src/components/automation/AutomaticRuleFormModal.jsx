import React, { useMemo, useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import {
  createAutomaticRule,
  updateAutomaticRule,
} from "../../api/automaticRules";
import { getTranslations } from "../../utils/i18n";
import Modal from "../common/Modal";
import PlanSearchSelect, {
  normalizePlanIds,
} from "../common/PlanSearchSelect";
import SearchableSelect from "../common/SearchableSelect";

function normalizeCategoryIds(rawCategory) {
  if (!Array.isArray(rawCategory)) return [];
  return rawCategory
    .map((item) => (typeof item === "object" && item !== null ? item.id : item))
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

function parseMinutesFromDelay(delay) {
  if (!delay) return "";
  if (typeof delay === "number") return String(Math.round(delay / 60));
  const match = String(delay).match(/^(?:(\d+)\s+)?(\d+):(\d+):(\d+)$/);
  if (!match) return "";
  const days = Number(match[1] || 0);
  const hours = Number(match[2] || 0);
  const minutes = Number(match[3] || 0);
  return String(days * 1440 + hours * 60 + minutes);
}

function formatDelayFromMinutes(minutesInput) {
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
  tasks = [],
  onClose,
  onSaved,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  const isRTL = lang === "fa";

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
    plan: normalizePlanIds(info.plan),
    trigger_event: initialRule?.trigger_event || "completed",
    matchType: initialMatchType,
    matchTitle: initialRule?.match_title || "",
    matchCategory: initialRule?.match_category
      ? String(
          typeof initialRule.match_category === "object"
            ? initialRule.match_category.id
            : initialRule.match_category,
        )
      : "",
    delayMinutes: parseMinutesFromDelay(initialRule?.schedule_delay),
  }));

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  const titleOptions = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const task of tasks) {
      const title = String(task?.task_info?.title || "").trim();
      if (!title) continue;
      const key = title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ value: title, label: title });
    }
    // keep current/edit value available
    const current = String(form.matchTitle || "").trim();
    if (current && !seen.has(current.toLowerCase())) {
      out.unshift({ value: current, label: current });
    }
    return out;
  }, [tasks, form.matchTitle]);

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: c.name,
        color: c.color || "#6558d9",
      })),
    [categories]
  );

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

    const cleanTaskTitle = form.title.trim();
    if (!cleanTaskTitle) {
      setError(
        isRTL
          ? "لطفاً عنوان کار تولیدی را وارد کنید."
          : "Please enter the generated task title.",
      );
      return;
    }

    if (form.matchType === "title" && !form.matchTitle.trim()) {
      setError(
        isRTL
          ? "لطفاً عنوان دقیق کار محرک را وارد کنید."
          : "Please enter the exact task title to match.",
      );
      return;
    }

    if (form.matchType === "category" && !form.matchCategory) {
      setError(
        isRTL
          ? "لطفاً دسته‌بندی هدف را انتخاب کنید."
          : "Please select a category to match.",
      );
      return;
    }

    setBusy(true);
    try {
      const payload = {
        task_info: {
          title: cleanTaskTitle,
          description: form.description || "",
          category: form.category.map((id) => Number(id)),
          plan: form.plan.map((id) => Number(id)),
        },
        trigger_event: form.trigger_event,
        match_title: form.matchType === "title" ? form.matchTitle.trim() : null,
        match_category:
          form.matchType === "category" ? Number(form.matchCategory) : null,
        schedule_delay: formatDelayFromMinutes(form.delayMinutes),
      };

      if (editing) {
        await updateAutomaticRule(initialRule.id, payload);
      } else {
        await createAutomaticRule(payload);
      }
      onSaved();
    } catch (err) {
      setError(
        err?.message ||
          (isRTL
            ? "ذخیره قانون خودکار انجام نشد."
            : "Could not save automatic rule."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? t.editAutoRule : t.newAutoRule}
      subtitle={editing ? t.editAutoSub : t.newAutoSub}
      onClose={onClose}
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          {t.generatedTaskTitle}
          <input
            autoFocus
            type="text"
            required
            maxLength={255}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={
              isRTL
                ? "مثلاً: بررسی و ارسال گزارش نهایی"
                : "e.g. Review & submit final report"
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>
            {t.description}{" "}
            <span className="font-normal text-slate-400">({t.optional})</span>
          </span>
          <textarea
            rows="2"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder={t.taskDescPlaceholder}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.categories}{" "}
              <span className="font-normal text-slate-400">({t.optional})</span>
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
                {t.noCategoriesAvail}
              </div>
            )}
          </div>

          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.linkedPlans}{" "}
              <span className="font-normal text-slate-400">({t.optional})</span>
            </span>
            <PlanSearchSelect
              plans={plans}
              value={form.plan}
              onChange={(value) => set("plan", value)}
              lang={lang}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {t.triggerEvent}
            <select
              value={form.trigger_event}
              onChange={(e) => set("trigger_event", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              <option value="created">{t.onTaskCreated}</option>
              <option value="completed">{t.onTaskCompleted}</option>
            </select>
          </label>

          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>{t.matchCondition}</span>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] p-1">
              <button
                type="button"
                onClick={() => set("matchType", "title")}
                className={`rounded-lg py-1.5 text-[10px] font-bold transition ${
                  form.matchType === "title"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                }`}
              >
                {t.matchTitle}
              </button>
              <button
                type="button"
                onClick={() => set("matchType", "category")}
                className={`rounded-lg py-1.5 text-[10px] font-bold transition ${
                  form.matchType === "category"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                }`}
              >
                {t.matchCategory}
              </button>
            </div>
          </div>
        </div>

        {form.matchType === "title" ? (
          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>{t.exactTitle}</span>
            <SearchableSelect
              options={titleOptions}
              value={form.matchTitle || null}
              onChange={(value) => set("matchTitle", value || "")}
              lang={lang}
              placeholder={t.searchTaskTitles}
              emptyText={t.noTaskTitlesFound}
              allowCustom={true}
              required={true}
            />
          </div>
        ) : (
          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>{t.matchingCategory}</span>
            <SearchableSelect
              options={categoryOptions}
              value={form.matchCategory || null}
              onChange={(value) => set("matchCategory", value == null ? "" : String(value))}
              lang={lang}
              placeholder={t.searchCategories}
              emptyText={t.noCategoriesFound}
              required={true}
            />
          </div>
        )}

        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>
            {t.scheduleDelay}{" "}
            <span className="font-normal text-slate-400">({t.optional})</span>
          </span>
          <input
            type="number"
            min="0"
            step="1"
            value={form.delayMinutes}
            onChange={(e) => set("delayMinutes", e.target.value)}
            placeholder={
              isRTL
                ? "مثلاً: ۶۰ (خالی بگذارید = بدون تأخیر)"
                : "e.g. 60 (leave empty for immediate)"
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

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
            {t.cancel}
          </button>
          <button
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            {busy ? (
              t.saving
            ) : (
              <>
                <Check size={16} /> {editing ? t.saveChanges : t.createRule}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
