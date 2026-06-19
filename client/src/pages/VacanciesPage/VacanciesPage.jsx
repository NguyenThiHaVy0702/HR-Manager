import React, { useEffect, useState, useCallback } from "react";
import { Box, Typography, Button } from "@mui/material";
import { FiPlus, FiChevronLeft } from "react-icons/fi";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import BASE_URL from "../../config/api.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import VacanciesToolbar from "./components/VacanciesToolbar.jsx";
import VacanciesGrid from "./components/VacanciesGrid.jsx";
import VacanciesTable from "./components/VacanciesTable.jsx";
import JobFormModal from "../JobsPage/components/JobFormModal.jsx";

const DEFAULT_LIMIT_GRID = 8;
const DEFAULT_LIMIT_LIST = 10;

const VacanciesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const { showError, showSuccess } = useToast();
  const userData = useSelector((state) => state.user);
  const roles = userData?.user?.roles || [];
  const canEdit = roles.some((r) => ["ADMIN", "HR", "MANAGER"].includes(String(r).toUpperCase()));

  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;

  const view = searchParams.get("view") || "list";
  const type = searchParams.get("type") || "All";
  const search = searchParams.get("q") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || (view === "list" ? DEFAULT_LIMIT_LIST : DEFAULT_LIMIT_GRID), 10);

  const [vacancies, setVacancies] = useState([]);
  const [meta, setMeta] = useState({});
  const [departments, setDepartments] = useState([]);
  const [editingJob, setEditingJob] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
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

  const fetchData = useCallback(async () => {
    try {
      const response = await axios.get(`${BASE_URL}/jobs`, {
        withCredentials: true,
        params: {
          page,
          limit,
          ...(type !== "All" ? { type } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      });
      setVacancies(response.data.data || []);
      setMeta(response.data.meta || {});
    } catch (err) {
      showError(err.response?.data?.message || copy.loadVacanciesFailed);
    }
  }, [page, limit, type, debouncedSearch, copy.loadVacanciesFailed, showError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    axios
      .get(`${BASE_URL}/jobs/departments`, { withCredentials: true })
      .then((r) => setDepartments(r.data.data || []))
      .catch(() => {});
  }, []);

  const handleDelete = async (job) => {
    if (!window.confirm(copy.deleteConfirm)) return;
    try {
      await axios.delete(`${BASE_URL}/jobs/${job.id}`, { withCredentials: true });
      showSuccess(copy.deleteSuccess);
      fetchData();
    } catch (err) {
      showError(err.response?.data?.message || copy.deleteFailed);
    }
  };

  const handleSubmit = async (formData) => {
    setSaving(true);
    try {
      if (editingJob) {
        await axios.patch(`${BASE_URL}/jobs/${editingJob.id}`, formData, { withCredentials: true });
        showSuccess(copy.updateSuccess);
      } else {
        await axios.post(`${BASE_URL}/jobs`, formData, { withCredentials: true });
        showSuccess(copy.createSuccess);
      }
      setIsFormOpen(false);
      setEditingJob(null);
      fetchData();
    } catch (err) {
      showError(err.response?.data?.message || copy.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageLayout title={copy.vacanciesPageTitle} breadcrumbs={copy.breadcrumb}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Button
          onClick={() => navigate("/jobs")}
          startIcon={<FiChevronLeft />}
          sx={{ alignSelf: "flex-start", textTransform: "none", fontWeight: 700, color: "var(--app-primary)" }}
        >
          {copy.backToJobs || "Back to Jobs"}
        </Button>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, flexDirection: { xs: "column", sm: "row" }, gap: 1 }}>
          <Box>
            <Typography sx={{ fontSize: "var(--app-page-title-size)", fontWeight: 800, color: "var(--app-primary)" }}>
              {copy.vacanciesPageTitle}
            </Typography>
            <Typography sx={{ color: "var(--app-muted)", fontSize: "0.875rem" }}>
              {copy.vacanciesPageSubtitle}
            </Typography>
          </Box>
          {canEdit && (
            <Button
              variant="contained"
              startIcon={<FiPlus />}
              onClick={() => { setEditingJob(null); setIsFormOpen(true); }}
              sx={{
                bgcolor: "var(--app-primary)",
                "&:hover": { bgcolor: "var(--app-primary-hover)", transform: "translateY(-1px)" },
                borderRadius: "999px",
                textTransform: "none",
                fontSize: "0.875rem",
                fontWeight: 700,
                px: 3.5,
                py: 1,
              }}
            >
              {copy.createJd}
            </Button>
          )}
        </Box>

        <Box className="jobs-box" sx={{ p: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <VacanciesToolbar
            search={search}
            onSearchChange={(v) => updateParam({ q: v, page: 1 })}
            type={type}
            onTypeChange={(v) => updateParam({ type: v === "All" ? null : v, page: 1 })}
            view={view}
            onViewChange={(v) => updateParam({ view: v, page: 1 })}
          />

          {view === "grid" ? (
            <VacanciesGrid
              vacancies={vacancies}
              canEdit={canEdit}
              onView={(job) => navigate(`/jobs/${job.id}`)}
              onEdit={(job) => { setEditingJob(job); setIsFormOpen(true); }}
              onDelete={handleDelete}
              pagination={meta}
              onPageChange={(p) => updateParam({ page: p })}
              onLimitChange={(l) => updateParam({ limit: l, page: 1 })}
            />
          ) : (
            <VacanciesTable
              vacancies={vacancies}
              canEdit={canEdit}
              onView={(job) => navigate(`/jobs/${job.id}`)}
              onEdit={(job) => { setEditingJob(job); setIsFormOpen(true); }}
              onDelete={handleDelete}
              pagination={meta}
              onPageChange={(p) => updateParam({ page: p })}
              onLimitChange={(l) => updateParam({ limit: l, page: 1 })}
            />
          )}
        </Box>
      </Box>

      <JobFormModal
        open={isFormOpen}
        onClose={() => { setIsFormOpen(false); setEditingJob(null); }}
        onSubmit={handleSubmit}
        departments={departments}
        initialData={editingJob}
        loading={saving}
      />
    </PageLayout>
  );
};

export default VacanciesPage;
