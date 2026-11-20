import React, { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import { createPlan, getPlan, updatePlan } from "../../api";
import { currentYear, emptyPlanForm, monthNames, today } from "../../utils/constants";
import { dateString, getPlanRange } from "../../utils/dateUtils";
import Modal from "../common/Modal";

export default function PlanFormModal({
  initialPlan,
  planType,
  initialYear,
  initialMonth,
  initialWeek,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(() => {
    if (initialPlan) {
      return {
        ...emptyPlanForm,
        ...initialPlan,
        year: parseInt(
          (initialPlan.start_date || `${currentYear}-01-01`).slice(0, 4),
          10
        ),
        month: parseInt(
          (initialPlan.start_date || `${currentYear}-01-01`).slice(5, 7),
          10
        ),
      };
    }
    const range = getPlanRange(
      planType,
      initialYear || currentYear,
      initialMonth || today.getMonth() + 1,
      initialWeek || dateString(today)
    );
    return {
      ...emptyPlanForm,
      plan_type: planType,
      year: initialYear || currentYear,
      month: initialMonth || today.getMonth() + 1,
      ...range,
    };
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editing = Boolean(initialPlan);
  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = {
        title: form.title.trim(),
        description: form.description || "",
        plan_type: form.plan_type,
        status: form.status,
        priority: form.priority,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
      };
      if (form.plan_type === "yearly") body.year = Number(form.year);
      if (form.plan_type === "monthly") {
        body.year = Number(form.year);
        body.month = Number(form.month);
      }
      if (editing) {
        const detail = await getPlan(initialPlan.id);
        await updatePlan(initialPlan.id, { ...detail, ...body });
      } else {
        await createPlan(body);
      }
      onSaved();
    } catch (err) {
      setError(err.message || "Could not save this plan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? "Edit plan" : `New ${form.plan_type} plan`}
      subtitle={
        editing
          ? "Make a few changes to your plan."
          : "Give this plan a clear name and a place in your timeline."
      }
      onClose={onClose}
    >
      <form className="grid gap-4" onSubmit={submit}>
        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          Plan title
          <input
            autoFocus
            maxLength={200}
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Learn a new skill"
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
            placeholder="What does success look like?"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        {!editing && form.plan_type === "yearly" && (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Year
            <input
              type="number"
              min="1900"
              max="2200"
              required
              value={form.year}
              onChange={(e) => {
                set("year", e.target.value);
                set("start_date", `${e.target.value}-01-01`);
                set("end_date", `${e.target.value}-12-31`);
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>
        )}

        {!editing && form.plan_type === "monthly" && (
          <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Year
              <input
                type="number"
                min="1900"
                max="2200"
                value={form.year}
                onChange={(e) => {
                  const r = getPlanRange("monthly", e.target.value, form.month);
                  setForm((old) => ({ ...old, ...r, year: e.target.value }));
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              />
            </label>
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Month
              <select
                value={form.month}
                onChange={(e) => {
                  const r = getPlanRange("monthly", form.year, e.target.value);
                  setForm((old) => ({ ...old, ...r, month: e.target.value }));
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              >
                {monthNames.map((m, i) => (
                  <option value={i + 1} key={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {form.plan_type === "weekly" && (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Week starting
            <input
              type="date"
              required
              value={form.start_date || ""}
              onChange={(e) => {
                const r = getPlanRange("weekly", currentYear, 1, e.target.value);
                setForm((old) => ({ ...old, ...r, start_date: r.start_date }));
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>
        )}

        {editing && (
          <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Start date
              <input
                type="date"
                value={form.start_date || ""}
                onChange={(e) => set("start_date", e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              />
            </label>
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              End date
              <input
                type="date"
                value={form.end_date || ""}
                onChange={(e) => set("end_date", e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Priority
            <select
              value={form.priority}
              onChange={(e) => set("priority", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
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
                <Check size={16} /> {editing ? "Save changes" : "Create plan"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
