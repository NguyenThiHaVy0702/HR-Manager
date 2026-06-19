import fetchApi from "../utils/fetchApi.js";
import { BASE_URL } from "../config/api.js";

/**
 * Uploads an avatar file to the server, which forwards it to Cloudinary
 * and returns the secure URL. Caller is responsible for persisting the URL
 * via PATCH /user/info.
 *
 * @param {File} file
 * @returns {Promise<string>} secure URL
 */
export async function uploadAvatar(file) {
  if (!file) {
    throw new Error("No file selected");
  }

  const formData = new FormData();
  formData.append("file", file);

  const { response, error } = await fetchApi(
    `${BASE_URL}/user/me/avatar`,
    "POST",
    formData,
  );

  if (error) {
    throw new Error(error.message || "Image upload failed");
  }
  return response.url;
}
