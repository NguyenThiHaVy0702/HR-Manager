import React from "react";
import { Box, Typography, Stack, Button, IconButton } from "@mui/material";
import { FiBriefcase, FiMapPin, FiUsers, FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { getEmploymentTypeLabel, getJobStatusLabel, getWorkModelLabel } from "../../JobsPage/jobI18n.js";

const VacancyCard = ({ job, onView, onEdit, onDelete, canEdit = false }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const allCopy = appText[locale];
  const copy = allCopy.jobs;

  return (
    <Box
      sx={{
        position: "relative",
        border: "1px solid var(--app-table-border)",
        borderRadius: "1.25rem",
        padding: "1.25rem",
        bgcolor: "var(--app-surface)",
        transition: "all 0.2s ease",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        "&:hover": {
          borderColor: "var(--app-primary)",
          transform: "translateY(-2px)",
          "& .vacancy-card-actions": { opacity: 1 },
        },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1.5}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, color: "var(--app-text)", fontSize: "1rem", mb: 0.5 }} noWrap>
            {job.title}
          </Typography>
          <Box
            sx={{
              display: "inline-block",
              px: 1,
              py: 0.25,
              borderRadius: "0.375rem",
              bgcolor: job.status === "OPEN" ? "var(--app-success-bg)" : "var(--app-danger-bg)",
              color: job.status === "OPEN" ? "var(--app-success-text)" : "var(--app-danger-text)",
              fontSize: "0.625rem",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            {getJobStatusLabel(job.status, copy)}
          </Box>
        </Box>

        {canEdit && (
          <Box
            className="vacancy-card-actions"
            sx={{
              opacity: 0,
              transition: "opacity 0.2s ease",
              display: "flex",
              gap: 0.5,
              position: "absolute",
              top: "0.75rem",
              right: "0.75rem",
            }}
          >
            <IconButton
              size="small"
              onClick={() => onEdit?.(job)}
              sx={{ bgcolor: "var(--app-surface)", "&:hover": { bgcolor: "var(--app-table-border)" } }}
            >
              <FiEdit2 size={14} />
            </IconButton>
            <IconButton
              size="small"
              onClick={() => onDelete?.(job)}
              sx={{ bgcolor: "var(--app-surface)", color: "error.main", "&:hover": { bgcolor: "var(--app-danger-bg)" } }}
            >
              <FiTrash2 size={14} />
            </IconButton>
          </Box>
        )}
      </Stack>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, alignItems: "center", mb: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "var(--app-muted)" }}>
          <FiBriefcase size={14} />
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {getEmploymentTypeLabel(job.employmentType, allCopy)}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "var(--app-muted)" }}>
          <FiMapPin size={14} />
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {getWorkModelLabel(job.workplaceType, allCopy) || job.location}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "var(--app-primary)", ml: "auto" }}>
          <FiUsers size={14} />
          <Typography variant="caption" sx={{ fontWeight: 800, fontSize: "0.875rem" }}>
            {job.applicantCount}
          </Typography>
        </Box>
      </Box>

      <Button
        variant="text"
        startIcon={<FiEye />}
        onClick={() => onView?.(job)}
        sx={{
          mt: "auto",
          px: 0,
          textTransform: "none",
          fontWeight: 700,
          color: "var(--app-primary)",
          justifyContent: "flex-start",
          "&:hover": { bgcolor: "transparent", opacity: 0.8 },
        }}
      >
        {copy.viewJd}
      </Button>
    </Box>
  );
};

export default VacancyCard;
