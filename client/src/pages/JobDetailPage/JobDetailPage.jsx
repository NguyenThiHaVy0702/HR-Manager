import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Box, Typography, Button, Stack,
  Table, TableBody, TableCell, TableContainer, TableRow,
} from "@mui/material";
import { FiChevronLeft, FiEdit2, FiTrash2 } from "react-icons/fi";
import axios from "axios";
import BASE_URL from "../../config/api.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import {
  getEmploymentTypeLabel,
  getJobStatusLabel,
  getWorkModelLabel,
} from "../JobsPage/jobI18n.js";

const JobDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const { showError, showSuccess } = useToast();
  const userData = useSelector((state) => state.user);
  const roles = userData?.user?.roles || [];
  const canEdit = roles.some((r) =>
    ["ADMIN", "HR", "MANAGER"].includes(String(r).toUpperCase()),
  );

  const locale = language === "vi-VN" ? "vi" : "en";
  const allCopy = appText[locale];
  const copy = allCopy.jobs;
  const detailCopy = copy.jobDetail || {};

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchJob = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${BASE_URL}/jobs/${id}`, {
        withCredentials: true,
      });
      setJob(r.data.data);
    } catch (err) {
      showError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm(copy.deleteConfirm)) return;
    try {
      await axios.delete(`${BASE_URL}/jobs/${id}`, { withCredentials: true });
      showSuccess(copy.deleteSuccess);
      navigate("/jobs/vacancies");
    } catch (err) {
      showError(err.response?.data?.message || copy.deleteFailed);
    }
  };

  if (loading || !job) {
    return (
      <PageLayout title={detailCopy.title || "Job Details"} breadcrumbs={copy.breadcrumb}>
        <Box sx={{ p: 3 }}>{copy.loading}</Box>
      </PageLayout>
    );
  }

  const rows = [
    [detailCopy.jobCode, job.jobCode],
    [detailCopy.jobTitle, job.title],
    [detailCopy.department, job.department || job.departmentName || copy.generalDepartment],
    [detailCopy.employmentType, getEmploymentTypeLabel(job.employmentType, allCopy)],
    [detailCopy.workplaceType, getWorkModelLabel(job.workplaceType, allCopy)],
    [detailCopy.status, getJobStatusLabel(job.status, copy)],
    [detailCopy.vacancies, job.vacancies],
    [detailCopy.applicants, job.applicantCount],
    [detailCopy.location, job.location],
    [detailCopy.publishedAt, job.publishedAtLabel],
    [detailCopy.closingAt, job.closingAtLabel],
    [detailCopy.experienceLevel, job.experienceLevel],
  ];

  return (
    <PageLayout title={detailCopy.title || "Job Details"} breadcrumbs={copy.breadcrumb}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Button
          onClick={() => navigate(-1)}
          startIcon={<FiChevronLeft />}
          sx={{ alignSelf: "flex-start", textTransform: "none", fontWeight: 700, color: "var(--app-primary)" }}
        >
          {copy.backToJobs || "Back"}
        </Button>

        <Box className="jobs-box" sx={{ p: 2.5, display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, flexDirection: { xs: "column", sm: "row" }, gap: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--app-text)" }}>
              {job.title}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ color: "var(--app-muted)", fontSize: "0.875rem", mt: 0.5, flexWrap: "wrap" }}>
              <span>{job.jobCode}</span>
              <span>·</span>
              <span>{job.department || job.departmentName || copy.generalDepartment}</span>
              <span>·</span>
              <Box
                component="span"
                sx={{
                  display: "inline-block",
                  px: 1,
                  py: 0.25,
                  borderRadius: "0.375rem",
                  bgcolor: job.status === "OPEN" ? "var(--app-success-bg)" : "var(--app-danger-bg)",
                  color: job.status === "OPEN" ? "var(--app-success-text)" : "var(--app-danger-text)",
                  fontSize: "0.625rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                }}
              >
                {getJobStatusLabel(job.status, copy)}
              </Box>
            </Stack>
          </Box>
          {canEdit && (
            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                startIcon={<FiEdit2 />}
                onClick={() => navigate(`/jobs/${id}/edit`)}
                sx={{
                  bgcolor: "var(--app-primary)",
                  "&:hover": { bgcolor: "var(--app-primary-hover)" },
                  borderRadius: "999px",
                  textTransform: "none",
                  fontWeight: 700,
                  px: 2.5,
                }}
              >
                {copy.editJd}
              </Button>
              <Button
                startIcon={<FiTrash2 />}
                onClick={handleDelete}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  color: "error.main",
                  "&:hover": { bgcolor: "var(--app-danger-bg)" },
                }}
              >
                {copy.deleteJd}
              </Button>
            </Stack>
          )}
        </Box>

        <Box className="jobs-box" sx={{ p: 2.5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1rem", mb: 1.5, color: "var(--app-text)" }}>
            {detailCopy.title || "Job Information"}
          </Typography>
          <TableContainer className="jobs-detail-table-wrap">
            <Table>
              <TableBody>
                {rows.map(([label, value]) => (
                  <TableRow key={label}>
                    <TableCell className="jobs-detail-label-cell">{label}</TableCell>
                    <TableCell className="jobs-detail-value-cell">{value || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <Box className="jobs-box" sx={{ p: 2.5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1rem", mb: 1.5, color: "var(--app-text)" }}>
            {detailCopy.description || "Description"}
          </Typography>
          <Box className="jobs-detail-panel">
            <Typography
              sx={{
                whiteSpace: "pre-wrap",
                lineHeight: 1.7,
                color: "var(--app-text)",
                fontSize: "0.875rem",
              }}
            >
              {job.description || copy.noDescription}
            </Typography>
          </Box>
        </Box>
      </Box>

    </PageLayout>
  );
};

export default JobDetailPage;
