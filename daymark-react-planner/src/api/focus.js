import { apiRequest } from "./client";

// A task has at most one saved focus session. GET returns null when none exists.
export const getFocusSession = (taskId) =>
  apiRequest(`/tasks/${taskId}/focus/`);

export const saveFocusSession = (taskId, data) =>
  apiRequest(`/tasks/${taskId}/focus/`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteFocusSession = (taskId) =>
  apiRequest(`/tasks/${taskId}/focus/`, { method: "DELETE" });
