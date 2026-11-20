import React, { useState } from "react";
import { AlertCircle, FolderPlus, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { createCategory, deleteCategory, updateCategory } from "../../api";
import Modal from "../common/Modal";

export default function CategoriesModal({ categories, onClose, onChanged }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6558d9");
  const [editingCat, setEditingCat] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError("");
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, { name: name.trim(), color });
        setEditingCat(null);
      } else {
        await createCategory({ name: name.trim(), color });
      }
      setName("");
      setColor("#6558d9");
      onChanged();
    } catch (err) {
      setError(err.message || "Could not save category.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(cat) {
    if (!window.confirm(`Delete category “${cat.name}”?`)) return;
    setError("");
    try {
      await deleteCategory(cat.id);
      if (editingCat?.id === cat.id) {
        setEditingCat(null);
        setName("");
      }
      onChanged();
    } catch (err) {
      setError(err.message || "Could not delete category.");
    }
  }

  function startEdit(cat) {
    setEditingCat(cat);
    setName(cat.name);
    setColor(cat.color || "#6558d9");
  }

  return (
    <Modal
      title="Task categories"
      subtitle="Group your tasks with custom labels and colors."
      onClose={onClose}
      wide
    >
      <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-5">
        <div className="grid content-start gap-2">
          {categories.length > 0 ? (
            categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535] p-2.5"
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white"
                  style={{ background: c.color || "#6558d9" }}
                >
                  <Tag size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-[11px] font-bold">
                    {c.name}
                  </strong>
                  <span className="block text-[10px] text-slate-400">
                    {c.color}
                  </span>
                </div>
                <button
                  type="button"
                  title="Edit category"
                  onClick={() => startEdit(c)}
                  className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white dark:hover:bg-slate-800"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  title="Delete category"
                  onClick={() => remove(c)}
                  className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          ) : (
            <div className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-slate-400">
              <Tag size={23} />
              <strong className="text-xs text-slate-800 dark:text-slate-100">
                No categories yet
              </strong>
              <span className="text-[10px]">
                Create a category to organize your tasks.
              </span>
            </div>
          )}
        </div>

        <form
          onSubmit={submit}
          className="grid content-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#222535] p-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            <FolderPlus
              size={18}
              className="text-indigo-600 dark:text-indigo-400"
            />
            <span>{editingCat ? "Edit category" : "New category"}</span>
          </div>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Name
            <input
              required
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Work, Study, Personal"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3 py-2 text-xs font-normal outline-none focus:border-indigo-500"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Color
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300 dark:border-slate-700 bg-white p-0.5"
              />
              <input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="#6558d9"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2130] px-3 py-2 text-xs font-normal outline-none focus:border-indigo-500"
              />
            </div>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-2 text-[11px] text-rose-600 dark:text-rose-300">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2">
            {editingCat && (
              <button
                type="button"
                onClick={() => {
                  setEditingCat(null);
                  setName("");
                  setColor("#6558d9");
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-[11px] font-bold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            )}
            <button
              disabled={busy}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-[11px] font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {busy ? (
                "Saving…"
              ) : editingCat ? (
                "Update category"
              ) : (
                <>
                  <Plus size={16} /> Add category
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
