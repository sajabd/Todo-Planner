import { apiRequest } from "./client";

const BASE = "tasks/automatic-rules/";

export async function listAutomaticRules() {
  const data = await apiRequest(BASE);
  return Array.isArray(data) ? data : data?.results || [];
}

export async function createAutomaticRule(payload) {
  return apiRequest(BASE, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAutomaticRule(id, payload) {
  return apiRequest(`${BASE}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAutomaticRule(id) {
  return apiRequest(`${BASE}${id}/`, {
    method: "DELETE",
  });
}