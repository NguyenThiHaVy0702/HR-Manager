import fetchApi from "../utils/fetchApi.js";
import { BASE_URL } from "../config/api.js";

/**
 * Fetches all users for assignment dropdowns
 */
export async function getAllUsers() {
  const { response, error } = await fetchApi(`${BASE_URL}/user/all`);
  
  if (error) {
    throw new Error(error.message || "Failed to load users");
  }
  
  return response;
}
