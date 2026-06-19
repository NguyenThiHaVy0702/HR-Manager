import React from "react";
import { Box, Typography, Table, TableBody, TableRow, TableCell, TableContainer } from "@mui/material";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const ApplicantQuickInfo = ({ applicant }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;
  const detailCopy = copy.applicantDetail || {};

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString(language === "vi-VN" ? "vi-VN" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const rows = [
    [detailCopy.email || "Email", applicant.email],
    [detailCopy.phone || "Phone", applicant.phoneNumber],
    [detailCopy.source || "Source", applicant.source],
    [detailCopy.appliedDate || "Applied Date", formatDate(applicant.appliedDate)],
    [detailCopy.jobTitle || "Job Title", applicant.jobTitle],
    [detailCopy.department || "Department", applicant.department || copy.unassigned],
    [detailCopy.resumeScore || "Resume Score", applicant.resumeScore],
  ];

  return (
    <Box className="jobs-box" sx={{ p: 2.5 }}>
      <Typography sx={{ fontWeight: 700, fontSize: "1rem", mb: 1.5, color: "var(--app-text)" }}>
        {detailCopy.title || "Quick Info"}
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
  );
};

export default ApplicantQuickInfo;
