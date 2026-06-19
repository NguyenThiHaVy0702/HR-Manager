import fetchApi from "../utils/fetchApi.js";
import { BASE_URL } from "../config/api.js";

/**
 * Load recent notifications (last 20) plus the current unread count.
 * @returns {Promise<{ items: Array, unreadCount: number }>}
 */
export async function getNotifications() {
  const { response, error } = await fetchApi(`${BASE_URL}/notifications`);
  if (error) {
    throw new Error(error.message || "Failed to load notifications");
  }
  return { items: response.data, unreadCount: response.unreadCount };
}

/**
 * Mark a single notification as read.
 * @param {number} notificationId
 * @returns {Promise<Object>} the updated notification row
 */
export async function markRead(notificationId) {
  const { response, error } = await fetchApi(
    `${BASE_URL}/notifications/${notificationId}/read`,
    "PATCH",
  );
  if (error) {
    throw new Error(error.message || "Failed to mark notification as read");
  }
  return response.data;
}

/**
 * Mark every unread notification as read for the current user.
 * @returns {Promise<number>} number of rows affected
 */
export async function markAllRead() {
  const { response, error } = await fetchApi(
    `${BASE_URL}/notifications/read-all`,
    "PATCH",
  );
  if (error) {
    throw new Error(error.message || "Failed to mark all as read");
  }
  return response.data?.affected || 0;
}
