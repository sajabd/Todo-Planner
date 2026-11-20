import { apiRequest } from "./client";

export const getPlans = (query) =>
  apiRequest(`/plans/?${new URLSearchParams(query)}`);

export const getPlan = (id) => apiRequest(`/plans/${id}/`);

export const createPlan = (data) =>
  apiRequest("/plans/", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updatePlan = (id, data) =>
  apiRequest(`/plans/${id}/`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deletePlan = (id) =>
  apiRequest(`/plans/${id}/`, { method: "DELETE" });

export const uploadAttachment = (planId, formData) =>
  apiRequest(`/plans/${planId}/attachments/`, {
    method: "POST",
    body: formData,
  });

export const deleteAttachment = (id) =>
  apiRequest(`/plans/attachments/${id}/`, { method: "DELETE" });
