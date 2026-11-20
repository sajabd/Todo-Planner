const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
export const REGISTER_PATH = import.meta.env.VITE_REGISTER_PATH || "/account/register/";

export function getAccessToken() {
  return localStorage.getItem("planner_access");
}

export function setTokens(access, refresh) {
  if (access) localStorage.setItem("planner_access", access);
  if (refresh) localStorage.setItem("planner_refresh", refresh);
}

export function clearTokens() {
  localStorage.removeItem("planner_access");
  localStorage.removeItem("planner_refresh");
}

export function getApiBase() {
  return API_BASE;
}

function url(path) {
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function rawRequest(path, options = {}, token = getAccessToken()) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const isFormData = options.body instanceof FormData;
  if (options.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url(path), { ...options, headers });
  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof body === "string"
        ? body
        : Object.entries(body || {})
            .map(
              ([key, value]) =>
                `${key}: ${
                  Array.isArray(value)
                    ? value.join(", ")
                    : typeof value === "object"
                    ? JSON.stringify(value)
                    : value
                }`
            )
            .join("\n") || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return body;
}

export async function apiRequest(path, options = {}) {
  try {
    return await rawRequest(path, options);
  } catch (error) {
    if (error.status !== 401 || path.includes("/api/token/")) throw error;
    const refresh = localStorage.getItem("planner_refresh");
    if (!refresh) {
      clearTokens();
      throw error;
    }
    try {
      const result = await rawRequest(
        "/api/token/refresh/",
        {
          method: "POST",
          body: JSON.stringify({ refresh }),
        },
        null
      );
      setTokens(result.access, refresh);
      return await rawRequest(path, options, result.access);
    } catch (refreshError) {
      clearTokens();
      throw refreshError;
    }
  }
}
