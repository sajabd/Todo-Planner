import React, { useState } from "react";
import { AlertCircle, Globe, LogIn, Plus, Target } from "lucide-react";
import { login, register } from "../../api";
import { getTranslations } from "../../utils/i18n";

export default function AuthScreen({
  onAuthenticated,
  lang = "fa",
  toggleLang,
}) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const t = getTranslations(lang);
  const isRTL = lang === "fa";

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await login(username.trim(), password);
      } else {
        await register(username.trim(), password, email, telegramChatId);
        await login(username.trim(), password);
      }
      onAuthenticated();
    } catch (err) {
      setError(
        err.message ||
          (isRTL ? "خطایی رخ داد. دوباره تلاش کنید." : "Something went wrong."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen grid-cols-1 md:grid-cols-[42%_58%] bg-white dark:bg-[#1e2130] text-slate-800 dark:text-slate-100">
      <section className="relative hidden md:flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#302c66] via-[#6558d9] to-[#8d82f1] px-11 py-9 text-white">
        <div className="relative z-10 flex items-center gap-2.5 font-display text-[23px] font-extrabold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-indigo-600">
            <Target size={22} />
          </span>
          <span>{t.appName}</span>
        </div>

        <div className="relative z-10 my-auto max-w-md">
          <span className="text-[10px] font-bold tracking-[1.45px] text-indigo-200">
            {t.authEyebrow}
          </span>
          <h1 className="mt-5 mb-4 font-display text-4xl lg:text-5xl font-extrabold leading-[1.2] tracking-tight">
            {t.authHeroTitle1}
            <br />
            <em className="not-italic text-indigo-200">{t.authHeroTitle2}</em>
          </h1>
          <p className="max-w-xs text-[13px] leading-7 text-indigo-100">
            {t.authHeroDesc}
          </p>
          <div className="mt-9 flex items-center gap-2.5 text-[11px] text-indigo-100">
            <span className="h-2 w-2 rounded-full bg-emerald-300 ring-4 ring-emerald-300/20" />
            <span>{t.authHeroFooter}</span>
          </div>
        </div>

        <div className="relative z-10 text-[9px] tracking-[1.5px] text-indigo-200">
          {t.authPersonalSpace}
        </div>
      </section>

      <section className="relative flex min-h-screen flex-col items-center justify-center p-6 sm:p-10">
        {toggleLang && (
          <button
            type="button"
            onClick={toggleLang}
            className={`absolute top-5 ${
              isRTL ? "left-6" : "right-6"
            } inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#222535] px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition`}
          >
            <Globe size={14} />
            <span>{t.languageToggle}</span>
          </button>
        )}

        <div className="mb-11 flex md:hidden items-center gap-2.5 font-display text-xl font-extrabold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-600 text-white">
            <Target size={20} />
          </span>
          {t.appName}
        </div>

        <div className="w-full max-w-[360px]">
          <div className="text-[10px] font-bold tracking-[1.5px] text-indigo-600 dark:text-indigo-400">
            {mode === "login" ? t.welcomeBack : t.freshStart}
          </div>
          <h2 className="mt-2.5 mb-1.5 font-display text-[26px] font-extrabold tracking-tight">
            {mode === "login" ? t.signInTitle : t.registerTitle}
          </h2>
          <p className="mb-7 text-xs text-slate-500 dark:text-slate-400">
            {mode === "login" ? t.signInSub : t.registerSub}
          </p>

          <form onSubmit={submit} className="grid gap-4">
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t.username}
              <input
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder={t.usernamePlaceholder}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-3 text-xs font-normal outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
              />
            </label>

            {mode === "register" && (
              <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>
                  {t.email}{" "}
                  <span className="font-normal text-slate-400">
                    ({t.optional})
                  </span>
                </span>
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-3 text-xs font-normal outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
                />
              </label>
            )}

            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t.password}
              <input
                type="password"
                dir="ltr"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === "register" ? 6 : undefined}
                placeholder={t.passwordPlaceholder}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-3 text-xs font-normal outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
              />
            </label>

            {mode === "register" && (
              <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>
                  {t.telegramChatId}{" "}
                  <span className="font-normal text-slate-400">
                    ({t.optional})
                  </span>
                </span>
                <input
                  dir="ltr"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="123456789"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-3 text-xs font-normal outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
                />
              </label>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-2.5 text-[11px] text-rose-600 dark:text-rose-300 whitespace-pre-wrap">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              disabled={busy}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {busy ? (
                t.pleaseWait
              ) : mode === "login" ? (
                <>
                  <LogIn size={17} /> {t.signIn}
                </>
              ) : (
                <>
                  <Plus size={17} /> {t.createAccount}
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
            {mode === "login" ? t.newToDaymark : t.alreadyHaveAccount}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
              className="font-bold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {mode === "login" ? t.createAccount : t.signIn}
            </button>
          </div>
        </div>

        <div className="mt-14 text-[10px] text-slate-400">
          {t.authFooterNote}
        </div>
      </section>
    </main>
  );
}
