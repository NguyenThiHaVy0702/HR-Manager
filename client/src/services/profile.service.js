import fetchApi from "../utils/fetchApi.js";
import { BASE_URL } from "../config/api.js";

const MARITAL_STATUS_MAP = {
  SINGLE: "single",
  MARRIED: "married",
  DIVORCED: "divorced",
  WIDOWED: "widowed",
};

function normalizeProfileResponse(user) {
  if (!user) {
    return user;
  }

  const maritalStatus = typeof user.marital_status === "string" ? user.marital_status.toUpperCase() : "";

  return {
    ...user,
    marital_status: MARITAL_STATUS_MAP[maritalStatus] || "single",
  };
}

function buildProfilePayload(payload) {
  return {
    ...payload,
    name: payload.name?.trim() || "",
    avatar: payload.avatar?.trim() || "",
    phone_num: payload.phone_num?.trim() || "",
    private_mail: payload.private_mail?.trim().toLowerCase() || "",
    address: payload.address?.trim() || "",
    marital_status: payload.marital_status?.trim().toUpperCase() || "SINGLE",
  };
}

export async function getCurrentUserProfile() {
  const { response, error } = await fetchApi(`${BASE_URL}/user/info`);

  if (error) {
    throw new Error(error.message || "Failed to load profile");
  }

  return normalizeProfileResponse(response.user);
}

export async function updateCurrentUserProfile(payload) {
  const { response, error } = await fetchApi(
    `${BASE_URL}/user/info`,
    "PATCH",
    buildProfilePayload(payload),
  );

  if (error) {
    throw new Error(error.message || "Failed to update profile");
  }

  const refreshedProfile = await getCurrentUserProfile();

  return normalizeProfileResponse(response.user || refreshedProfile);
}

export async function updateCurrentUserPassword(payload) {
  const { response, error } = await fetchApi(
    `${BASE_URL}/auth/update_password`,
    "PATCH",
    payload,
  );

  if (error) {
    throw new Error(error.message || "Failed to update password");
  }

  return response;
}
