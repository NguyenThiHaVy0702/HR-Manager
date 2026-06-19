import React, { useRef } from "react";
import { Box, Typography, IconButton, Button, Stack } from "@mui/material";
import { Link } from "react-router-dom";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import VacancyCard from "../../VacanciesPage/components/VacancyCard.jsx";

const CurrentVacancies = ({ vacancies = [], onView, onEdit, onDelete, canEdit = false }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: direction === "left" ? -320 : 320, behavior: "smooth" });
  };

  return (
    <Box className="jobs-box" sx={{ p: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
        <Typography sx={{ fontWeight: 800, color: "var(--app-text)", fontSize: "1.125rem" }}>
          {copy.vacanciesTitle}
        </Typography>
        <Button
          component={Link}
          to="/jobs/vacancies"
          sx={{
            textTransform: "none",
            fontWeight: 700,
            fontSize: "0.8125rem",
            color: "var(--app-primary)",
            "&:hover": { bgcolor: "var(--app-primary-light)" },
          }}
        >
          {copy.viewAllVacancies} →
        </Button>
      </Stack>

      <Box sx={{ position: "relative", px: 1, pb: 2 }}>
        <IconButton
          size="small"
          onClick={() => scroll("left")}
          sx={{
            position: "absolute",
            left: "0.25rem",
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 2,
            bgcolor: "var(--app-surface)",
            border: "1px solid var(--app-table-border)",
            "&:hover": { bgcolor: "var(--app-primary-light)" },
            display: { xs: "none", md: "inline-flex" },
          }}
        >
          <FiChevronLeft />
        </IconButton>

        <Box
          ref={scrollRef}
          sx={{
            display: "flex",
            gap: 1.5,
            overflowX: "auto",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
            px: { xs: 0.5, md: 4 },
            py: 0.5,
          }}
        >
          {vacancies.map((job) => (
            <Box key={job.id} sx={{ minWidth: "18rem", maxWidth: "20rem", flex: "0 0 auto" }}>
              <VacancyCard job={job} onView={onView} onEdit={onEdit} onDelete={onDelete} canEdit={canEdit} />
            </Box>
          ))}
          {vacancies.length === 0 && (
            <Box sx={{ p: 3, color: "var(--app-muted)" }}>{copy.noVacancies}</Box>
          )}
        </Box>

        <IconButton
          size="small"
          onClick={() => scroll("right")}
          sx={{
            position: "absolute",
            right: "0.25rem",
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 2,
            bgcolor: "var(--app-surface)",
            border: "1px solid var(--app-table-border)",
            "&:hover": { bgcolor: "var(--app-primary-light)" },
            display: { xs: "none", md: "inline-flex" },
          }}
        >
          <FiChevronRight />
        </IconButton>
      </Box>
    </Box>
  );
};

export default CurrentVacancies;