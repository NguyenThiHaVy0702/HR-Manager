import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box, Typography, Button, Stack, MenuItem, TextField,
} from "@mui/material";
import { FiChevronLeft, FiSave, FiX } from "react-icons/fi";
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

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "0.75rem",
    backgroundColor: "var(--app-surface)",
    color: "var(--app-text)",
    "& fieldset": { borderColor: "var(--app-input-border)" },
    "&:hover fieldset": { borderColor: "var(--app-input-border-strong)" },
    "&.Mui-focused fieldset": {
      borderColor: "var(--app-primary)",
      borderWidth: "2px",
    },
  },
  "& .MuiInputLabel-root": {
    color: "var(--app-muted)",
    fontWeight: 500,
    fontSize: "0.875rem",
  },
  "& .MuiInputLabel-root.Mui-focused": { color: "var(--app-primary)" },
  "& .MuiSelect-icon": { color: "var(--app-muted)" },
};

const emptyForm = {
  jobCode: "",
  title: "",
  departmentId: "",
  employmentType: "Full-Time",
  workplaceType: "On-site",
  vacancies: 1,
  status: "OPEN",
  experienceLevel: "",
  location: "",
  description: "",
  publishedAt: "",
  closingAt: "",
};

const JobEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const { showError, showSuccess } = useToast();
  const locale = language === "vi-VN" ? "vi" : "en";
  const allCopy = appText[locale];
  const copy = allCopy.jobs;
  const formCopy = copy.form || {};

  const [formData, setFormData] = useState(emptyForm);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [jobRes, deptRes] = await Promise.all([
          axios.get(`${BASE_URL}/jobs/${id}`, { withCredentials: true }),
          axios.get(`${BASE_URL}/jobs/departments`, { withCredentials: true }),
        ]);
        if (cancelled) return;
        const job = jobRes.data.data;
        setFormData({
          jobCode: job.jobCode || "",
          title: job.title || "",
          departmentId: job.departmentId || "",
          employmentType: job.employmentType || "Full-Time",
          workplaceType: job.workplaceType || "On-site",
          vacancies: job.vacancies || 1,
          status: job.status || "OPEN",
          experienceLevel: job.experienceLevel || "",
          location: job.location || "",
          description: job.description || "",
          publishedAt: job.publishedAt?.split("T")[0] || "",
          closingAt: job.closingAt?.split("T")[0] || "",
        });
        setDepartments(deptRes.data.data || []);
      } catch (err) {
        if (!cancelled) showError(err.response?.data?.message || err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, showError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.patch(
        `${BASE_URL}/jobs/${id}`,
        {
          ...formData,
          vacancies: Number(formData.vacancies),
          departmentId: formData.departmentId || null,
        },
        { withCredentials: true },
      );
      showSuccess(copy.updateSuccess);
      navigate(`/jobs/${id}`, { replace: true });
    } catch (err) {
      showError(err.response?.data?.message || copy.updateFailed);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageLayout title={formCopy.editTitle || "Edit Job"} breadcrumbs={copy.breadcrumb}>
        <Box sx={{ p: 3 }}>{copy.loading}</Box>
      </PageLayout>
    );
  }

  return (
    <PageLayout title={formCopy.editTitle || "Edit Job"} breadcrumbs={copy.breadcrumb}>
      <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Button
          type="button"
          onClick={() => navigate(-1)}
          startIcon={<FiChevronLeft />}
          sx={{ alignSelf: "flex-start", textTransform: "none", fontWeight: 700, color: "var(--app-primary)" }}
        >
          {copy.backToJobs || "Back"}
        </Button>

        <Box className="jobs-box" sx={{ p: 2.5, display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, flexDirection: { xs: "column", sm: "row" }, gap: 1.5 }}>
          <Typography sx={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--app-text)" }}>
            {formCopy.editTitle || "Edit Job"}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              type="button"
              startIcon={<FiX />}
              onClick={() => navigate(-1)}
              disabled={saving}
              sx={{ textTransform: "none", fontWeight: 700, color: "var(--app-muted)" }}
            >
              {formCopy.cancel || "Cancel"}
            </Button>
            <Button
              type="submit"
              variant="contained"
              startIcon={<FiSave />}
              disabled={saving}
              sx={{
                bgcolor: "var(--app-primary)",
                "&:hover": { bgcolor: "var(--app-primary-hover)" },
                borderRadius: "999px",
                textTransform: "none",
                fontWeight: 700,
                px: 2.5,
              }}
            >
              {saving ? (formCopy.saving || "Saving...") : (formCopy.update || "Save")}
            </Button>
          </Stack>
        </Box>

        <Box className="jobs-box" sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label={formCopy.jdCode} name="jobCode" value={formData.jobCode} onChange={handleChange} fullWidth required sx={fieldSx} />
              <TextField label={formCopy.jobTitle} name="title" value={formData.title} onChange={handleChange} fullWidth required sx={fieldSx} />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField select label={formCopy.department} name="departmentId" value={formData.departmentId} onChange={handleChange} fullWidth sx={fieldSx}>
                <MenuItem value="">{copy.unassigned}</MenuItem>
                {departments.map((d) => (
                  <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                ))}
              </TextField>
              <TextField label={formCopy.vacancies} name="vacancies" type="number" value={formData.vacancies} onChange={handleChange} fullWidth inputProps={{ min: 0 }} sx={fieldSx} />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField select label={formCopy.employmentType} name="employmentType" value={formData.employmentType} onChange={handleChange} fullWidth sx={fieldSx}>
                {["Full-Time", "Part-Time", "Internship", "Contract"].map((it) => (
                  <MenuItem key={it} value={it}>{getEmploymentTypeLabel(it, allCopy)}</MenuItem>
                ))}
              </TextField>
              <TextField select label={formCopy.workplaceType} name="workplaceType" value={formData.workplaceType} onChange={handleChange} fullWidth sx={fieldSx}>
                {["On-site", "Remote", "Hybrid"].map((it) => (
                  <MenuItem key={it} value={it}>{getWorkModelLabel(it, allCopy)}</MenuItem>
                ))}
              </TextField>
              <TextField select label={formCopy.status} name="status" value={formData.status} onChange={handleChange} fullWidth sx={fieldSx}>
                {["OPEN", "DRAFT", "CLOSED"].map((it) => (
                  <MenuItem key={it} value={it}>{getJobStatusLabel(it, copy)}</MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label={formCopy.experienceLevel} name="experienceLevel" value={formData.experienceLevel} onChange={handleChange} fullWidth sx={fieldSx} />
              <TextField label={formCopy.location} name="location" value={formData.location} onChange={handleChange} fullWidth sx={fieldSx} />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label={formCopy.publishedAt} type="date" name="publishedAt" value={formData.publishedAt} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} sx={fieldSx} />
              <TextField label={formCopy.closingAt} type="date" name="closingAt" value={formData.closingAt} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} sx={fieldSx} />
            </Stack>

            <TextField label={formCopy.description} name="description" value={formData.description} onChange={handleChange} fullWidth multiline rows={6} sx={fieldSx} />
          </Stack>
        </Box>
      </Box>
    </PageLayout>
  );
};

export default JobEditPage;
