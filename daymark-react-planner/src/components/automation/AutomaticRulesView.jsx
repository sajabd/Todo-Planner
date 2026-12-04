import React, { useEffect, useState } from "react";
import { Clock3, Pencil, Plus, Trash2, Zap } from "lucide-react";
import {
  deleteAutomaticRule,
  getAutomaticRules,
} from "../../api/automaticRules";
import { fmtNum, getTranslations } from "../../utils/i18n";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import AutomaticRuleFormModal from "./AutomaticRuleFormModal";

export default function AutomaticRulesView({
  categories = [],
  plans = [],
  tasks = [],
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
      const data = await getAutomaticRules();
      setRules(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.message ||
          (isRTL
            ? "خطا در بارگذاری قوانین خودکار."
            : "Could not load automatic rules."),
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRules();
  }, []);

  async function handleDelete(rule) {
    const label = rule.task_info?.title || (isRTL ? "این قانون" : "this rule");
    const confirmMsg = isRTL
      ? `آیا از حذف قانون خودکار برای «${label}» مطمئن هستید؟`
      : `Delete automatic rule for “${label}”?`;
    if (!window.confirm(confirmMsg)) return;
    try {
      await deleteAutomaticRule(rule.id);
      onNotice?.(isRTL ? "قانون خودکار حذف شد." : "Automatic rule deleted.");
      await loadRules();
    } catch (err) {
      onNotice?.(
        err?.message ||
          (isRTL
            ? "حذف قانون خودکار انجام نشد."
            : "Could not delete automatic rule."),
      );
    }
  }

  function resolveCategoryName(catField) {
    if (!catField) return null;
    if (typeof catField === "object" && catField.name) return catField.name;
    const found = categories.find((c) => Number(c.id) === Number(catField));
    return found ? found.name : `#${catField}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
        <div>
          <span className="text-[10px] font-bold tracking-[1.45px] text-slate-400">
            {t.workflowAutomation}
          </span>
          <h1 className="mt-2 mb-1.5 font-display text-3xl font-extrabold tracking-tight">
            {t.automaticRulesTitle}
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
          <Plus size={17} /> {t.newRule}
        </button>
      </div>

      {loading ? (
        <LoadingState text={t.loadingAuto} lang={lang} />
      ) : error ? (
        <ErrorState
          title={t.errorAuto}
          error={error}
          onRetry={loadRules}
          lang={lang}
        />
      ) : !rules.length ? (
        <EmptyState
          icon={Zap}
          title={t.noAutoTitle}
          text={t.noAutoText}
          actionLabel={t.createRule}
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
            const matchedCategory = resolveCategoryName(rule.match_category);
            const triggerLabel =
              rule.trigger_event === "created"
                ? t.onTaskCreated
                : t.onTaskCompleted;

            return (
              <article
                key={rule.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2130] p-4 transition hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                    <Zap size={17} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-[9px] font-bold text-indigo-600 dark:text-indigo-300">
                        {triggerLabel}
                      </span>

                      {rule.match_title && (
                        <span className="inline-flex items-center rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[9px] font-bold text-slate-700 dark:text-slate-200">
                          {isRTL
                            ? `عنوان: «${rule.match_title}»`
                            : `Title: “${rule.match_title}”`}
                        </span>
                      )}

                      {matchedCategory && (
                        <span className="inline-flex items-center rounded bg-purple-50 dark:bg-purple-950/50 px-2 py-0.5 text-[9px] font-bold text-purple-600 dark:text-purple-300">
                          {isRTL
                            ? `دسته‌بندی: ${matchedCategory}`
                            : `Category: ${matchedCategory}`}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                      <span className="text-slate-400 font-normal">
                        {t.createsTask}
                      </span>
                      <span>
                        {info.title ||
                          (isRTL ? "کار بدون عنوان" : "Untitled Task")}
                      </span>
                    </div>

                    {info.description && (
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 break-words">
                        {info.description}
                      </p>
                    )}

                    {rule.schedule_delay && (
                      <div className="mt-2 inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <Clock3 size={12} />
                        <span>
                          {isRTL
                            ? `تأخیر: ${fmtNum(rule.schedule_delay, "fa")}`
                            : `Delay: ${rule.schedule_delay}`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 text-slate-400">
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
        <AutomaticRuleFormModal
          initialRule={modalRule}
          categories={categories}
          plans={plans}
          tasks={tasks}
          onClose={() => setModalRule(undefined)}
          onSaved={async () => {
            setModalRule(undefined);
            onNotice?.(
              isRTL ? "قانون خودکار ذخیره شد." : "Automatic rule saved.",
            );
            await loadRules();
          }}
          lang={lang}
        />
      )}
    </div>
  );
}
