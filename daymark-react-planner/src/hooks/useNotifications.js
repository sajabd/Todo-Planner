import { useEffect, useMemo, useState } from "react";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api";

export function useNotifications(authenticated, refreshKey, setNotice, lang = "fa") {
  const [notifications, setNotifications] = useState([]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  useEffect(() => {
    if (!authenticated) {
      setNotifications([]);
      return;
    }
    let live = true;

    async function load() {
      try {
        const data = await getNotifications();
        if (live) setNotifications(Array.isArray(data) ? data : []);
      } catch {
        // Silently ignore polling errors
      }
    }

    load();
    const interval = setInterval(load, 30000);
    return () => {
      live = false;
      clearInterval(interval);
    };
  }, [authenticated, refreshKey]);

  async function markRead(id) {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      setNotice?.(
        err.message ||
          (lang === "fa"
            ? "به‌روزرسانی اعلان انجام نشد."
            : "Could not update notification.")
      );
    }
  }

  async function markAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      setNotice?.(
        err.message ||
          (lang === "fa"
            ? "علامت‌گذاری همه اعلان‌ها انجام نشد."
            : "Could not mark notifications as read.")
      );
    }
  }

  return {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
  };
}
