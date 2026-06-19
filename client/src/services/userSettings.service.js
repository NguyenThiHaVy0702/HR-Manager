import fetchApi from "../utils/fetchApi.js";
import { BASE_URL } from "../config/api.js";

/**
 * Load the current user's settings.
 * Returns: { dark_mode, language, notify_email, notify_push, notify_weekly }.
 * If the server has no row for this user, it returns defaults.
 */
export async function getMySettings() {
  const { response, error } = await fetchApi(`${BASE_URL}/user/me/settings`);
  if (error) {
    throw new Error(error.message || "Failed to load settings");
  }
  return response.data;
}

/**
 * Persist a partial settings update.
 *
 * @param {Object} partial - any subset of
 *   { dark_mode: boolean, language: 'en-US'|'vi-VN', notify_email: boolean,
 *     notify_push: boolean, notify_weekly: boolean }
 * @returns {Promise<Object>} the updated full settings object.
 */
export async function updateMySettings(partial) {
  const { response, error } = await fetchApi(
    `${BASE_URL}/user/me/settings`,
    "PATCH",
    partial,
  );
  if (error) {
    throw new Error(error.message || "Failed to update settings");
  }
  return response.data;
}
