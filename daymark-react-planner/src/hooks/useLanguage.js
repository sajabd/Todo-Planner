import { useEffect, useMemo, useState } from "react";
import { getTranslations } from "../utils/i18n";

export function useLanguage() {
  const [lang, setLang] = useState(
    () => localStorage.getItem("planner_lang") || "fa"
  );

  const isRTL = lang === "fa";

  useEffect(() => {
    localStorage.setItem("planner_lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
  }, [lang, isRTL]);

  const toggleLang = () =>
    setLang((prev) => (prev === "fa" ? "en" : "fa"));

  const t = useMemo(() => getTranslations(lang), [lang]);

  return { lang, setLang, toggleLang, isRTL, t };
}
