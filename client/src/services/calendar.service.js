import fetchApi from "../utils/fetchApi.js";
import { BASE_URL } from "../config/api.js";

/**
 * Fetches all calendar events visible to the current user
 */
export async function getMyEvents() {
  const { response, error } = await fetchApi(`${BASE_URL}/calendar/my-events`);
  
  if (error) {
    const err = new Error(error.message || "Failed to load calendar events");
    err.status = error.status;
    err.code = error.code;
    throw err;
  }
  
  return response;
}

/**
 * Creates a new calendar event
 * @param {Object} eventData - { title, description, category, color, start_time, end_time, type, target_role, department_id, assigned_to }
 */
export async function createCalendarEvent(eventData) {
  const { response, error } = await fetchApi(`${BASE_URL}/calendar/events`, "POST", eventData);
  
  if (error) {
    const err = new Error(error.message || "Failed to create event");
    err.status = error.status;
    err.code = error.code;
    throw err;
  }
  
  return response;
}

/**
 * Updates an existing calendar event
 * @param {number} eventId
 * @param {Object} eventData
 */
export async function updateCalendarEvent(eventId, eventData) {
  const { response, error } = await fetchApi(`${BASE_URL}/calendar/events/${eventId}`, "PUT", eventData);
  
  if (error) {
    const err = new Error(error.message || "Failed to update event");
    err.status = error.status;
    err.code = error.code;
    throw err;
  }
  
  return response;
}

/**
 * Deletes a calendar event
 * @param {number} eventId 
 */
export async function deleteCalendarEvent(eventId) {
  const { response, error } = await fetchApi(`${BASE_URL}/calendar/events/${eventId}`, "DELETE");
  
  if (error) {
    const err = new Error(error.message || "Failed to delete event");
    err.status = error.status;
    err.code = error.code;
    throw err;
  }
  
  return response;
}

/**
 * Toggles the completion status of a task-type event
 * @param {number} eventId 
 * @param {boolean} isCompleted 
 */
export async function toggleTaskStatus(eventId, isCompleted) {
  const { response, error } = await fetchApi(
    `${BASE_URL}/calendar/tasks/${eventId}/toggle`, 
    "PATCH", 
    { is_completed: isCompleted }
  );
  
  if (error) {
    const err = new Error(error.message || "Failed to update task status");
    err.status = error.status;
    err.code = error.code;
    throw err;
  }
  
  return response;
}
