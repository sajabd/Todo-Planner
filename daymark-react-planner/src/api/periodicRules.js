import { apiRequest } from "./client";

const BASE = "/tasks/periodic-rules/";

export async function listPeriodicRules() {
  const data = await apiRequest(BASE);
  return Array.isArray(data) ? data : data?.results || [];
}

export async function createPeriodicRule(payload) {
  return apiRequest(BASE, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePeriodicRule(id, payload) {
  return apiRequest(`${BASE}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deletePeriodicRule(id) {
  return apiRequest(`${BASE}${id}/`, {
    method: "DELETE",
  });
}
