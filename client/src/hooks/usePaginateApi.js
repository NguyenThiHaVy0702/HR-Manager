import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useToast } from "../contexts/ToastContext";

const usePaginateApi = ({
  url,
  limit = 10,
  sortBy = null,
  sortOrder = "asc",
  initLoading = true,
  extraParams = {},
  options = {},
  errorMessage = "",
}) => {
  const [page, setPage] = useState(1);
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [loading, setLoading] = useState(true);
  const [isFetched, setIsFetched] = useState(false);
  const [error, setError] = useState(null);
  const { showError } = useToast();

  const extraParamsKey = JSON.stringify(extraParams || {});
  const didMountRef = useRef(false);

  const fetchApi = async ({ pageNumber = page } = {}) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: pageNumber, limit, ...extraParams };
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
      const response = await axios.get(url, { params, ...options });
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

  // Fetch on page change (only).
  useEffect(() => {
    if (initLoading) fetchApi({ pageNumber: page });
  }, [page, initLoading]);

  // Reset to page 1 when filters/sort/limit change.
  // If already on page 1, fetch directly (since setPage won't re-trigger the page effect).
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (page === 1) {
      fetchApi({ pageNumber: 1 });
    } else {
      setPage(1);
    }
  }, [extraParamsKey, sortBy, sortOrder, limit]);

  const nextPage = () => {
    if (meta.hasNext) setPage((previous) => previous + 1);
  };

  const previousPage = () => {
    if (meta.hasPrev) setPage((previous) => previous - 1);
  };

  const goToPage = (targetPage) => {
    if (targetPage >= 1 && targetPage <= (meta.totalPages || 1))
      setPage(targetPage);
  };

  return {
    fetchApi,
    loading,
    setData,
    setLoading,
    data,
    error,
    isFetched,
    meta,
    page,
    setPage,
    nextPage,
    previousPage,
    goToPage,
  };
};

export default usePaginateApi;
