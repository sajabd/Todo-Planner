import { useEffect, useState } from "react";
import { deleteTask, getCategories, getTasks, updateTask } from "../api";

export function useTasks(authenticated, refreshKey, setNotice) {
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
        if (live) setError(err.message || "Could not load tasks.");
      } finally {
        if (live) setLoading(false);
      }
    }

    load();
    return () => {
      live = false;
    };
  }, [authenticated, refreshKey]);

  async function removeTask(task, onSuccess) {
    if (
      !window.confirm(
        `Delete “${task.task_info?.title}”? This cannot be undone.`
      )
    )
      return;
    try {
      await deleteTask(task.id);
      setNotice("Task deleted.");
      onSuccess();
    } catch (err) {
      setNotice(err.message || "Could not delete task.");
    }
  }

  async function toggleTaskStatus(task, onSuccess) {
    try {
      await updateTask(task.id, {
        status: task.status === "completed" ? "planned" : "completed",
      });
      onSuccess();
    } catch (err) {
      setNotice(err.message || "Could not update task status.");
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
