import { useState } from "react";
import axios from "axios";
import { useToast } from "../contexts/ToastContext";

export const usePostApi = ({
  url,
  options = {},
  successfulAction = () => {},
  successMessage = "",
  errorMessage = "",
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { showSuccess, showError } = useToast();

  const handleCreate = async (data) => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(url, data, { ...options });

      if (response.status === 200 || response.status === 201) {
        if (successMessage) {
          showSuccess(successMessage);
        }
        successfulAction();
      }

      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (err) {
      const message = err.response?.data?.message || err.message;
      const status = err.response?.status;

      setError(message);
      if (errorMessage || message) {
        showError(errorMessage || message);
      }

      return {
        success: false,
        error: message,
        status,
      };
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, handleCreate };
};
