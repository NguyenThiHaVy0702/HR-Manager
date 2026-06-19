import React from "react";
import { Box, Avatar, Typography, Stack, Select, MenuItem } from "@mui/material";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { getStageStyle } from "../../JobsPage/components/stageStyle.js";

const STAGE_VALUES = [
  "APPLICATION_RECEIVED", "INTERVIEW_SCHEDULED", "FINAL_INTERVIEW",
  "TEST_COMPLETED", "OFFER_SENT", "HIRED", "REJECTED",
];

const STAGE_KEY_MAP = {
  APPLICATION_RECEIVED: "received",
  INTERVIEW_SCHEDULED: "interview",
  FINAL_INTERVIEW: "final",
  TEST_COMPLETED: "test",
  OFFER_SENT: "offer",
  HIRED: "hired",
  REJECTED: "rejected",
};

const ApplicantHeader = ({ applicant, onStageChange, canEdit }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;
  const style = getStageStyle(applicant.stage);

  return (
    <Box className="jobs-box" sx={{ p: 3, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 2 }}>
      <Avatar
        sx={{
          width: 72, height: 72,
          bgcolor: "var(--app-primary)", color: "#fff",
          fontSize: "1.5rem", fontWeight: 700,
          boxShadow: "0 8px 16px rgba(15, 92, 77, 0.15)",
          mb: 1
        }}
      >
        {applicant.fullName?.charAt(0)?.toUpperCase()}
      </Avatar>

      <Box>
        <Typography sx={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--app-text)", mb: 0.5 }}>
          {applicant.fullName}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "center", color: "var(--app-muted)", fontSize: "0.875rem", opacity: 0.8 }}>
          <span>{applicant.email}</span>
          {applicant.phoneNumber && <span>· {applicant.phoneNumber}</span>}
        </Stack>
      </Box>

      <Select
        value={applicant.stage}
        onChange={(e) => onStageChange(e.target.value)}
        disabled={!canEdit}
        size="small"
        sx={{
          fontSize: "0.75rem", fontWeight: 800,
          height: "2.25rem", minWidth: "14rem",
          borderRadius: "999px",
          bgcolor: style.bg, color: style.color,
          mt: 1,
          "& fieldset": { border: "none" },
          "& .MuiSelect-select": {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pr: "32px !important"
          }
        }}
      >
        {STAGE_VALUES.map((s) => (
          <MenuItem key={s} value={s} sx={{ fontSize: "0.75rem", fontWeight: 700 }}>
            {copy.stages?.[STAGE_KEY_MAP[s]] || s}
          </MenuItem>
        ))}
      </Select>
    </Box>
  );
};

export default ApplicantHeader;
