import { apiRequest } from "./client";

export const getNotifications = () => apiRequest("/tasks/notifications/");

export const markNotificationRead = (id) =>
  apiRequest(`/tasks/notifications/${id}/read/`, {
    method: "POST",
  });

export const markAllNotificationsRead = () =>
  apiRequest("/tasks/notifications/read-all/", {
    method: "POST",
  });
