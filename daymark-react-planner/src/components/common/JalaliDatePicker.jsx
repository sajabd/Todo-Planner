import React, { useMemo } from "react";
import {
  dateToJalali,
  jalaliMonthLength,
  jalaliToGregorian,
  toPersianDigits,
} from "../../utils/jalali";
import { JALALI_MONTH_NAMES } from "../../utils/i18n";
import { today } from "../../utils/constants";

function parseIsoDate(isoDate) {
  if (!isoDate) return null;
  const parts = String(isoDate).slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return { gy: parts[0], gm: parts[1], gd: parts[2] };
}

export function LocalizedDateInput({
  value = "",
  onChange,
  lang = "fa",
  required = false,
  allowClear = true,
}) {
  const todayJ = useMemo(() => dateToJalali(today), []);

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

  const parsed = parseIsoDate(value);
  const jParts = parsed
    ? dateToJalali(new Date(parsed.gy, parsed.gm - 1, parsed.gd, 12))
    : null;

  const selectedYear = jParts ? jParts.jy : todayJ.jy;
  const selectedMonth = jParts ? jParts.jm : todayJ.jm;
  const selectedDay = jParts ? jParts.jd : "";

  const years = useMemo(() => {
    const list = [];
    for (let y = todayJ.jy - 5; y <= todayJ.jy + 10; y += 1) {
      list.push(y);
    }
    if (jParts && !list.includes(jParts.jy)) {
      list.push(jParts.jy);
      list.sort((a, b) => a - b);
    }
    return list;
  }, [todayJ.jy, jParts]);

  const maxDays = jalaliMonthLength(selectedYear, selectedMonth);

  const emitChange = (jy, jm, jd) => {
    if (!jd) {
      onChange("");
      return;
    }
    const safeDay = Math.min(Math.max(1, Number(jd)), jalaliMonthLength(jy, jm));
    const { gy, gm, gd } = jalaliToGregorian(Number(jy), Number(jm), safeDay);
    const iso = `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
    onChange(iso);
  };

  return (
    <div className="flex items-center gap-1.5">
      <select
        aria-label="روز"
        required={required}
        value={selectedDay}
        onChange={(e) => {
          const val = e.target.value;
          if (!val) {
            onChange("");
          } else {
            emitChange(selectedYear, selectedMonth, Number(val));
          }
        }}
        className="w-[70px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-2 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
      >
        {allowClear && !required && <option value="">روز</option>}
        {Array.from({ length: maxDays }, (_, idx) => idx + 1).map((d) => (
          <option key={d} value={d}>
            {toPersianDigits(d)}
          </option>
        ))}
      </select>

      <select
        aria-label="ماه"
        value={selectedMonth}
        onChange={(e) => {
          const nextMonth = Number(e.target.value);
          const dayToUse = selectedDay || 1;
          emitChange(selectedYear, nextMonth, dayToUse);
        }}
        className="min-w-[96px] flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-2 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
      >
        {JALALI_MONTH_NAMES.map((mName, idx) => (
          <option key={mName} value={idx + 1}>
            {mName}
          </option>
        ))}
      </select>

      <select
        aria-label="سال"
        value={selectedYear}
        onChange={(e) => {
          const nextYear = Number(e.target.value);
          const dayToUse = selectedDay || 1;
          emitChange(nextYear, selectedMonth, dayToUse);
        }}
        className="w-[82px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-2 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {toPersianDigits(y)}
          </option>
        ))}
      </select>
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
