import { today } from "./constants";

export function dateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDate(value) {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function fmtDate(value, options = { month: "short", day: "numeric" }) {
  const d = parseDate(value);
  return d ? d.toLocaleDateString(undefined, options) : "Date not set";
}

export function fmtDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRange(start, end) {
  if (!start && !end) return "Dates not set";
  if (!start) return `Until ${fmtDate(end)}`;
  if (!end) return `From ${fmtDate(start)}`;
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}

export function formatDateTimeRange(start, end) {
  if (!start && !end) return "";
  if (!start) return `Until ${fmtDateTime(end)}`;
  if (!end) return `Starts ${fmtDateTime(start)}`;
  return `${fmtDateTime(start)} – ${fmtDateTime(end)}`;
}

export function toLocalDateTimeInput(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function getPlanRange(type, year, month, startDate) {
  if (type === "yearly") {
    return { start_date: `${year}-01-01`, end_date: `${year}-12-31` };
  }
  if (type === "monthly") {
    const last = new Date(Number(year), Number(month), 0).getDate();
    return {
      start_date: `${year}-${String(month).padStart(2, "0")}-01`,
      end_date: `${year}-${String(month).padStart(2, "0")}-${String(last).padStart(2, "0")}`,
    };
  }
  const start = startOfWeek(parseDate(startDate) || today);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start_date: dateString(start), end_date: dateString(end) };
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

export function getWeeksInMonth(year, monthIndex) {
  const first = new Date(year, monthIndex, 1, 12);
  const last = new Date(year, monthIndex + 1, 0, 12);
  let cursor = startOfWeek(first);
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
