import { useEffect, useState } from "react";
import { deletePlan, getPlan, getPlans, updatePlan } from "../api";
import { currentYear } from "../utils/constants";
import {
  dateString,
  getWeeksInJalaliMonth,
  getWeeksInMonth,
  normalizePlan,
} from "../utils/dateUtils";

export function usePlans(
  authenticated,
  refreshKey,
  weekMonth,
  setNotice,
  lang = "fa",
  jalaliWeekPeriod = null
) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authenticated) {
      setPlans([]);
      return;
    }
    let live = true;

    async function loadAll() {
      setLoading(true);
      setError("");
      try {
        const requests = [];
        for (let y = currentYear - 1; y <= currentYear + 1; y++) {
          requests.push(getPlans({ type: "yearly", year: y }));
        }
        for (let y = currentYear - 1; y <= currentYear + 1; y++) {
          for (let m = 1; m <= 12; m++) {
            requests.push(getPlans({ type: "monthly", year: y, month: m }));
          }
        }
        const weekDates =
          lang === "fa" && jalaliWeekPeriod
            ? getWeeksInJalaliMonth(jalaliWeekPeriod.jy, jalaliWeekPeriod.jm)
            : getWeeksInMonth(weekMonth.getFullYear(), weekMonth.getMonth());

        for (const w of weekDates) {
          requests.push(
            getPlans({ type: "weekly", start_date: dateString(w.start) })
          );
        }

        const results = await Promise.allSettled(requests);
        if (!live) return;

        const byId = new Map();
        for (const result of results) {
          if (result.status === "fulfilled" && Array.isArray(result.value)) {
            for (const p of result.value) {
              byId.set(p.id, normalizePlan(p));
            }
          }
        }

        const enriched = await Promise.allSettled(
          [...byId.values()].map(async (p) => {
            if (!p.id) return p;
            try {
              return normalizePlan(await getPlan(p.id));
            } catch {
              return p;
            }
          })
        );
        if (!live) return;

        const final = new Map();
        for (const result of enriched) {
          if (result.status === "fulfilled") {
            final.set(result.value.id, result.value);
          }
        }
        setPlans([...final.values()]);

        const failures = results.filter((r) => r.status === "rejected");
        if (failures.length === results.length) {
          setError(
            failures[0]?.reason?.message ||
              (lang === "fa"
                ? "خطا در بارگذاری برنامه‌ها."
                : "Could not load plans.")
          );
        } else {
          setError("");
        }
      } catch (err) {
        if (live)
          setError(
            err.message ||
              (lang === "fa"
                ? "خطا در بارگذاری برنامه‌ها."
                : "Could not load plans.")
          );
      } finally {
        if (live) setLoading(false);
      }
    }

    loadAll();
    return () => {
      live = false;
    };
  }, [authenticated, refreshKey, weekMonth, lang, jalaliWeekPeriod]);

  async function removePlan(plan, onSuccess) {
    const msg =
      lang === "fa"
        ? `آیا از حذف «${plan.title}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
        : `Delete “${plan.title}”? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    try {
      await deletePlan(plan.id);
      setNotice(lang === "fa" ? "برنامه حذف شد." : "Plan deleted.");
      onSuccess();
    } catch (err) {
      setNotice(
        err.message ||
          (lang === "fa" ? "حذف برنامه انجام نشد." : "Could not delete plan.")
      );
    }
  }

  async function togglePlanStatus(plan, onSuccess) {
    try {
      const detail = await getPlan(plan.id);
      await updatePlan(plan.id, {
        ...detail,
        status: detail.status === "completed" ? "planned" : "completed",
      });
      onSuccess();
    } catch (err) {
      setNotice(
        err.message ||
          (lang === "fa"
            ? "تغییر وضعیت برنامه انجام نشد."
            : "Could not update plan status.")
      );
    }
  }

  return {
    plans,
    loading,
    error,
    removePlan,
    togglePlanStatus,
  };
}
