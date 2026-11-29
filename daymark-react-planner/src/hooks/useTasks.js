import { useEffect, useState } from "react";
import { deleteTask, getCategories, getTasks, updateTask } from "../api";

export function useTasks(authenticated, refreshKey, setNotice, lang = "fa") {
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authenticated) {
      setTasks([]);
      setCategories([]);
      return;
    }
    let live = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [taskData, catData] = await Promise.all([
          getTasks(),
          getCategories(),
        ]);
        if (!live) return;
        setTasks(Array.isArray(taskData) ? taskData : []);
        setCategories(Array.isArray(catData) ? catData : []);
      } catch (err) {
        if (live)
          setError(
            err.message ||
              (lang === "fa" ? "خطا در دریافت کارها." : "Could not load tasks.")
          );
      } finally {
        if (live) setLoading(false);
      }
    }

    load();
    return () => {
      live = false;
    };
  }, [authenticated, refreshKey, lang]);

  async function removeTask(task, onSuccess) {
    const msg =
      lang === "fa"
        ? `آیا از حذف «${task.task_info?.title}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
        : `Delete “${task.task_info?.title}”? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    try {
      await deleteTask(task.id);
      setNotice(lang === "fa" ? "کار حذف شد." : "Task deleted.");
      onSuccess();
    } catch (err) {
      setNotice(
        err.message ||
          (lang === "fa" ? "حذف کار انجام نشد." : "Could not delete task.")
      );
    }
  }

  async function toggleTaskStatus(task, onSuccess) {
    try {
      await updateTask(task.id, {
        status: task.status === "completed" ? "planned" : "completed",
      });
      onSuccess();
    } catch (err) {
      setNotice(
        err.message ||
          (lang === "fa"
            ? "تغییر وضعیت کار انجام نشد."
            : "Could not update task status.")
      );
    }
  }

  return {
    tasks,
    categories,
    loading,
    error,
    removeTask,
    toggleTaskStatus,
  };
}
