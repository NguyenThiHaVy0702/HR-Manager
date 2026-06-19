import React from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, Stack, useMediaQuery,
} from "@mui/material";
import { FiEye, FiEdit2, FiTrash2, FiMapPin, FiBriefcase, FiUsers } from "react-icons/fi";
import PaginationControls from "../../JobsPage/components/PaginationControls.jsx";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { getEmploymentTypeLabel, getJobStatusLabel, getWorkModelLabel } from "../../JobsPage/jobI18n.js";

const VacanciesTable = ({
  vacancies = [],
  onView, onEdit, onDelete, canEdit,
  pagination, onPageChange, onLimitChange,
}) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const allCopy = appText[locale];
  const copy = allCopy.jobs;

  const isMobile = useMediaQuery("(max-width: 48rem)");
  const isTablet = useMediaQuery("(max-width: 75rem)");

  if (isMobile) {
    return (
      <Box sx={{ p: 0, overflow: "hidden" }}>
        <Stack divider={<Box sx={{ borderTop: "1px solid var(--app-table-border)" }} />}>
          {vacancies.length === 0 ? (
            <Box sx={{ p: 3, textAlign: "center", color: "var(--app-muted)" }}>{copy.noVacancies}</Box>
          ) : (
            vacancies.map((job) => (
              <Box key={job.id} sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Typography sx={{ fontWeight: 800, color: "var(--app-text)" }}>{job.title}</Typography>
                  <Chip
                    label={getJobStatusLabel(job.status, copy)}
                    size="small"
                    sx={{
                      fontSize: "0.625rem", fontWeight: 800, height: "1.375rem", borderRadius: "0.375rem",
                      bgcolor: job.status === "OPEN" ? "var(--app-success-bg)" : "var(--app-danger-bg)",
                      color: job.status === "OPEN" ? "var(--app-success-text)" : "var(--app-danger-text)",
                    }}
                  />
                </Stack>
                <Stack direction="row" spacing={2} sx={{ color: "var(--app-muted)", fontSize: "0.8125rem" }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <FiBriefcase size={14} />
                    {getEmploymentTypeLabel(job.employmentType, allCopy)}
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <FiUsers size={14} />
                    {job.applicantCount}
                  </Box>
                </Stack>
                <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                  <IconButton size="small" onClick={() => onView?.(job)} sx={{ color: "var(--app-primary)" }}>
                    <FiEye size={18} />
                  </IconButton>
                  {canEdit && (
                    <>
                      <IconButton size="small" onClick={() => onEdit?.(job)} sx={{ color: "var(--app-muted)" }}>
                        <FiEdit2 size={18} />
                      </IconButton>
                      <IconButton size="small" onClick={() => onDelete?.(job)} color="error">
                        <FiTrash2 size={18} />
                      </IconButton>
                    </>
                  )}
                </Stack>
              </Box>
            ))
          )}
        </Stack>
        {pagination && (
          <PaginationControls meta={pagination} currentPage={pagination.page} onPageChange={onPageChange} onLimitChange={onLimitChange} label="JD" />
        )}
      </Box>
    );
  }

  return (
    <Box sx={{ p: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell className="jobs-table-head">{copy.vacancyTable.jobTitle}</TableCell>
              {!isTablet && <TableCell className="jobs-table-head">{copy.vacancyTable.department}</TableCell>}
              <TableCell className="jobs-table-head">{copy.vacancyTable.type}</TableCell>
              {!isTablet && <TableCell className="jobs-table-head">{copy.vacancyTable.location}</TableCell>}
              <TableCell className="jobs-table-head" align="center">{copy.vacancyTable.status}</TableCell>
              <TableCell className="jobs-table-head" align="center">{copy.vacancyTable.applicants}</TableCell>
              <TableCell className="jobs-table-head" align="center">{copy.vacancyTable.action}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {vacancies.map((job) => (
              <TableRow key={job.id}>
                <TableCell>
                  <Typography className="app-table-primary">{job.title}</Typography>
                  <Typography className="app-table-secondary">{job.jobCode}</Typography>
                </TableCell>
                {!isTablet && (
                  <TableCell>
                    <Typography className="app-table-primary">{job.departmentName || copy.generalDepartment}</Typography>
                  </TableCell>
                )}
                <TableCell>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <FiBriefcase size={14} color="var(--app-primary)" />
                    <Typography className="app-table-secondary">{getEmploymentTypeLabel(job.employmentType, allCopy)}</Typography>
                  </Box>
                </TableCell>
                {!isTablet && (
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <FiMapPin size={14} color="var(--app-primary)" />
                      <Typography className="app-table-secondary">{getWorkModelLabel(job.workplaceType, allCopy) || job.location}</Typography>
                    </Box>
                  </TableCell>
                )}
                <TableCell align="center">
                  <Chip
                    label={getJobStatusLabel(job.status, copy)}
                    size="small"
                    sx={{
                      fontWeight: 800, fontSize: "0.625rem", height: "1.375rem", borderRadius: "0.375rem",
                      bgcolor: job.status === "OPEN" ? "var(--app-success-bg)" : "var(--app-danger-bg)",
                      color: job.status === "OPEN" ? "var(--app-success-text)" : "var(--app-danger-text)",
                    }}
                  />
                </TableCell>
                <TableCell align="center">
                  <Typography className="app-table-primary">{job.applicantCount}</Typography>
                </TableCell>
                <TableCell align="center">
                  <Box sx={{ display: "flex", justifyContent: "center", gap: 0.5 }}>
                    <IconButton size="small" onClick={() => onView?.(job)} sx={{ color: "var(--app-primary)" }}>
                      <FiEye size={18} />
                    </IconButton>
                    {canEdit && (
                      <>
                        <IconButton size="small" onClick={() => onEdit?.(job)} sx={{ color: "var(--app-muted)" }}>
                          <FiEdit2 size={18} />
                        </IconButton>
                        <IconButton size="small" onClick={() => onDelete?.(job)} color="error">
                          <FiTrash2 size={18} />
                        </IconButton>
                      </>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
            {vacancies.length === 0 && (
              <TableRow>
                <TableCell colSpan={isTablet ? 5 : 7} sx={{ py: 4, textAlign: "center", color: "var(--app-muted)" }}>
                  {copy.noVacancies}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {pagination && (
        <PaginationControls meta={pagination} currentPage={pagination.page} onPageChange={onPageChange} onLimitChange={onLimitChange} label="JD" />
      )}
    </Box>
  );
};

export default VacanciesTable;
