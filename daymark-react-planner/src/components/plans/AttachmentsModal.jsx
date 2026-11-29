import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  File,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Paperclip,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  deleteAttachment,
  getApiBase,
  getPlan,
  uploadAttachment,
} from "../../api";
import { fmtNum, getTranslations } from "../../utils/i18n";
import Modal from "../common/Modal";

export default function AttachmentsModal({
  plan,
  onClose,
  onChanged,
  lang = "fa",
}) {
  const t = getTranslations(lang);
  const isRTL = lang === "fa";

  const [detail, setDetail] = useState(plan);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState("");

  useEffect(() => {
    getPlan(plan.id)
      .then(setDetail)
      .catch((err) => setError(err.message));
  }, [plan.id]);

  async function upload(e) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.append("file", file);
      data.append("original_name", file.name);
      data.append("caption", caption);
      const media = file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("audio/")
        ? "audio"
        : file.type.startsWith("video/")
        ? "video"
        : file.type.startsWith("text/") || file.type.includes("pdf")
        ? "document"
        : "other";
      data.append("media_type", media);
      await uploadAttachment(plan.id, data);
      setFile(null);
      setCaption("");
      const fresh = await getPlan(plan.id);
      setDetail(fresh);
      onChanged();
    } catch (err) {
      setError(
        err.message ||
          (isRTL ? "بارگذاری فایل ناموفق بود." : "Upload failed.")
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    const confirmMsg = isRTL
      ? "آیا از حذف این پیوست مطمئن هستید؟"
      : "Delete this attachment?";
    if (!window.confirm(confirmMsg)) return;
    setError("");
    try {
      await deleteAttachment(id);
      setDetail((old) => ({
        ...old,
        attachments: (old.attachments || []).filter((a) => a.id !== id),
      }));
      onChanged();
    } catch (err) {
      setError(
        err.message ||
          (isRTL ? "حذف پیوست انجام نشد." : "Could not delete attachment.")
      );
    }
  }

  const TypeIcon = ({ type }) =>
    type === "image" ? (
      <FileImage size={16} />
    ) : type === "audio" ? (
      <FileAudio size={16} />
    ) : type === "video" ? (
      <FileVideo size={16} />
    ) : type === "document" ? (
      <FileText size={16} />
    ) : (
      <File size={16} />
    );

  return (
    <Modal title={t.planAttachments} subtitle={plan.title} onClose={onClose} wide>
      <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-5">
        <div className="grid content-start gap-2">
          {(detail.attachments || []).length > 0 ? (
            detail.attachments.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535] p-2.5"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                  <TypeIcon type={a.media_type} />
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-[11px] font-bold">
                    {a.original_name ||
                      a.file?.split("/").pop() ||
                      (isRTL ? "فایل پیوست" : "Attachment")}
                  </strong>
                  <span className="block text-[10px] text-slate-400">
                    {a.caption || a.media_type || (isRTL ? "فایل" : "File")}
                  </span>
                </div>
                {a.file && (
                  <a
                    href={
                      a.file.startsWith("http")
                        ? a.file
                        : `${getApiBase()}${a.file}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    title={isRTL ? "باز کردن فایل" : "Open file"}
                    className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white dark:hover:bg-slate-800"
                  >
                    {isRTL ? (
                      <ChevronLeft size={17} />
                    ) : (
                      <ChevronRight size={17} />
                    )}
                  </a>
                )}
                <button
                  type="button"
                  title={isRTL ? "حذف پیوست" : "Delete attachment"}
                  onClick={() => remove(a.id)}
                  className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          ) : (
            <div className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-slate-400">
              <Paperclip size={23} />
              <strong className="text-xs text-slate-800 dark:text-slate-100">
                {t.noAttachments}
              </strong>
              <span className="text-[10px]">{t.noAttachmentsSub}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={upload}
          className="grid content-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535] p-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            <Upload size={17} className="text-indigo-600 dark:text-indigo-400" />
            <span>{t.addAttachment}</span>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3 py-5 text-center hover:border-indigo-500 transition">
            <input
              type="file"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Plus size={18} />
            </span>
            <strong className="break-all text-[10px] font-bold">
              {file ? file.name : t.chooseFile}
            </strong>
            <small className="text-[10px] text-slate-400">
              {file
                ? `${fmtNum((file.size / 1024 / 1024).toFixed(2), lang)} MB`
                : t.browseDevice}
            </small>
          </label>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span>
              {t.caption}{" "}
              <span className="font-normal text-slate-400">({t.optional})</span>
            </span>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={isRTL ? "یک یادداشت کوتاه بنویسید" : "Add a short note"}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3 py-2 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-2 text-[11px] text-rose-600 dark:text-rose-300">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            disabled={!file || busy}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            {busy ? (
              t.uploading
            ) : (
              <>
                <Upload size={15} /> {t.uploadAttachment}
              </>
            )}
          </button>
        </form>
      </div>
    </Modal>
  );
}
