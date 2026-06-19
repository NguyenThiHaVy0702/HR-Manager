import axios from "axios";

/**
 * A function for making HTTP requests using Axios
 * @param {string}      url       - The full URL to request
 * @param {string}      [method="GET"] - HTTP method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
 * @param {object|null} [data=null]    - Request payload for POST / PUT / PATCH
 * @param {object}      [headers={}]   - Additional request headers
 * @returns {Promise<{ response: any, error: string|null, loading: boolean }>}
 */

async function fetchApi(url, method = "GET", data = null, headers = {}) {
  try {
    const response = await axios({
      url: url,
      method: method,
      data: data,
      headers: headers,
      withCredentials: true,
    });
    return { response: response.data, error: null, loading: false };
  } catch (error) {
    const status = error.response?.status;
    const dataPayload = error.response?.data;

    if (dataPayload && typeof dataPayload === "object") {
      return {
        response: null,
        error: {
          ...dataPayload,
          status,
          message: dataPayload.message || error.message,
        },
        loading: false,
      };
    }

    return {
      response: null,
      error: { message: error.message, status },
      loading: false,
    };
  }
}

export default fetchApi;
