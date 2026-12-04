import React, { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  dateToJalali,
  jalaliMonthLength,
  jalaliToDate,
  jalaliToGregorian,
  toPersianDigits,
} from "../../utils/jalali";
import {
  JALALI_MONTH_NAMES,
  WEEKDAYS_SHORT_FA,
} from "../../utils/i18n";
import { today } from "../../utils/constants";

function parseIsoDate(isoDate) {
  if (!isoDate) return null;
  const parts = String(isoDate).slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return { gy: parts[0], gm: parts[1], gd: parts[2] };
}

function jalaliToIso(jy, jm, jd) {
  const { gy, gm, gd } = jalaliToGregorian(Number(jy), Number(jm), Number(jd));
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

function shiftJalaliMonth(view, delta) {
  const next = view.jm - 1 + delta;
  const yearShift = Math.floor(next / 12);
  const month = ((next % 12) + 12) % 12 + 1;
  return { jy: view.jy + yearShift, jm: month };
}

export function LocalizedDateInput({
  value = "",
  onChange,
  lang = "fa",
  required = false,
  allowClear = true,
}) {
  const todayJ = useMemo(() => dateToJalali(today), []);
  const todayIso = useMemo(() => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(
      today.getDate(),
    )}`;
  }, []);

  const parsed = useMemo(() => parseIsoDate(value), [value]);
  const selectedJ = useMemo(() => {
    if (!parsed) return null;
    const date = new Date(parsed.gy, parsed.gm - 1, parsed.gd, 12);
    // Ignore impossible dates such as 2026-02-30, which JS would roll over.
    if (
      date.getFullYear() !== parsed.gy ||
      date.getMonth() !== parsed.gm - 1 ||
      date.getDate() !== parsed.gd
    ) {
      return null;
    }
    return dateToJalali(date);
  }, [parsed]);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() =>
    selectedJ
      ? { jy: selectedJ.jy, jm: selectedJ.jm }
      : { jy: todayJ.jy, jm: todayJ.jm },
  );
  const rootRef = useRef(null);

  useEffect(() => {
    if (selectedJ) {
      setView({ jy: selectedJ.jy, jm: selectedJ.jm });
    }
  }, [selectedJ?.jy, selectedJ?.jm]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const days = useMemo(() => {
    const firstDay = jalaliToDate(view.jy, view.jm, 1);
    const leadingBlanks = (firstDay.getDay() + 1) % 7;
    const monthLength = jalaliMonthLength(view.jy, view.jm);
    const cells = [
      ...Array.from({ length: leadingBlanks }, () => null),
      ...Array.from({ length: monthLength }, (_, index) => index + 1),
    ];
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [view.jy, view.jm]);

  if (lang !== "fa") {
    return (
      <input
        type="date"
        required={required}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
      />
    );
  }

  const selectedLabel = selectedJ
    ? `${toPersianDigits(selectedJ.jd)} ${JALALI_MONTH_NAMES[selectedJ.jm - 1]} ${toPersianDigits(
        selectedJ.jy,
      )}`
    : "انتخاب تاریخ";

  const selectDate = (jy, jm, jd) => {
    onChange(jalaliToIso(jy, jm, jd));
    setOpen(false);
  };

  const toggleOpen = () => {
    if (!open && !selectedJ) {
      setView({ jy: todayJ.jy, jm: todayJ.jm });
    }
    setOpen((current) => !current);
  };

  return (
    <div className="relative" ref={rootRef} dir="rtl">
      {required && (
        <input
          type="text"
          required
          value={value || ""}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute h-px w-px opacity-0"
        />
      )}

      <button
        type="button"
        onClick={toggleOpen}
        aria-label="انتخاب تاریخ شمسی"
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none transition hover:border-indigo-400 focus:border-indigo-500"
      >
        <span className={selectedJ ? "" : "text-slate-400"}>
          {selectedLabel}
        </span>
        <CalendarDays size={15} className="shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute top-full z-40 mt-1.5 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#222535] p-2 shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700/70 px-1 pb-2">
            <button
              type="button"
              aria-label="ماه بعد"
              onClick={() => setView((current) => shiftJalaliMonth(current, 1))}
              className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-700 dark:hover:text-indigo-300"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-100">
              {JALALI_MONTH_NAMES[view.jm - 1]} {toPersianDigits(view.jy)}
            </span>
            <button
              type="button"
              aria-label="ماه قبل"
              onClick={() => setView((current) => shiftJalaliMonth(current, -1))}
              className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-700 dark:hover:text-indigo-300"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 px-1 pt-2 text-center text-[10px] font-bold text-slate-400">
            {WEEKDAYS_SHORT_FA.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 p-1">
            {days.map((day, index) => {
              if (day === null) {
                return <span key={`blank-${index}`} />;
              }
              const iso = jalaliToIso(view.jy, view.jm, day);
              const isSelected = iso === value;
              const isToday = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => selectDate(view.jy, view.jm, day)}
                  className={`h-8 w-8 rounded-lg text-[11px] font-bold transition ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                      : isToday
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-indigo-300"
                  }`}
                >
                  {toPersianDigits(day)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-700/70 px-1 pt-2">
            <button
              type="button"
              onClick={() => selectDate(todayJ.jy, todayJ.jm, todayJ.jd)}
              className="rounded-lg px-2 py-1 text-[10px] font-bold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
            >
              امروز
            </button>
            {allowClear && !required && value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="rounded-lg px-2 py-1 text-[10px] font-bold text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                پاک کردن
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function LocalizedDateTimeInput({
  value = "",
  onChange,
  lang = "fa",
}) {
  if (lang !== "fa") {
    return (
      <input
        type="datetime-local"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
      />
    );
  }

  const [datePart, timePartRaw] = value ? String(value).split("T") : ["", ""];
  const timePart = (timePartRaw || "").slice(0, 5);

  const handleDateChange = (nextDate) => {
    if (!nextDate) {
      onChange("");
      return;
    }
    const nextTime = timePart || "09:00";
    onChange(`${nextDate}T${nextTime}`);
  };

  const handleTimeChange = (nextTime) => {
    if (!nextTime) {
      if (datePart) onChange(`${datePart}T00:00`);
      else onChange("");
      return;
    }
    if (!datePart) {
      const y = today.getFullYear();
      const m = String(today.getMonth() + 1).padStart(2, "0");
      const d = String(today.getDate()).padStart(2, "0");
      onChange(`${y}-${m}-${d}T${nextTime}`);
    } else {
      onChange(`${datePart}T${nextTime}`);
    }
  };

  return (
    <div className="grid gap-1.5">
      <LocalizedDateInput
        value={datePart}
        onChange={handleDateChange}
        lang="fa"
        allowClear
      />
      <input
        type="time"
        dir="ltr"
        value={timePart}
        onChange={(e) => handleTimeChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2 text-xs font-normal outline-none focus:border-indigo-500"
      />
    </div>
  );
}
