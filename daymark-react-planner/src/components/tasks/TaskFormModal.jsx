import React, { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import { createTask, updateTask } from "../../api";
import {
  formatMinutesAsDuration,
  parseDurationMinutes,
  toLocalDateTimeInput,
} from "../../utils/dateUtils";
import { getTranslations } from "../../utils/i18n";
import { LocalizedDateTimeInput } from "../common/JalaliDatePicker";
import Modal from "../common/Modal";

function normalizeCategoryIds(rawCategory) {
  if (!Array.isArray(rawCategory)) return [];
  return rawCategory
    .map((item) => (typeof item === "object" && item !== null ? item.id : item))
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

function formatInputDateTime(value) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return value;
  }
  return toLocalDateTimeInput(value);
}

export default function TaskFormModal({
  initialTask,
  categories,
  plans,
  onClose,
  onSaved,
  lang = "fa",
}) {
  const t = getTranslations(lang);

  const [form, setForm] = useState(() => {
    if (initialTask) {
      return {
        title: initialTask.task_info?.title || "",
        description: initialTask.task_info?.description || "",
        category: normalizeCategoryIds(initialTask.task_info?.category),
        plan: initialTask.task_info?.plan || "",
        status: initialTask.status || "planned",
        start_time: formatInputDateTime(initialTask.start_time),
        end_time: formatInputDateTime(initialTask.end_time),
        actual_duration_minutes: parseDurationMinutes(
          initialTask.actual_duration,
        ),
      };
    }
    return {
      title: "",
      description: "",
      category: [],
      plan: "",
      status: "planned",
      start_time: "",
      end_time: "",
      actual_duration_minutes: "",
    };
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editing = Boolean(initialTask?.id);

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

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = {
        task_info: {
          title: form.title.trim(),
          description: form.description || "",
          category: form.category.map((id) => Number(id)),
          plan: form.plan ? Number(form.plan) : null,
        },
        status: editing ? form.status : "planned",
        start_time: form.start_time
          ? new Date(form.start_time).toISOString()
          : null,
        end_time: form.end_time ? new Date(form.end_time).toISOString() : null,
      };
      if (editing) {
        body.actual_duration =
          form.status === "completed"
            ? formatMinutesAsDuration(form.actual_duration_minutes)
            : null;
        await updateTask(initialTask.id, body);
      } else {
        await createTask(body);
      }
      onSaved();
    } catch (err) {
      setError(
        err.message ||
          (lang === "fa"
            ? "ذخیره این کار انجام نشد."
            : "Could not save this task.")
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? t.editTask : t.newTask}
      subtitle={editing ? t.editTaskSub : t.newTaskSub}
      onClose={onClose}
    >
      <form className="grid gap-4" onSubmit={submit}>
        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          {t.taskTitle}
          <input
            autoFocus
            maxLength={255}
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={t.taskTitlePlaceholder}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>
            {t.description}{" "}
            <span className="font-normal text-slate-400">({t.optional})</span>
          </span>
          <textarea
            rows="3"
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

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.linkedPlan}{" "}
              <span className="font-normal text-slate-400">({t.optional})</span>
            </span>
            <select
              value={form.plan}
              onChange={(e) => set("plan", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              <option value="">{t.none}</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.startTime}{" "}
              <span className="font-normal text-slate-400">({t.optional})</span>
            </span>
            <LocalizedDateTimeInput
              lang={lang}
              value={form.start_time}
              onChange={(val) => set("start_time", val)}
            />
          </div>

          <div className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.endTime}{" "}
              <span className="font-normal text-slate-400">({t.optional})</span>
            </span>
            <LocalizedDateTimeInput
              lang={lang}
              value={form.end_time}
              onChange={(val) => set("end_time", val)}
            />
          </div>
        </div>

        {editing && (
          <>
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t.status}
              <select
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              >
                <option value="planned">{t.planned}</option>
                <option value="completed">{t.completed}</option>
              </select>
            </label>

            {form.status === "completed" && (
              <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>
                  {t.actualDurationMinutes}{" "}
                  <span className="font-normal text-slate-400">
                    ({t.optional})
                  </span>
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.actual_duration_minutes}
                  onChange={(e) =>
                    set("actual_duration_minutes", e.target.value)
                  }
                  placeholder={t.actualDurationPlaceholder}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
                />
                <span className="text-[10px] font-normal text-slate-400">
                  {t.actualDurationHint}
                </span>
              </label>
            )}
          </>
        )}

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
                <Check size={16} /> {editing ? t.saveChanges : t.createTask}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
