import React from "react";
import { Box, Typography } from "@mui/material";
import VacancyCard from "./VacancyCard.jsx";
import PaginationControls from "../../JobsPage/components/PaginationControls.jsx";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const VacanciesGrid = ({ vacancies, canEdit, onView, onEdit, onDelete, pagination, onPageChange, onLimitChange }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2 }, display: "flex", flexDirection: "column", gap: 2 }}>
      {vacancies.length === 0 ? (
        <Box sx={{ py: 6, textAlign: "center", color: "var(--app-muted)" }}>
          <Typography>{copy.noVacancies}</Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(3, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 1.5,
          }}
        >
          {vacancies.map((job) => (
            <VacancyCard
              key={job.id}
              job={job}
              canEdit={canEdit}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </Box>
      )}

      {pagination && (
        <PaginationControls
          meta={pagination}
          currentPage={pagination.page}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          label="JD"
        />
      )}
    </Box>
  );
};

export default VacanciesGrid;
