import { today } from "./constants";
import {
  dateToJalali,
  gregorianToJalali,
  jalaliMonthLength,
  jalaliToDate,
  jalaliToGregorian,
  toPersianDigits,
} from "./jalali";
import {
  GREGORIAN_MONTH_NAMES_EN,
  JALALI_MONTH_NAMES,
  WEEKDAYS_FULL_FA,
} from "./i18n";

export function dateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function jalaliDateString(date) {
  const { jy, jm, jd } = dateToJalali(date);
  return `${jy}-${String(jm).padStart(2, "0")}-${String(jd).padStart(2, "0")}`;
}

export function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  const clean = String(value).slice(0, 10);
  const date = new Date(`${clean}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Start of week: Saturday in Persian (fa), Monday in English (en)
export function startOfWeek(date, lang = "fa") {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  if (lang === "fa") {
    // JS getDay(): 0=Sun, 1=Mon, ..., 6=Sat -> offset from Saturday is (day + 1) % 7
    d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  } else {
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  }
  return d;
}

export function fmtDate(
  value,
  options = { month: "short", day: "numeric" },
  lang = "fa",
) {
  const d = parseDate(value);
  if (!d) return lang === "fa" ? "تاریخ نامشخص" : "Date not set";

  if (lang === "fa") {
    const { jy, jm, jd } = dateToJalali(d);
    const monthName = JALALI_MONTH_NAMES[jm - 1] || "";
    const parts = [];
    if (options?.weekday) {
      const satIndex = (d.getDay() + 1) % 7;
      parts.push(WEEKDAYS_FULL_FA[satIndex]);
    }
    parts.push(`${toPersianDigits(jd)} ${monthName}`);
    if (options?.year) {
      parts.push(toPersianDigits(jy));
    }
    return parts.join(" ");
  }

  return d.toLocaleDateString("en-US", options);
}

export function fmtDateTime(value, lang = "fa") {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";

  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");

  if (lang === "fa") {
    const { jm, jd } = dateToJalali(d);
    const monthName = JALALI_MONTH_NAMES[jm - 1] || "";
    return `${toPersianDigits(jd)} ${monthName}، ${toPersianDigits(`${hh}:${mm}`)}`;
  }

  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRange(start, end, lang = "fa") {
  if (!start && !end) {
    return lang === "fa" ? "بدون بازه زمانی" : "Dates not set";
  }
  if (!start) {
    return lang === "fa"
      ? `تا ${fmtDate(end, { month: "short", day: "numeric" }, lang)}`
      : `Until ${fmtDate(end, { month: "short", day: "numeric" }, lang)}`;
  }
  if (!end) {
    return lang === "fa"
      ? `از ${fmtDate(start, { month: "short", day: "numeric" }, lang)}`
      : `From ${fmtDate(start, { month: "short", day: "numeric" }, lang)}`;
  }
  const sDate = parseDate(start);
  const eDate = parseDate(end);
  const includeYear =
    sDate &&
    eDate &&
    (lang === "fa"
      ? dateToJalali(sDate).jy !== dateToJalali(eDate).jy
      : sDate.getFullYear() !== eDate.getFullYear());

  const opts = includeYear
    ? { year: "numeric", month: "short", day: "numeric" }
    : { month: "short", day: "numeric" };

  return `${fmtDate(start, opts, lang)} – ${fmtDate(end, opts, lang)}`;
}

export function formatDateTimeRange(start, end, lang = "fa") {
  if (!start && !end) return "";
  if (!start) {
    return lang === "fa"
      ? `تا ${fmtDateTime(end, lang)}`
      : `Until ${fmtDateTime(end, lang)}`;
  }
  if (!end) {
    return lang === "fa"
      ? `شروع ${fmtDateTime(start, lang)}`
      : `Starts ${fmtDateTime(start, lang)}`;
  }
  return `${fmtDateTime(start, lang)} – ${fmtDateTime(end, lang)}`;
}

// Parse a backend duration value into seconds. Accepts Django-style values
// ("02:30:00" or "1 02:30:00") as well as ISO 8601 ("PT2H30M"). Returns null
// when the value cannot be parsed.
export function parseDurationSeconds(duration) {
  if (duration === null || duration === undefined || duration === "") {
    return null;
  }
  if (typeof duration === "number") {
    if (!Number.isFinite(duration)) return null;
    return Math.max(0, duration);
  }

  const text = String(duration).trim();
  if (!text) return null;

  const iso = text.match(
    /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i,
  );
  if (iso) {
    const days = Number(iso[1] || 0);
    const hours = Number(iso[2] || 0);
    const minutes = Number(iso[3] || 0);
    const seconds = Number(iso[4] || 0);
    return days * 86400 + hours * 3600 + minutes * 60 + seconds;
  }

  const match = text.match(
    /^(?:(\d+)\s+)?(\d+):(\d+)(?::(\d+(?:\.\d+)?))?$/,
  );
  if (!match) return null;
  const days = Number(match[1] || 0);
  const hours = Number(match[2] || 0);
  const minutes = Number(match[3] || 0);
  const seconds = Number(match[4] || 0);
  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}

// Parse a backend duration value into whole minutes. Accepts Django-style
// values ("02:30:00" or "1 02:30:00") as well as ISO 8601 ("PT2H30M").
export function parseDurationMinutes(duration) {
  const seconds = parseDurationSeconds(duration);
  if (seconds === null) return "";
  return String(Math.round(seconds / 60));
}

// Convert a minute count into the duration format expected by the backend.
export function formatMinutesAsDuration(minutesInput) {
  if (
    minutesInput === "" ||
    minutesInput === null ||
    minutesInput === undefined
  ) {
    return null;
  }
  const mins = Number(minutesInput);
  if (!Number.isFinite(mins) || mins < 0) return null;

  const totalSeconds = Math.round(mins * 60);
  const days = Math.floor(totalSeconds / 86400);
  const rem = totalSeconds % 86400;
  const hours = Math.floor(rem / 3600);
  const minutes = Math.floor((rem % 3600) / 60);
  const seconds = rem % 60;
  const pad = (n) => String(n).padStart(2, "0");

  const hms = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days} ${hms}` : hms;
}

// Human-friendly duration label, e.g. "1h 30m" or "۱ ساعت و ۳۰ دقیقه".
export function formatDurationLabel(value, lang = "fa") {
  const mins = Number(parseDurationMinutes(value));
  if (!Number.isFinite(mins) || mins <= 0) return "";

  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;

  if (lang === "fa") {
    if (hours && minutes) {
      return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(
        minutes,
      )} دقیقه`;
    }
    if (hours) return `${toPersianDigits(hours)} ساعت`;
    return `${toPersianDigits(minutes)} دقیقه`;
  }

  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

export function toLocalDateTimeInput(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function splitLocalDateTime(value) {
  const local =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)
      ? value.slice(0, 16)
      : toLocalDateTimeInput(value);
  if (!local) return { date: "", time: "09:00" };
  const [d, t] = local.split("T");
  return { date: d || "", time: (t || "09:00").slice(0, 5) };
}

// Compute start_date & end_date (always ISO YYYY-MM-DD for backend API)
export function getPlanRange(type, year, month, startDate, lang = "fa") {
  const yNum = Number(year);
  const mNum = Number(month);

  if (lang === "fa") {
    if (type === "yearly") {
      const startG = jalaliToGregorian(yNum, 1, 1);
      const lastDay = jalaliMonthLength(yNum, 12);
      const endG = jalaliToGregorian(yNum, 12, lastDay);
      return {
        start_date: `${startG.gy}-${String(startG.gm).padStart(2, "0")}-${String(startG.gd).padStart(2, "0")}`,
        end_date: `${endG.gy}-${String(endG.gm).padStart(2, "0")}-${String(endG.gd).padStart(2, "0")}`,
      };
    }
    if (type === "monthly") {
      const startG = jalaliToGregorian(yNum, mNum, 1);
      const lastDay = jalaliMonthLength(yNum, mNum);
      const endG = jalaliToGregorian(yNum, mNum, lastDay);
      return {
        start_date: `${startG.gy}-${String(startG.gm).padStart(2, "0")}-${String(startG.gd).padStart(2, "0")}`,
        end_date: `${endG.gy}-${String(endG.gm).padStart(2, "0")}-${String(endG.gd).padStart(2, "0")}`,
      };
    }
    const start = startOfWeek(parseDate(startDate) || today, "fa");
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start_date: dateString(start), end_date: dateString(end) };
  }

  // English (Gregorian)
  if (type === "yearly") {
    return { start_date: `${yNum}-01-01`, end_date: `${yNum}-12-31` };
  }
  if (type === "monthly") {
    const last = new Date(yNum, mNum, 0).getDate();
    return {
      start_date: `${yNum}-${String(mNum).padStart(2, "0")}-01`,
      end_date: `${yNum}-${String(mNum).padStart(2, "0")}-${String(last).padStart(2, "0")}`,
    };
  }
  const start = startOfWeek(parseDate(startDate) || today, "en");
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start_date: dateString(start), end_date: dateString(end) };
}

// Get calendar year & month (1..12) of a plan according to active calendar (Jalali vs Gregorian)
export function getPlanCalendarYearMonth(plan, lang = "fa") {
  const refDate = parseDate(plan.start_date) || parseDate(plan.end_date);
  if (refDate) {
    if (lang === "fa") {
      // Midpoint check if plan spans across Gregorian year boundary (e.g. Farvardin starts in March)
      const s = parseDate(plan.start_date);
      const e = parseDate(plan.end_date);
      const target =
        s && e ? new Date((s.getTime() + e.getTime()) / 2) : refDate;
      const { jy, jm } = dateToJalali(target);
      return { year: jy, month: jm };
    }
    return {
      year: refDate.getFullYear(),
      month: refDate.getMonth() + 1,
    };
  }
  return {
    year:
      Number(plan.year) ||
      (lang === "fa" ? dateToJalali(today).jy : today.getFullYear()),
    month: Number(plan.month) || 1,
  };
}

export function normalizePlan(plan) {
  return {
    ...plan,
    start_date: plan.start_date || "",
    end_date: plan.end_date || "",
    description: plan.description || "",
    priority: plan.priority || "low",
    status: plan.status || "planned",
    attachments: Array.isArray(plan.attachments) ? plan.attachments : [],
  };
}

// Weeks in a Gregorian month (for English view)
export function getWeeksInMonth(year, monthIndex) {
  const first = new Date(year, monthIndex, 1, 12);
  const last = new Date(year, monthIndex + 1, 0, 12);
  let cursor = startOfWeek(first, "en");
  const weeks = [];
  while (cursor <= last) {
    const start = new Date(cursor);
    const end = new Date(cursor);
    end.setDate(end.getDate() + 6);
    weeks.push({ start, end, key: dateString(start) });
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() + 7);
  }
  return weeks;
}

// Weeks in a Jalali month (jy, jm: 1..12) starting on Saturday
export function getWeeksInJalaliMonth(jy, jm) {
  const first = jalaliToDate(jy, jm, 1, 12);
  const lastDay = jalaliMonthLength(jy, jm);
  const last = jalaliToDate(jy, jm, lastDay, 12);
  let cursor = startOfWeek(first, "fa");
  const weeks = [];
  while (cursor <= last) {
    const start = new Date(cursor);
    const end = new Date(cursor);
    end.setDate(end.getDate() + 6);
    weeks.push({ start, end, key: dateString(start) });
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() + 7);
  }
  return weeks;
}

export function dateOverlaps(plan, start, end) {
  if (!plan.start_date && !plan.end_date) return true;
  const ps = parseDate(plan.start_date);
  const pe = parseDate(plan.end_date);
  return (!ps || ps <= end) && (!pe || pe >= start);
}

export function formatMonthYearTitle(year, month1Based, lang = "fa") {
  if (lang === "fa") {
    return `${JALALI_MONTH_NAMES[month1Based - 1] || ""} ${toPersianDigits(year)}`;
  }
  return `${GREGORIAN_MONTH_NAMES_EN[month1Based - 1] || ""} ${year}`;
}

export function getJalaliPartsFromISO(isoDateStr) {
  const d = parseDate(isoDateStr) || today;
  return dateToJalali(d);
}

export function isoFromJalaliParts(jy, jm, jd) {
  const maxDay = jalaliMonthLength(Number(jy), Number(jm));
  const safeDay = Math.min(Math.max(1, Number(jd)), maxDay);
  const { gy, gm, gd } = jalaliToGregorian(Number(jy), Number(jm), safeDay);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

export function getJalaliDayNumber(dateObj) {
  return gregorianToJalali(
    dateObj.getFullYear(),
    dateObj.getMonth() + 1,
    dateObj.getDate(),
  ).jd;
}

export function isTaskOverdue(task) {
  if (!task || task.status === "completed" || !task.end_time) return false;
  const end = new Date(task.end_time);
  if (Number.isNaN(end.getTime())) return false;
  return end.getTime() < Date.now();
}

export function isPlanOverdue(plan) {
  if (!plan || plan.status === "completed" || !plan.end_date) return false;
  const clean = String(plan.end_date).slice(0, 10);
  const endOfDay = new Date(`${clean}T23:59:59`);
  if (Number.isNaN(endOfDay.getTime())) return false;
  return endOfDay.getTime() < Date.now();
}

export function parseDurationMinutesValue(duration) {
  const seconds = parseDurationSeconds(duration);
  if (seconds === null) return 0;
  return Math.max(0, seconds / 60);
}

export function formatFocusMinutes(totalMinutes, lang = "fa") {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  if (lang === "fa") {
    if (hours && minutes) return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(minutes)} دقیقه`;
    if (hours) return `${toPersianDigits(hours)} ساعت`;
    return `${toPersianDigits(minutes)} دقیقه`;
  }
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

export function getTaskReferenceDate(task) {
  const raw =
    task?.start_time ||
    task?.end_time ||
    task?.completed_at ||
    task?.created_at ||
    null;
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

export function getTaskReferenceDayKey(task) {
  const d = getTaskReferenceDate(task);
  if (!d) return "";
  return dateString(d);
}

export function getWeekDaysForDate(date, lang = "fa") {
  const start = startOfWeek(date, lang);
  return Array.from({ length: 7 }).map((_, index) => {
    const d = new Date(start);
    d.setDate(start.getDate() + index);
    return d;
  });
}

export function getMonthDays(year, month1Based, lang = "fa") {
  if (lang === "fa") {
    const length = jalaliMonthLength(Number(year), Number(month1Based));
    return Array.from({ length }).map((_, index) =>
      jalaliToDate(Number(year), Number(month1Based), index + 1, 12)
    );
  }
  const length = new Date(Number(year), Number(month1Based), 0).getDate();
  return Array.from({ length }).map(
    (_, index) => new Date(Number(year), Number(month1Based) - 1, index + 1, 12)
  );
}
