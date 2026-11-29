import { apiRequest } from "../api";

export function getPeriodicRules() {
  return apiRequest("/tasks/periodic-rules/");
}

export function createPeriodicRule(payload) {
  return apiRequest("/tasks/periodic-rules/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updatePeriodicRule(id, payload) {
  return apiRequest(`/tasks/periodic-rules/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deletePeriodicRule(id) {
  return apiRequest(`/tasks/periodic-rules/${id}/`, {
    method: "DELETE",
  });
}
