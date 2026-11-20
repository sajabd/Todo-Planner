import React, { useState } from "react";
import { AlertCircle, LogIn, Plus, Target } from "lucide-react";
import { login, register } from "../../api";

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
      setError(err.message || "Something went wrong.");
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
          <span>daymark</span>
        </div>

        <div className="relative z-10 my-auto max-w-md">
          <span className="text-[10px] font-bold tracking-[1.45px] text-indigo-200">
            A LITTLE MORE INTENTIONAL
          </span>
          <h1 className="mt-5 mb-4 font-display text-5xl font-extrabold leading-[1.12] tracking-tight">
            Make room for
            <br />
            <em className="not-italic text-indigo-200">what matters.</em>
          </h1>
          <p className="max-w-xs text-[13px] leading-7 text-indigo-100">
            A calmer place to gather your goals, make a plan, and notice your
            progress.
          </p>
          <div className="mt-9 flex items-center gap-2.5 text-[11px] text-indigo-100">
            <span className="h-2 w-2 rounded-full bg-emerald-300 ring-4 ring-emerald-300/20" />
            <span>One thoughtful step at a time</span>
          </div>
        </div>

        <div className="relative z-10 text-[9px] tracking-[1.5px] text-indigo-200">
          YOUR PERSONAL PLANNING SPACE
        </div>
      </section>

      <section className="flex min-h-screen flex-col items-center justify-center p-6 sm:p-10">
        <div className="mb-11 flex md:hidden items-center gap-2.5 font-display text-xl font-extrabold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-600 text-white">
            <Target size={20} />
          </span>
          daymark
        </div>

        <div className="w-full max-w-[360px]">
          <div className="text-[10px] font-bold tracking-[1.5px] text-indigo-600 dark:text-indigo-400">
            {mode === "login" ? "WELCOME BACK" : "A FRESH START"}
          </div>
          <h2 className="mt-2.5 mb-1.5 font-display text-[26px] font-extrabold tracking-tight">
            {mode === "login" ? "Sign in to your space" : "Create your account"}
          </h2>
          <p className="mb-7 text-xs text-slate-500 dark:text-slate-400">
            {mode === "login"
              ? "Pick up where you left off."
              : "Set up your space and start planning."}
          </p>

          <form onSubmit={submit} className="grid gap-4">
            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Username
              <input
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Your username"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-3 text-xs font-normal outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
              />
            </label>

            {mode === "register" && (
              <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>
                  Email{" "}
                  <span className="font-normal text-slate-400">Optional</span>
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-3 text-xs font-normal outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
                />
              </label>
            )}

            <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Password
              <input
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === "register" ? 6 : undefined}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-3 text-xs font-normal outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
              />
            </label>

            {mode === "register" && (
              <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>
                  Telegram Chat ID{" "}
                  <span className="font-normal text-slate-400">Optional</span>
                </span>
                <input
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="e.g. 123456789"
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
                "Please wait…"
              ) : mode === "login" ? (
                <>
                  <LogIn size={17} /> Sign in
                </>
              ) : (
                <>
                  <Plus size={17} /> Create account
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
            {mode === "login" ? "New to Daymark?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
              className="font-bold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </div>
        </div>

        <div className="mt-14 text-[10px] text-slate-400">
          Your plans are personal. Sign in to keep them together.
        </div>
      </section>
    </main>
  );
}