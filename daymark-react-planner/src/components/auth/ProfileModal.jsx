import React, { useEffect, useState } from "react";
import { AlertCircle, Check, UserCog } from "lucide-react";
import { getCurrentUser, updateCurrentUser } from "../../api";
import { getTranslations } from "../../utils/i18n";
import Modal from "../common/Modal";

export default function ProfileModal({ onClose, onSaved, lang = "fa" }) {
  const t = getTranslations(lang);
  const [form, setForm] = useState({
    username: "",
    email: "",
    telegram_chat_id: "",
    password: "",
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let live = true;
    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const user = await getCurrentUser();
        if (!live) return;
        setForm({
          username: user.username || "",
          email: user.email || "",
          telegram_chat_id: user.telegram_chat_id || "",
          password: "",
        });
      } catch (err) {
        if (live)
          setError(
            err.message ||
              (lang === "fa"
                ? "بارگذاری پروفایل انجام نشد."
                : "Could not load your profile.")
          );
      } finally {
        if (live) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      live = false;
    };
  }, [lang]);

  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const payload = {
        username: form.username.trim(),
        email: form.email.trim(),
        telegram_chat_id: form.telegram_chat_id.trim() || null,
      };
      if (form.password) {
        payload.password = form.password;
      }

      const updated = await updateCurrentUser(payload);
      setForm((old) => ({ ...old, password: "" }));
      setSuccess(t.profileUpdated);
      if (onSaved) onSaved(updated);
    } catch (err) {
      setError(
        err.message ||
          (lang === "fa"
            ? "به‌روزرسانی پروفایل انجام نشد."
            : "Could not update profile.")
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={t.accountSettings}
      subtitle={t.accountSettingsSub}
      onClose={onClose}
    >
      {loading ? (
        <div className="py-8 text-center text-xs text-slate-400">
          {t.loadingProfile}
        </div>
      ) : (
        <form className="grid gap-4" onSubmit={submit}>
          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {t.username}
            <input
              required
              autoComplete="username"
              value={form.username}
              onChange={(e) => set("username", e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.email}{" "}
              <span className="font-normal text-slate-400">
                ({t.emailRemindersHint})
              </span>
            </span>
            <input
              type="email"
              dir="ltr"
              autoComplete="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.telegramChatId}{" "}
              <span className="font-normal text-slate-400">
                ({t.optional})
              </span>
            </span>
            <input
              dir="ltr"
              value={form.telegram_chat_id}
              onChange={(e) => set("telegram_chat_id", e.target.value)}
              placeholder="123456789"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.newPassword}{" "}
              <span className="font-normal text-slate-400">
                ({t.keepPasswordHint})
              </span>
            </span>
            <input
              type="password"
              dir="ltr"
              autoComplete="new-password"
              minLength={6}
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#222535] px-3 py-2.5 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-2.5 text-[11px] text-rose-600 dark:text-rose-300 whitespace-pre-wrap">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 p-2.5 text-[11px] text-emerald-700 dark:text-emerald-300">
              <UserCog size={16} className="shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {t.close}
            </button>
            <button
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {busy ? (
                t.saving
              ) : (
                <>
                  <Check size={16} /> {t.saveChanges}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
