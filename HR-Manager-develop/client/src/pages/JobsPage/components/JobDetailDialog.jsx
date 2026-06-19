import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  IconButton,
} from "@mui/material";
import { IoClose } from "react-icons/io5";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { getEmploymentTypeLabel, getJobStatusLabel, getWorkModelLabel } from "../jobI18n.js";

const JobDetailDialog = ({ open, job, loading, onClose }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const allCopy = appText[locale];
  const copy = allCopy.jobs;
  const detailCopy = copy.jobDetail;
  const rows = [
    [detailCopy.jobCode, job?.jobCode],
    [detailCopy.jobTitle, job?.title],
    [detailCopy.department, job?.department || job?.departmentName || copy.generalDepartment],
    [detailCopy.employmentType, getEmploymentTypeLabel(job?.employmentType, allCopy)],
    [detailCopy.workplaceType, getWorkModelLabel(job?.workplaceType, allCopy)],
    [detailCopy.status, getJobStatusLabel(job?.status, copy)],
    [detailCopy.vacancies, job?.vacancies],
    [detailCopy.applicants, job?.applicantCount],
    [detailCopy.location, job?.location],
    [detailCopy.publishedAt, job?.publishedAtLabel],
    [detailCopy.closingAt, job?.closingAtLabel],
    [detailCopy.experienceLevel, job?.experienceLevel],
  ];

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
          background: "#ffffff",
          color: "var(--app-text)",
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800, fontSize: "24px", px: 3, pt: 3, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {detailCopy.title}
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
      <DialogContent sx={{ pb: 3 }}>
        {loading ? (
          <Typography sx={{ color: "var(--rec-subtle)" }}>{appText[locale].accounts.loading}</Typography>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <TableContainer className="jobs-detail-table-wrap">
              <Table>
                <TableBody>
                  {rows.map(([label, value]) => (
                    <TableRow key={label}>
                      <TableCell className="jobs-detail-label-cell">
                        {label}
                      </TableCell>
                      <TableCell className="jobs-detail-value-cell">
                        {value || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Box>
              <Typography sx={{ fontSize: "12px", color: "var(--rec-subtle)", fontWeight: 700, mb: 1 }}>
                {detailCopy.description}
              </Typography>
              <Box className="jobs-detail-panel">
                <Typography
                  sx={{
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.7,
                    color: "var(--rec-text)",
                    fontSize: "14px",
                  }}
                >
                  {job?.description || copy.noDescription}
                </Typography>
              </Box>
            </Box>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default JobDetailDialog;
