import React, { useEffect, useState } from "react";
import axios from "axios";
import { useToast } from "../contexts/ToastContext";

/**
 *
 * @param url
 * @param initLoading
 * @param options
 * @param errorMessage - Optional error toast message
 * @param silentErrors - If true, suppresses the error toast (useful for auth checks)
 * @returns {{fetchApi: (function({endpoint?: *}=): Promise<void>)|*, loading: boolean, setData: (value: (prevState: undefined) => undefined) => void, setLoading: (value: (((prevState: boolean) => boolean) | boolean)) => void, data: undefined, isFetched: boolean}}
 */
const useFetchApi = ({
  url,
  initLoading = true,
  options = {},
  errorMessage = "",
  silentErrors = false,
}) => {
  const [data, setData] = useState();
  const [loading, setLoading] = useState(Boolean(initLoading));
  const [isFetched, setIsFetched] = useState(false);
  const [error, setError] = useState(null);
  const { showError } = useToast();

  const fetchApi = async ({ endpoint = url } = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(endpoint, { ...options });
      if (response.status === 200) {
        setData(response.data);
      }
} catch (err) {
      const message = err.response?.data?.message || err.message;
      setError(message);
      if (!silentErrors && (errorMessage || message)) {
        showError(errorMessage || message);
      }
      console.error(err);
    } finally {
      setLoading(false);
      setIsFetched(true);
    }
  };
  useEffect(() => {
    if (initLoading && url) {
      fetchApi();
      return;
    }

    setLoading(false);
  }, [initLoading, url]);

  return {
    fetchApi,
    loading,
    setData,
    setLoading,
    data,
    error,
    isFetched,
  };
};

export default useFetchApi;
