export const today = new Date();
export const currentYear = today.getFullYear();

export const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const priorityMeta = {
  high: {
    label: "High priority",
    badgeClass: "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300",
    cardClass: "bg-rose-50/70 dark:bg-rose-950/25",
    iconColor: "text-rose-500",
  },
  medium: {
    label: "Medium priority",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
    cardClass: "bg-amber-50/70 dark:bg-amber-950/25",
    iconColor: "text-amber-500",
  },
  low: {
    label: "Low priority",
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
