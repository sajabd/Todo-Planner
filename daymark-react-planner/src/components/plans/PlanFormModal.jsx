import React, { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import { createPlan, getPlan, updatePlan } from "../../api";
import {
  emptyPlanForm,
  getCurrentCalendarMonth,
  getCurrentCalendarYear,
  getMonthNames,
  today,
} from "../../utils/constants";
import {
  dateString,
  getPlanCalendarYearMonth,
  getPlanRange,
  isoFromJalaliParts,
} from "../../utils/dateUtils";
import { fmtNum, getTranslations } from "../../utils/i18n";
import { LocalizedDateInput } from "../common/JalaliDatePicker";
import Modal from "../common/Modal";

function toGregorianIsoIfJalali(dateStr, lang) {
  if (!dateStr) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).slice(0, 10));
  if (!match) return dateStr;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (lang === "fa" && y <= 1500) {
    return isoFromJalaliParts(y, m, d);
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export default function PlanFormModal({
  initialPlan,
  planType,
  initialYear,
  initialMonth,
  initialWeek,
  onClose,
  onSaved,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  const monthsList = getMonthNames(lang);
  const defaultYear = initialYear || getCurrentCalendarYear(lang);
  const defaultMonth = initialMonth || getCurrentCalendarMonth(lang);

  const [form, setForm] = useState(() => {
    if (initialPlan) {
      const ym = getPlanCalendarYearMonth(initialPlan, lang);
      return {
        ...emptyPlanForm,
        ...initialPlan,
        year: ym.year,
        month: ym.month,
      };
    }
    const range = getPlanRange(
      planType,
      defaultYear,
      defaultMonth,
      initialWeek || dateString(today),
      lang,
    );
    return {
      ...emptyPlanForm,
      plan_type: planType,
      year: defaultYear,
      month: defaultMonth,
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
      const parsedYear = Number(form.year) || defaultYear;
      const parsedMonth = Number(form.month) || defaultMonth;
      const gregorianStart = toGregorianIsoIfJalali(form.start_date, lang);
      const gregorianEnd = toGregorianIsoIfJalali(form.end_date, lang);

      const body = {
        title: form.title.trim(),
        description: form.description || "",
        plan_type: form.plan_type,
        status: form.status,
        priority: form.priority,
        start_date: gregorianStart || null,
        end_date: gregorianEnd || null,
      };

      if (form.plan_type === "yearly") {
        body.year = parsedYear;
      } else if (form.plan_type === "monthly") {
        body.year = parsedYear;
        body.month = parsedMonth;
      } else if (form.plan_type === "weekly" && !editing) {
        const range = getPlanRange(
          "weekly",
          parsedYear,
          parsedMonth,
          gregorianStart || dateString(today),
          lang,
        );
        body.start_date = range.start_date || gregorianStart || null;
        body.end_date = range.end_date || gregorianEnd || null;
      }

      if (editing) {
        const detail = await getPlan(initialPlan.id);
        await updatePlan(initialPlan.id, { ...detail, ...body });
      } else {
        await createPlan(body);
      }
      onSaved();
    } catch (err) {
      setError(
        err.message ||
          (lang === "fa"
            ? "ذخیره برنامه انجام نشد."
            : "Could not save this plan."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? t.editPlan : t.newPlanType(form.plan_type)}
      subtitle={editing ? t.editPlanSub : t.newPlanSub}
      onClose={onClose}
    >
      <form className="grid gap-4" onSubmit={submit}>
        <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          {t.planTitle}
          <input
            autoFocus
            maxLength={200}
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={t.planTitlePlaceholder}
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
            placeholder={t.planDescPlaceholder}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
          />
        </label>

        {!editing && form.plan_type === "yearly" && (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {t.year}
            <input
              type="number"
              min={lang === "fa" ? "1350" : "1900"}
              max={lang === "fa" ? "1500" : "2200"}
              required
              value={form.year}
              onChange={(e) => {
                const y = e.target.value;
                const r = getPlanRange(
                  "yearly",
                  Number(y) || defaultYear,
                  1,
                  null,
                  lang,
                );
                setForm((old) => ({ ...old, year: y, ...r }));
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>
        )}

        {!editing && form.plan_type === "monthly" && (
          <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t.year}
              <input
                type="number"
                min={lang === "fa" ? "1350" : "1900"}
                max={lang === "fa" ? "1500" : "2200"}
                value={form.year}
                onChange={(e) => {
                  const y = e.target.value;
                  const r = getPlanRange(
                    "monthly",
                    Number(y) || defaultYear,
                    Number(form.month) || defaultMonth,
                    null,
                    lang,
                  );
                  setForm((old) => ({ ...old, ...r, year: y }));
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              />
            </label>
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t.month}
              <select
                value={form.month}
                onChange={(e) => {
                  const m = e.target.value;
                  const r = getPlanRange(
                    "monthly",
                    Number(form.year) || defaultYear,
                    Number(m) || defaultMonth,
                    null,
                    lang,
                  );
                  setForm((old) => ({ ...old, ...r, month: m }));
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
              >
                {monthsList.map((m, i) => (
                  <option value={i + 1} key={m}>
                    {fmtNum(i + 1, lang)} — {m}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {form.plan_type === "weekly" && (
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {t.weekStarting}
            <LocalizedDateInput
              required
              lang={lang}
              value={form.start_date || ""}
              onChange={(val) => {
                const iso = toGregorianIsoIfJalali(val, lang);
                const r = getPlanRange(
                  "weekly",
                  Number(form.year) || defaultYear,
                  Number(form.month) || defaultMonth,
                  iso,
                  lang,
                );
                setForm((old) => ({
                  ...old,
                  ...r,
                  start_date: r.start_date || iso,
                }));
              }}
            />
          </label>
        )}

        {editing && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t.startDate}
              <LocalizedDateInput
                lang={lang}
                value={form.start_date || ""}
                onChange={(val) =>
                  set("start_date", toGregorianIsoIfJalali(val, lang))
                }
              />
            </label>
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t.endDate}
              <LocalizedDateInput
                lang={lang}
                value={form.end_date || ""}
                onChange={(val) =>
                  set("end_date", toGregorianIsoIfJalali(val, lang))
                }
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 max-xs:grid-cols-1">
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {t.priority}
            <select
              value={form.priority}
              onChange={(e) => set("priority", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            >
              <option value="low">{t.low}</option>
              <option value="medium">{t.medium}</option>
              <option value="high">{t.high}</option>
            </select>
          </label>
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
                <Check size={16} /> {editing ? t.saveChanges : t.createPlan}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
