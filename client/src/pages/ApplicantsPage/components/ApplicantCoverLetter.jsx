import React, { useState } from "react";
import { Box, Typography, TextField, Button, Stack } from "@mui/material";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const ApplicantCoverLetter = ({ value, onSave, canEdit }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;
  const [draft, setDraft] = useState(value || "");
  const [saving, setSaving] = useState(false);

  const dirty = draft !== (value || "");

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box className="jobs-box" sx={{ p: 2.5 }}>
      <Typography sx={{ fontWeight: 800, fontSize: "1rem", mb: 1.5, color: "var(--app-text)" }}>
        {copy.coverLetter}
      </Typography>
      <TextField
        multiline
        minRows={6}
        fullWidth
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        disabled={!canEdit}
        placeholder={copy.coverLetterPlaceholder}
        sx={{ "& .MuiOutlinedInput-root": { borderRadius: "0.75rem", bgcolor: "var(--app-surface)" } }}
      />
      {canEdit && dirty && (
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, justifyContent: "flex-end" }}>
          <Button onClick={() => setDraft(value || "")} disabled={saving} sx={{ textTransform: "none" }}>
            {copy.cancelLabel}
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
            sx={{ bgcolor: "var(--app-primary)", textTransform: "none", "&:hover": { bgcolor: "var(--app-primary-hover)" } }}
          >
            {copy.saveLabel}
          </Button>
        </Stack>
      )}
    </Box>
  );
};

export default ApplicantCoverLetter;
