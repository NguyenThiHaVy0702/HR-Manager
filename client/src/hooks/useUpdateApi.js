import { useState } from "react";
import axios from "axios";
import { useToast } from "../contexts/ToastContext";

/**
 * Custom hook for UPDATE (PUT / PATCH)
 *
 * @param {string} url - API endpoint
 * @param {"put" | "patch"} method - HTTP method (default: "patch")
 * @param options
 * @param successMessage - Optional success toast message
 * @param errorMessage - Optional error toast message
 */
const useUpdateApi = ({
  url,
  method = "patch",
  options = {},
  successMessage = "",
  errorMessage = "",
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [response, setResponse] = useState(null);
  const { showSuccess, showError } = useToast();

  const handleUpdate = async (customData = null) => {
    setLoading(true);
    setError(null);

    try {
      const res = await axios({
        method,
        url,
        data: customData,
        ...options,
      });

      setResponse(res.data);
      if (successMessage) {
        showSuccess(successMessage);
      }
      return res.data;
    } catch (err) {
      const message = err.response?.data?.message || err.message;
      setError(err);
      if (errorMessage || message) {
        showError(errorMessage || message);
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    response,
    handleUpdate,
  };
};

export default useUpdateApi;
