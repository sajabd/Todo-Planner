import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { getTranslations } from "../../utils/i18n";

export default function SearchableSelect({
  options = [],
  value = null,
  onChange,
  lang = "fa",
  placeholder,
  emptyText,
  allowCustom = false,
  required = false,
}) {
  const t = getTranslations(lang);
  const listId = useId();

  const normalizedOptions = useMemo(
    () =>
      options
        .map((option) => ({
          value: option.value ?? option.id,
          label: option.label ?? option.name ?? option.title ?? "",
          color: option.color,
        }))
        .filter((option) => option.value !== null && option.value !== ""),
    [options]
  );

  const selected = useMemo(
    () =>
      normalizedOptions.find(
        (option) => String(option.value) === String(value)
      ) || null,
    [normalizedOptions, value]
  );

  const displayValue = selected
    ? selected.label
    : value === null || value === undefined || value === ""
      ? ""
      : String(value);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter((option) =>
      String(option.label).toLowerCase().includes(q)
    );
  }, [normalizedOptions, query]);

  const customOption =
    allowCustom &&
    query.trim() &&
    !filteredOptions.some(
      (option) =>
        String(option.label).trim().toLowerCase() ===
        query.trim().toLowerCase()
    )
      ? { value: query.trim(), label: query.trim(), custom: true }
      : null;

  const visibleOptions = customOption
    ? [...filteredOptions, customOption]
    : filteredOptions;

  useEffect(() => {
    setHighlight(0);
  }, [query, open]);

  useEffect(() => {
    function handlePointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  function commit(option) {
    onChange(option.value);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  }

  function clearSelection() {
    onChange(null);
    setQuery("");
    inputRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open && (event.key === "ArrowDown" || event.key === "Enter")) {
      event.preventDefault();
      setQuery("");
      setOpen(true);
      return;
    }
    if (!open) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((index) => Math.min(index + 1, visibleOptions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = visibleOptions[highlight];
      if (option) commit(option);
    } else if (event.key === "Backspace" && !query && value) {
      event.preventDefault();
      onChange(null);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      {required && (
        <input
          type="text"
          required
          value={displayValue}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute h-px w-px opacity-0"
        />
      )}

      <div
        className={`flex min-h-[42px] items-center gap-1.5 rounded-xl border bg-slate-50/70 dark:bg-[#222535] px-3 py-2 transition ${
          open
            ? "border-indigo-500 ring-2 ring-indigo-500/15"
            : "border-slate-300 dark:border-slate-700"
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        <Search
          size={14}
          className="pointer-events-none shrink-0 text-slate-400"
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          autoComplete="off"
          value={open ? query : displayValue}
          placeholder={placeholder || t.searchPlan}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full min-w-0 bg-transparent text-xs font-normal outline-none placeholder:text-slate-400"
        />

        {value ? (
          <button
            type="button"
            aria-label={t.clearSelection}
            title={t.clearSelection}
            onClick={(event) => {
              event.stopPropagation();
              clearSelection();
            }}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white transition"
          >
            <X size={14} />
          </button>
        ) : (
          <ChevronDown
            size={14}
            className="pointer-events-none shrink-0 text-slate-400"
          />
        )}
      </div>

      {open && (
        <div
          id={listId}
          className="absolute z-40 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e2130] shadow-xl"
        >
          <div className="max-h-56 overflow-y-auto p-1">
            {visibleOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-[11px] text-slate-400">
                {emptyText || t.noPlansFound}
              </div>
            ) : (
              visibleOptions.map((option, index) => {
                const isSelected =
                  String(option.value) === String(value);
                const optionLabel = option.custom
                  ? t.useEnteredValue
                    ? t.useEnteredValue.replace("{value}", option.label)
                    : option.label
                  : option.label;

                return (
                  <button
                    key={`${option.custom ? "custom" : "option"}-${String(
                      option.value,
                    )}`}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => commit(option)}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[11px] transition ${
                      index === highlight
                        ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {option.color && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: option.color }}
                      />
                    )}
                    <span className="min-w-0 flex-1 truncate">{optionLabel}</span>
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
