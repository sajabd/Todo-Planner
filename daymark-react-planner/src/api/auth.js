import { REGISTER_PATH, rawRequest, setTokens, apiRequest } from "./client";

export async function login(username, password) {
  const result = await rawRequest(
    "/api/token/",
    {
      method: "POST",
      body: JSON.stringify({ username, password }),
    },
    null
  );
  setTokens(result.access, result.refresh);
  return result;
}

export async function register(username, password, email = "", telegramChatId = "") {
  const trimmedEmail = (email || "").trim();
  const trimmedChatId = (telegramChatId || "").trim();
  return rawRequest(
    REGISTER_PATH,
    {
      method: "POST",
      body: JSON.stringify({
        username,
        password,
        email: trimmedEmail,
        telegram_chat_id: trimmedChatId || null,
      }),
    },
    null
  );
}

export const getCurrentUser = () => apiRequest("/accounts/me/");

export const updateCurrentUser = (data) =>
  apiRequest("/accounts/me/", {
    method: "PATCH",
    body: JSON.stringify(data),
  });