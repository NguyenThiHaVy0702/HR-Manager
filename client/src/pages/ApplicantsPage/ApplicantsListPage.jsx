import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, Typography, TextField, MenuItem, InputAdornment, Stack } from "@mui/material";
import { FiSearch } from "react-icons/fi";
import axios from "axios";
import BASE_URL from "../../config/api.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import ApplicantsTable from "../JobsPage/components/ApplicantsTable.jsx";
import "../JobsPage/JobsPage.css";

const ApplicantsListPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { language } = useAppPreferences();
  const { showError } = useToast();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;

  const stage = searchParams.get("stage") || "All";
  const jobId = searchParams.get("job") || "";
  const search = searchParams.get("q") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);

  const [data, setData] = useState({ data: [], meta: {} });
  const [jobs, setJobs] = useState([]);
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const updateParam = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === null || v === undefined || v === "") next.delete(k);
        else next.set(k, String(v));
      });
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    axios
      .get(`${BASE_URL}/jobs`, { withCredentials: true, params: { limit: 200 } })
      .then((r) => setJobs(r.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    axios
      .get(`${BASE_URL}/jobs/applicants`, {
        withCredentials: true,
        params: {
          page,
          limit,
          ...(stage !== "All" ? { stage } : {}),
          ...(jobId ? { jobId } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      })
      .then((r) => setData({ data: r.data.data || [], meta: r.data.meta || {} }))
      .catch((err) => showError(err.response?.data?.message || err.message));
  }, [page, limit, stage, jobId, debouncedSearch, showError]);

  const handleStageChange = (newStage) => updateParam({ stage: newStage === "All" ? null : newStage, page: 1 });

  return (
    <PageLayout title={copy.applicantsListTitle} breadcrumbs={copy.breadcrumb}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Box>
          <Typography sx={{ fontSize: "var(--app-page-title-size)", fontWeight: 800, color: "var(--app-primary)", letterSpacing: 'var(--app-page-title-letter-spacing)' }}>
            {copy.applicantsListTitle}
          </Typography>
          <Typography sx={{ color: "var(--app-muted)", fontSize: "0.875rem", mt: 0.5 }}>
            {copy.applicantsListSubtitle}
          </Typography>
        </Box>

        <Box className="jobs-box" sx={{ p: '18px 24px !important', display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center", bgcolor: '#fff !important' }}>
          <TextField
            placeholder={copy.searchApplicants}
            size="small"
            value={search}
            onChange={(e) => updateParam({ q: e.target.value, page: 1 })}
            InputProps={{ 
              startAdornment: <InputAdornment position="start"><FiSearch color="var(--app-muted)" /></InputAdornment>,
              sx: { borderRadius: '12px', bgcolor: 'var(--app-primary-light)', '& fieldset': { border: 'none' } }
            }}
            sx={{ flex: "1 1 16rem", minWidth: "12rem" }}
          />
          <TextField
            select
            size="small"
            label={copy.filterByJob}
            value={jobId}
            onChange={(e) => updateParam({ job: e.target.value || null, page: 1 })}
            sx={{ 
              minWidth: "14rem",
              '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'var(--app-primary-light)', '& fieldset': { border: 'none' } }
            }}
          >
            <MenuItem value="">{copy.allJobs}</MenuItem>
            {jobs.map((j) => (
              <MenuItem key={j.id} value={j.id} sx={{ fontWeight: 600 }}>{j.title}</MenuItem>
            ))}
          </TextField>
        </Box>

        <ApplicantsTable
          applicants={data.data}
          currentTab={stage}
          onTabChange={handleStageChange}
          onViewApplicant={(row) => navigate(`/applicants/${row.id}`)}
          pagination={data.meta}
          onPageChange={(p) => updateParam({ page: p })}
          onLimitChange={(l) => updateParam({ limit: l, page: 1 })}
          label={copy.applicants}
        />
      </Box>
    </PageLayout>
  );
};

export default ApplicantsListPage;
