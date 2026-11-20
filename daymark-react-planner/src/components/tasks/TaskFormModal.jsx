import React, { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import { createTask, updateTask } from "../../api";
import { toLocalDateTimeInput } from "../../utils/dateUtils";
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
}) {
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
        await updateTask(initialTask.id, body);
      } else {
        await createTask(body);
      }
      onSaved();
    } catch (err) {
      setError(err.message || "Could not save this task.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? "Edit task" : "New task"}
      subtitle={
        editing
          ? "Update your task details or schedule."
          : "Add a concrete task to move your goals forward."
      }
      onClose={onClose}
    >
      <form className="grid gap-4" onSubmit={submit}>
        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          Task title
          <input
            autoFocus
            maxLength={255}
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Draft project outline"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>
            Description{" "}
            <span className="font-normal text-slate-400">Optional</span>
          </span>
          <textarea
            rows="3"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Any extra notes or context?"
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
            <span>
              Start time{" "}
              <span className="font-normal text-slate-400">Optional</span>
            </span>
            <input
              type="datetime-local"
              value={form.start_time}
              onChange={(e) => set("start_time", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              End time{" "}
              <span className="font-normal text-slate-400">Optional</span>
            </span>
            <input
              type="datetime-local"
              value={form.end_time}
              onChange={(e) => set("end_time", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>
        </div>

        {editing && (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Status
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              <option value="planned">Planned</option>
              <option value="completed">Completed</option>
            </select>
          </label>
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
                <Check size={16} /> {editing ? "Save changes" : "Create task"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}