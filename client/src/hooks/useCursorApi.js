import { useEffect, useState } from "react";
import axios from "axios";
import { useToast } from "../contexts/ToastContext";

const useCursorApi = ({
  url,
  limit = 10,
  sortBy = null,
  sortOrder = "asc",
  initLoading = true,
  extraParams = {},
  options = {},
  errorMessage = "",
}) => {
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({
    total: 0,
    limit,
    hasNext: false,
    nextCursor: null,
  });
  const [loading, setLoading] = useState(true);
  const [isFetched, setIsFetched] = useState(false);
  const [error, setError] = useState(null);
  const [cursorHistory, setCursorHistory] = useState([null]);
  const { showError } = useToast();

  const extraParamsKey = JSON.stringify(extraParams || {});

  const fetchApi = async ({ cursor = null, overrides = {} } = {}) => {
    setLoading(true);
    setError(null);
    try {
      const params = { limit, ...extraParams, ...overrides };
      if (cursor) params.cursor = cursor;
      if (sortBy) {
        params.sortBy = sortBy;
        params.sortOrder = sortOrder;
      }
      Object.keys(params).forEach((key) => {
        if (
          params[key] === null ||
          params[key] === undefined ||
          params[key] === ""
        ) {
          delete params[key];
        }
      });
      const response = await axios.get(url, {
        params,
        ...options,
      });
      if (response.status === 200) {
        setData(response.data.data);
        setMeta(response.data.meta);
      }
    } catch (err) {
      const message = err.response?.data?.message || err.message;
      setError(message);
      if (errorMessage || message) {
        showError(errorMessage || message);
      }
      console.error(err);
    } finally {
      setLoading(false);
      setIsFetched(true);
    }
  };

  useEffect(() => {
    if (initLoading) {
      setCursorHistory([null]);
      fetchApi();
    }
  }, [initLoading, extraParamsKey, sortBy, sortOrder, limit]);

  const nextPage = () => {
    if (meta.hasNext && meta.nextCursor) {
      setCursorHistory((previous) => [...previous, meta.nextCursor]);
      fetchApi({ cursor: meta.nextCursor });
    }
  };

  const previousPage = () => {
    if (cursorHistory.length > 1) {
      const updated = cursorHistory.slice(0, -1);
      setCursorHistory(updated);
      fetchApi({ cursor: updated[updated.length - 1] });
    }
  };

  const hasPrevious = cursorHistory.length > 1;

  return {
    fetchApi,
    loading,
    setData,
    setLoading,
    data,
    error,
    isFetched,
    meta,
    nextPage,
    previousPage,
    hasPrevious,
  };
};

export default useCursorApi;
