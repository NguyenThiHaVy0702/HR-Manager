import React, { useRef, useState } from "react";
import { Box, Typography, Button, Stack, IconButton } from "@mui/material";
import { FiUploadCloud, FiDownload, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const isPdf = (url) => /\.pdf(\?|#|$)/i.test(url || "");

const ApplicantCvSection = ({ cvUrl, fullName, onUpload, onRemove, canEdit }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const trigger = (replace) => {
    if (replace && cvUrl && !window.confirm(copy.replaceCvConfirm)) return;
    inputRef.current?.click();
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUpload(file);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemove = async () => {
    if (!window.confirm(copy.removeCvConfirm)) return;
    await onRemove();
  };

  return (
    <Box className="jobs-box" sx={{ p: 2.5 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
        <Typography sx={{ fontWeight: 800, fontSize: "1rem", color: "var(--app-text)" }}>{copy.cv}</Typography>
        {canEdit && cvUrl && (
          <IconButton size="small" onClick={handleRemove} sx={{ color: "var(--app-muted)" }} title={copy.removeCv}>
            <FiTrash2 size={16} />
          </IconButton>
        )}
      </Stack>

      {cvUrl ? (
        <>
          {isPdf(cvUrl) ? (
            <Box sx={{ aspectRatio: "4 / 5", border: "1px solid var(--app-table-border)", borderRadius: "0.75rem", overflow: "hidden", bgcolor: "var(--app-bg)" }}>
              <iframe src={cvUrl} title={`CV — ${fullName}`} style={{ width: "100%", height: "100%", border: 0 }} />
            </Box>
          ) : (
            <Box sx={{ p: 3, border: "1px dashed var(--app-table-border)", borderRadius: "0.75rem", textAlign: "center", color: "var(--app-muted)" }}>
              📄 {copy.cv}
            </Box>
          )}
          <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
            <Button component="a" href={cvUrl} target="_blank" rel="noreferrer" startIcon={<FiDownload />} sx={{ textTransform: "none", fontWeight: 700, color: "var(--app-primary)" }}>
              {copy.downloadCv}
            </Button>
            {canEdit && (
              <Button onClick={() => trigger(true)} startIcon={<FiRefreshCw />} disabled={uploading} sx={{ textTransform: "none", fontWeight: 700, color: "var(--app-primary)" }}>
                {copy.replaceCv}
              </Button>
            )}
          </Stack>
        </>
      ) : (
        <Box sx={{ p: 4, border: "2px dashed var(--app-table-border)", borderRadius: "0.75rem", textAlign: "center", color: "var(--app-muted)" }}>
          <FiUploadCloud size={32} />
          <Typography sx={{ mt: 1, mb: 1.5 }}>{copy.noCv}</Typography>
          {canEdit && (
            <Button
              variant="contained"
              onClick={() => trigger(false)}
              disabled={uploading}
              sx={{ bgcolor: "var(--app-primary)", textTransform: "none", "&:hover": { bgcolor: "var(--app-primary-hover)" } }}
            >
              {copy.uploadCv}
            </Button>
          )}
        </Box>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        style={{ display: "none" }}
        onChange={handleFile}
      />
    </Box>
  );
};

export default ApplicantCvSection;
