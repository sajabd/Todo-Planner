import React, { useEffect, useState } from "react";
import {
  Clock3,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import {
  deletePeriodicRule,
  getPeriodicRules,
  updatePeriodicRule,
} from "../../api/periodicRules";
import {
  GREGORIAN_MONTH_NAMES_EN,
  JALALI_MONTH_NAMES,
  PYTHON_WEEKDAY_NAME_MAP_EN,
  PYTHON_WEEKDAY_NAME_MAP_FA,
  fmtNum,
  getTranslations,
} from "../../utils/i18n";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import PeriodicRuleFormModal from "./PeriodicRuleFormModal";
import { normalizePlanIds } from "../common/PlanSearchSelect";

function describeSchedule(rule, lang = "fa") {
  const t = getTranslations(lang);
  const isRTL = lang === "fa";
  const timeStr = fmtNum((rule.time_of_day || "00:00").slice(0, 5), lang);
  const weekdaysMap = isRTL
    ? PYTHON_WEEKDAY_NAME_MAP_FA
    : PYTHON_WEEKDAY_NAME_MAP_EN;
  const monthsList = isRTL ? JALALI_MONTH_NAMES : GREGORIAN_MONTH_NAMES_EN;

  if (rule.frequency === "daily") {
    return isRTL ? `هر روز ساعت ${timeStr}` : `Every day at ${timeStr}`;
  }
  if (rule.frequency === "weekly") {
    const dayName = weekdaysMap[rule.weekday] || (isRTL ? "هفتگی" : "Weekly");
    return isRTL
      ? `هر هفته ${dayName} ساعت ${timeStr}`
      : `Every ${dayName} at ${timeStr}`;
  }
  if (rule.frequency === "monthly") {
    const dom = fmtNum(rule.day_of_month || 1, lang);
    return isRTL
      ? `هر ماه روز ${dom}ام ساعت ${timeStr}`
      : `Monthly on day ${dom} at ${timeStr}`;
  }
  if (rule.frequency === "yearly") {
    const monthName = monthsList[(rule.month || 1) - 1] || "";
    const dom = fmtNum(rule.day_of_month || 1, lang);
    return isRTL
      ? `هر سال ${dom} ${monthName} ساعت ${timeStr}`
      : `Yearly on ${monthName} ${dom} at ${timeStr}`;
  }
  return `${t.frequency}: ${rule.frequency}`;
}

export default function PeriodicRulesView({
  categories = [],
  plans = [],
  onTasksChanged,
  onNotice,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  const isRTL = lang === "fa";

  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalRule, setModalRule] = useState(undefined);

  async function loadRules() {
    setLoading(true);
    setError("");
    try {
      const data = await getPeriodicRules();
      setRules(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.message ||
          (isRTL
            ? "خطا در دریافت قوانین دوره‌ای."
            : "Could not load periodic rules.")
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRules();
  }, []);

  async function handleDelete(rule) {
    const title = rule.task_info?.title || (isRTL ? "این قانون" : "this rule");
    const confirmMsg = isRTL
      ? `آیا از حذف قانون دوره‌ای «${title}» مطمئن هستید؟ کارهای قبلی ایجادشده حفظ می‌شوند.`
      : `Delete periodic rule “${title}”? Existing generated tasks will remain.`;
    if (!window.confirm(confirmMsg)) return;
    try {
      await deletePeriodicRule(rule.id);
      onNotice?.(isRTL ? "قانون دوره‌ای حذف شد." : "Periodic rule deleted.");
      await loadRules();
      onTasksChanged?.();
    } catch (err) {
      onNotice?.(
        err?.message ||
          (isRTL
            ? "حذف قانون دوره‌ای انجام نشد."
            : "Could not delete periodic rule.")
      );
    }
  }

  async function handleToggleActive(rule) {
    try {
      await updatePeriodicRule(rule.id, { is_active: !rule.is_active });
      onNotice?.(
        !rule.is_active
          ? isRTL
            ? "قانون دوره‌ای فعال شد."
            : "Periodic rule activated."
          : isRTL
          ? "قانون دوره‌ای متوقف شد."
          : "Periodic rule paused."
      );
      await loadRules();
      onTasksChanged?.();
    } catch (err) {
      onNotice?.(
        err?.message ||
          (isRTL
            ? "تغییر وضعیت قانون انجام نشد."
            : "Could not update periodic rule.")
      );
    }
  }

  const freqLabel = (freq) =>
    freq === "daily"
      ? t.daily
      : freq === "weekly"
      ? t.weekly
      : freq === "monthly"
      ? t.monthly
      : freq === "yearly"
      ? t.yearlyFreq
      : freq;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            {t.recurringSchedule}
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            {t.periodicRulesTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.rulesCount(fmtNum(rules.length, lang))}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalRule(null)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 max-md:self-stretch transition"
        >
          <Plus size={17} /> {t.newPeriodicRule}
        </button>
      </div>

      {loading ? (
        <LoadingState text={t.loadingPeriodic} lang={lang} />
      ) : error ? (
        <ErrorState
          title={t.errorPeriodic}
          error={error}
          onRetry={loadRules}
          lang={lang}
        />
      ) : !rules.length ? (
        <EmptyState
          icon={Repeat}
          title={t.noPeriodicTitle}
          text={t.noPeriodicText}
          actionLabel={t.createPeriodicRule}
          onAction={() => setModalRule(null)}
          lang={lang}
        />
      ) : (
        <div className="grid gap-3">
          {rules.map((rule) => {
            const info =
              rule.task_info && typeof rule.task_info === "object"
                ? rule.task_info
                : {};
            const catIds = Array.isArray(info.category)
              ? info.category.map((c) =>
                  typeof c === "object" && c !== null ? Number(c.id) : Number(c)
                )
              : [];
            const ruleCategories = categories.filter((c) =>
              catIds.includes(Number(c.id))
            );
            const rulePlanIds = normalizePlanIds(info.plan);
            const rulePlans = plans.filter((p) =>
              rulePlanIds.includes(Number(p.id))
            );

            return (
              <article
                key={rule.id}
                className={`flex items-start justify-between gap-4 rounded-xl border bg-white dark:bg-[#1e2130] p-4 transition ${
                  rule.is_active
                    ? "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    : "border-slate-200/70 dark:border-slate-800/70 opacity-70"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span
                    className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                      rule.is_active
                        ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "bg-slate-100 text-slate-400 dark:bg-slate-800"
                    }`}
                  >
                    <Repeat size={17} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 break-words">
                        {info.title || (isRTL ? "بدون عنوان" : "Untitled")}
                      </h3>

                      <span className="inline-flex items-center rounded bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-[9px] font-bold capitalize text-indigo-600 dark:text-indigo-300">
                        {freqLabel(rule.frequency)}
                      </span>

                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-[9px] font-bold ${
                          rule.is_active
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {rule.is_active ? t.active : t.paused}
                      </span>

                      {ruleCategories.map((cat) => (
                        <span
                          key={cat.id}
                          className="inline-flex items-center rounded px-2 py-0.5 text-[9px] font-bold"
                          style={{
                            background: cat.color ? `${cat.color}22` : "#efedff",
                            color: cat.color || "#6558d9",
                          }}
                        >
                          {cat.name}
                        </span>
                      ))}

                      {rulePlans.map((plan) => (
                        <span
                          key={plan.id}
                          className="inline-flex items-center rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[9px] font-bold text-slate-600 dark:text-slate-300"
                        >
                          {plan.title}
                        </span>
                      ))}
                    </div>

                    {info.description && (
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 break-words">
                        {info.description}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={13} />
                        {describeSchedule(rule, lang)}
                      </span>
                      {rule.duration && (
                        <span>
                          ·{" "}
                          {isRTL
                            ? `مدت: ${fmtNum(rule.duration, "fa")}`
                            : `Duration: ${rule.duration}`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 text-slate-400">
                  <button
                    type="button"
                    title={
                      rule.is_active
                        ? isRTL
                          ? "توقف قانون"
                          : "Pause rule"
                        : isRTL
                        ? "فعال‌سازی قانون"
                        : "Activate rule"
                    }
                    onClick={() => handleToggleActive(rule)}
                    className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
                  >
                    {rule.is_active ? (
                      <PauseCircle size={16} />
                    ) : (
                      <PlayCircle size={16} />
                    )}
                  </button>

                  <button
                    type="button"
                    title={isRTL ? "ویرایش قانون" : "Edit rule"}
                    onClick={() => setModalRule(rule)}
                    className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    title={isRTL ? "حذف قانون" : "Delete rule"}
                    onClick={() => handleDelete(rule)}
                    className="inline-grid h-8 w-8 place-items-center rounded-lg hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 transition"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalRule !== undefined && (
        <PeriodicRuleFormModal
          initialRule={modalRule}
          categories={categories}
          plans={plans}
          onClose={() => setModalRule(undefined)}
          onSaved={async () => {
            setModalRule(undefined);
            onNotice?.(
              isRTL ? "قانون دوره‌ای ذخیره شد." : "Periodic rule saved."
            );
            await loadRules();
            onTasksChanged?.();
          }}
          lang={lang}
        />
      )}
    </div>
  );
}
