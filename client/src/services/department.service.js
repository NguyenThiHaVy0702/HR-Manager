import fetchApi from "../utils/fetchApi.js";
import { BASE_URL } from "../config/api.js";

/**
 * Fetches all departments
 */
export async function getAllDepartments() {
  const { response, error } = await fetchApi(`${BASE_URL}/departments`);
  
  if (error) {
    throw new Error(error.message || "Failed to load departments");
  }
  
  return response;
}
