import React, { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  IconButton,
} from "@mui/material";
import { IoClose } from "react-icons/io5";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { getEmploymentTypeLabel, getJobStatusLabel, getWorkModelLabel } from "../jobI18n.js";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    backgroundColor: "#ffffff",
    color: "var(--app-text)",
    "& fieldset": {
      borderColor: "var(--app-input-border)",
    },
    "&:hover fieldset": {
      borderColor: "var(--app-input-border-strong)",
    },
    "&.Mui-focused fieldset": {
      borderColor: "var(--app-primary)",
      borderWidth: "2px",
    },
  },
  "& .MuiInputLabel-root": {
    color: "var(--app-muted)",
    fontWeight: 500,
    fontSize: "14px",
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: "var(--app-primary)",
  },
  "& .MuiSelect-icon": {
    color: "var(--app-muted)",
  },
  "& .MuiInputBase-input::placeholder": {
    color: "var(--app-subtle)",
    opacity: 1,
  },
};

const getDefaultForm = (template) => {
  const today = new Date().toISOString().split("T")[0];
  const nextMonth = new Date();
  nextMonth.setDate(nextMonth.getDate() + 30);
  const closing = nextMonth.toISOString().split("T")[0];

  return {
    jobCode: "",
    title: "",
    departmentId: "",
    employmentType: "Full-Time",
    workplaceType: "On-site",
    vacancies: 1,
    status: "OPEN",
    experienceLevel: "",
    location: "",
    description: template,
    publishedAt: today,
    closingAt: closing,
  };
};

const JobFormModal = ({
  open,
  onClose,
  onSubmit,
  departments = [],
  initialData = null,
  loading = false,
}) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const allCopy = appText[locale];
  const copy = allCopy.jobs;
  const formCopy = copy.form;
  const [formData, setFormData] = useState(() => getDefaultForm(formCopy.template));

  useEffect(() => {
    if (!open) return;

    if (initialData) {
      setFormData({
        jobCode: initialData.jobCode || "",
        title: initialData.title || "",
        departmentId: initialData.departmentId || "",
        employmentType: initialData.employmentType || "Full-Time",
        workplaceType: initialData.workplaceType || "On-site",
        vacancies: initialData.vacancies || 1,
        status: initialData.status || "OPEN",
        experienceLevel: initialData.experienceLevel || "",
        location: initialData.location || "",
        description: initialData.description || "",
        publishedAt: initialData.publishedAt?.split("T")[0] || "",
        closingAt: initialData.closingAt?.split("T")[0] || "",
      });
      return;
    }

    setFormData(getDefaultForm(formCopy.template));
  }, [initialData, open, formCopy.template]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    await onSubmit({
      ...formData,
      vacancies: Number(formData.vacancies),
      departmentId: formData.departmentId || null,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      disableScrollLock={true}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: "24px",
          border: "1px solid var(--app-border)",
          background: "#ffffff",
          color: "var(--app-text)",
          boxShadow: "var(--app-card-shadow)",
        },
      }}
    >
      <DialogTitle
        sx={{
          px: 3,
          pt: 3,
          pb: 2,
          fontSize: "30px",
          fontWeight: 700,
          color: "var(--app-text)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid var(--app-border)",
        }}
      >
        {initialData ? formCopy.editTitle : formCopy.createTitle}
        <IconButton
          onClick={onClose}
          sx={{
            color: "var(--app-muted)",
            "&:hover": { color: "var(--app-text)" },
          }}
        >
          <IoClose />
        </IconButton>
      </DialogTitle>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', maxHeight: 'calc(90vh - 80px)' }}>
        <DialogContent dividers sx={{ px: 3, py: 2 }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label={formCopy.jdCode}
                name="jobCode"
                value={formData.jobCode}
                onChange={handleChange}
                fullWidth
                required
                sx={fieldSx}
              />
              <TextField
                label={formCopy.jobTitle}
                name="title"
                value={formData.title}
                onChange={handleChange}
                fullWidth
                required
                sx={fieldSx}
              />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                select
                label={formCopy.department}
                name="departmentId"
                value={formData.departmentId}
                onChange={handleChange}
                fullWidth
                required
                sx={fieldSx}
              >
                <MenuItem value="" disabled>{copy.unassigned}</MenuItem>
                {departments.map((department) => (
                  <MenuItem key={department.id} value={department.id}>
                    {department.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label={formCopy.vacancies}
                name="vacancies"
                type="number"
                value={formData.vacancies}
                onChange={handleChange}
                fullWidth
                inputProps={{ min: 0 }}
                sx={fieldSx}
              />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                select
                label={formCopy.employmentType}
                name="employmentType"
                value={formData.employmentType}
                onChange={handleChange}
                fullWidth
                sx={fieldSx}
              >
                {["Full-Time", "Part-Time", "Internship", "Contract"].map((item) => (
                  <MenuItem key={item} value={item}>
                    {getEmploymentTypeLabel(item, allCopy)}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label={formCopy.workplaceType}
                name="workplaceType"
                value={formData.workplaceType}
                onChange={handleChange}
                fullWidth
                sx={fieldSx}
              >
                {["On-site", "Remote", "Hybrid"].map((item) => (
                  <MenuItem key={item} value={item}>
                    {getWorkModelLabel(item, allCopy)}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label={formCopy.status}
                name="status"
                value={formData.status}
                onChange={handleChange}
                fullWidth
                sx={fieldSx}
              >
                {["OPEN", "DRAFT", "CLOSED"].map((item) => (
                  <MenuItem key={item} value={item}>
                    {getJobStatusLabel(item, copy)}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label={formCopy.experienceLevel}
                name="experienceLevel"
                value={formData.experienceLevel}
                onChange={handleChange}
                fullWidth
                sx={fieldSx}
              />
              <TextField
                label={formCopy.location}
                name="location"
                value={formData.location}
                onChange={handleChange}
                fullWidth
                sx={fieldSx}
              />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label={formCopy.publishedAt}
                type="date"
                name="publishedAt"
                value={formData.publishedAt}
                onChange={handleChange}
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
                sx={fieldSx}
              />
              <TextField
                label={formCopy.closingAt}
                type="date"
                name="closingAt"
                value={formData.closingAt}
                onChange={handleChange}
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
                sx={fieldSx}
              />
            </Stack>

            <TextField
              label={formCopy.description}
              name="description"
              value={formData.description}
              onChange={handleChange}
              fullWidth
              multiline
              rows={4}
              sx={fieldSx}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1.5, borderTop: "1px solid var(--app-border)" }}>
          <Button
            onClick={onClose}
            disabled={loading}
            sx={{
              color: "var(--app-muted)",
              fontWeight: 700,
              textTransform: "none",
              borderRadius: "12px",
              px: 2,
            }}
          >
            {formCopy.cancel}
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            sx={{
              backgroundColor: "var(--app-primary)",
              color: "#fff",
              textTransform: "none",
              fontWeight: 700,
              borderRadius: "12px",
              px: 3,
              boxShadow: "0 6px 20px var(--app-primary-soft)",
              "&:hover": {
                backgroundColor: "var(--app-primary-hover)",
                boxShadow: "0 8px 24px var(--app-primary-soft)",
              },
            }}
          >
            {loading ? formCopy.saving : initialData ? formCopy.update : formCopy.create}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default JobFormModal;
