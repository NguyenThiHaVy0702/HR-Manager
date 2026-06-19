import { useState } from "react";
import axios from "axios";
import { useToast } from "../contexts/ToastContext";

/**
 * Custom hook for DELETE API
 * @param {string} url - API endpoint
 * @param {object} options - axios config (headers, params, ...)
 * @param {string} successMessage - Optional success toast message
 * @param {string} errorMessage - Optional error toast message
 */
const useDeleteApi = ({
  url,
  options = {},
  successMessage = "",
  errorMessage = "",
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [response, setResponse] = useState(null);
  const { showSuccess, showError } = useToast();

  const handleDelete = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await axios.delete(url, {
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
    handleDelete,
  };
};

export default useDeleteApi;
