import { apiRequest } from "./client";

// Categories API (mounted under /tasks/categories/)
export const getCategories = () => apiRequest("/tasks/categories/");

export const createCategory = (data) =>
  apiRequest("/tasks/categories/", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateCategory = (id, data) =>
  apiRequest(`/tasks/categories/${id}/`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteCategory = (id) =>
  apiRequest(`/tasks/categories/${id}/`, { method: "DELETE" });

// Tasks API (using PATCH for partial updates such as status toggling)
export const getTasks = () => apiRequest("/tasks/");

export const getTask = (id) => apiRequest(`/tasks/${id}/`);

export const createTask = (data) =>
  apiRequest("/tasks/", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateTask = (id, data) =>
  apiRequest(`/tasks/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

export const deleteTask = (id) =>
  apiRequest(`/tasks/${id}/`, { method: "DELETE" });
