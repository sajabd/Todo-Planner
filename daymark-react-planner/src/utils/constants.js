import { dateToJalali } from "./jalali";
import {
  GREGORIAN_MONTH_NAMES_EN,
  JALALI_MONTH_NAMES,
  WEEKDAYS_SHORT_EN,
  WEEKDAYS_SHORT_FA,
} from "./i18n";

export const today = new Date();
export const currentYear = today.getFullYear();

const todayJalali = dateToJalali(today);
export const currentJalaliYear = todayJalali.jy;
export const currentJalaliMonth = todayJalali.jm;
export const currentJalaliDay = todayJalali.jd;

export const monthNames = GREGORIAN_MONTH_NAMES_EN;
export const jalaliMonthNames = JALALI_MONTH_NAMES;

export const weekDays = WEEKDAYS_SHORT_EN;
export const jalaliWeekDays = WEEKDAYS_SHORT_FA;

export function getMonthNames(lang = "fa") {
  return lang === "fa" ? JALALI_MONTH_NAMES : GREGORIAN_MONTH_NAMES_EN;
}

export function getWeekDays(lang = "fa") {
  return lang === "fa" ? WEEKDAYS_SHORT_FA : WEEKDAYS_SHORT_EN;
}

export function getCurrentCalendarYear(lang = "fa") {
  return lang === "fa" ? currentJalaliYear : currentYear;
}

export function getCurrentCalendarMonth(lang = "fa") {
  return lang === "fa" ? currentJalaliMonth : today.getMonth() + 1;
}

export const priorityMeta = {
  high: {
    label: "High priority",
    labelFa: "اولویت بالا",
    badgeClass: "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300",
    cardClass: "bg-rose-50/70 dark:bg-rose-950/25",
    iconColor: "text-rose-500",
  },
  medium: {
    label: "Medium priority",
    labelFa: "اولویت متوسط",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
    cardClass: "bg-amber-50/70 dark:bg-amber-950/25",
    iconColor: "text-amber-500",
  },
  low: {
    label: "Low priority",
    labelFa: "اولویت کم",
    badgeClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
    cardClass: "bg-emerald-50/70 dark:bg-emerald-950/25",
    iconColor: "text-emerald-500",
  },
};

export const emptyPlanForm = {
  title: "",
  description: "",
  plan_type: "yearly",
  status: "planned",
  priority: "medium",
  start_date: `${currentYear}-01-01`,
  year: currentYear,
  month: today.getMonth() + 1,
};
