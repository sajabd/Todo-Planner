import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { getTranslations } from "../../utils/i18n";

export function normalizePlanIds(raw) {
  const list = Array.isArray(raw) ? raw : raw == null || raw === "" ? [] : [raw];
  return list
    .map((item) => (typeof item === "object" && item !== null ? item.id : item))
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
}

export default function PlanSearchSelect({
  plans = [],
  value,
  onChange,
  lang = "fa",
  placeholder,
}) {
  const t = getTranslations(lang);
  const listId = useId();

  const selectedIds = useMemo(() => normalizePlanIds(value), [value]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedPlans = useMemo(
    () =>
      selectedIds
        .map((id) => plans.find((plan) => Number(plan.id) === id))
        .filter(Boolean),
    [plans, selectedIds]
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return plans;
    return plans.filter((plan) =>
      String(plan.title || "")
        .toLowerCase()
        .includes(q)
    );
  }, [plans, query]);

  useEffect(() => {
    setHighlight(0);
  }, [query, open]);

  useEffect(() => {
    function handlePointerDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  function togglePlan(planId) {
    const id = Number(planId);
    const next = selectedSet.has(id)
      ? selectedIds.filter((selectedId) => selectedId !== id)
      : [...selectedIds, id];
    onChange(next);
  }

  function clearSelection() {
    onChange([]);
    setQuery("");
    inputRef.current?.focus();
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = options[highlight];
      if (option) {
        togglePlan(option.id);
        setQuery("");
      }
    } else if (
      e.key === "Backspace" &&
      !query &&
      selectedIds.length > 0
    ) {
      e.preventDefault();
      onChange(selectedIds.slice(0, -1));
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <div
        className={`flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-xl border bg-slate-50/70 dark:bg-[#222535] p-1.5 transition ${
          open
            ? "border-indigo-500 ring-2 ring-indigo-500/15"
            : "border-slate-300 dark:border-slate-700"
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        {selectedPlans.map((plan) => (
          <span
            key={plan.id}
            className="inline-flex max-w-full items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-200"
          >
            <span className="truncate">{plan.title}</span>
            <button
              type="button"
              aria-label={`${t.clearSelection}: ${plan.title}`}
              title={t.clearSelection}
              onClick={(e) => {
                e.stopPropagation();
                togglePlan(plan.id);
              }}
              className="grid h-4 w-4 shrink-0 place-items-center rounded text-indigo-500 hover:bg-indigo-200/70 hover:text-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-800 dark:hover:text-white transition"
            >
              <X size={11} />
            </button>
          </span>
        ))}

        <div className="relative min-w-[90px] flex-1">
          <Search
            size={14}
            className="pointer-events-none absolute start-2 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            autoComplete="off"
            value={query}
            placeholder={placeholder || t.searchPlan}
            onFocus={() => {
              setQuery("");
              setOpen(true);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent ps-7 pe-1 py-1.5 text-xs font-normal outline-none placeholder:text-slate-400"
          />
        </div>

        {selectedIds.length > 0 ? (
          <button
            type="button"
            aria-label={t.clearSelection}
            title={t.clearSelection}
            onClick={(e) => {
              e.stopPropagation();
              clearSelection();
            }}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white transition"
          >
            <X size={14} />
          </button>
        ) : (
          <ChevronDown
            size={14}
            className="pointer-events-none me-1 shrink-0 text-slate-400"
          />
        )}
      </div>

      {open && (
        <div
          id={listId}
          className="absolute z-40 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e2130] shadow-xl"
        >
          <div className="max-h-56 overflow-y-auto p-1">
            {options.length === 0 ? (
              <div className="px-3 py-4 text-center text-[11px] text-slate-400">
                {t.noPlansFound}
              </div>
            ) : (
              options.map((option, index) => {
                const isSelected = selectedSet.has(Number(option.id));
                return (
                  <button
                    key={option.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => togglePlan(option.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-[11px] transition ${
                      index === highlight
                        ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="truncate">{option.title}</span>
                    {isSelected && <Check size={14} className="shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
