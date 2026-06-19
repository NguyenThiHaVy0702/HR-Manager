import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
} from "@mui/material";
import { IoClose } from "react-icons/io5";
import fetchApi from "../../utils/fetchApi.js";
import { BASE_URL } from "../../config/api.js";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";

function ForgotPasswordDialog({ open, email, onClose }) {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const t = appText[locale].profile;
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  // const [error, setError] = useState("");
  const {showError} = useToast();

  const reset = () => {
    setSending(false);
    setSent(false);
    // setError("");
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSend = async () => {
    setSending(true);
    // setError("");
    const { error: apiError } = await fetchApi(
      `${BASE_URL}/auth/forgot-password`,
      "POST",
      { email },
    );
    setSending(false);
    if (apiError) {
      setError(apiError.message || t.resetLinkFailed);
      return;
    }
    setSent(true);
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: "24px",
          border: "1px solid var(--app-border)",
          boxShadow: "var(--app-card-shadow)",
          overflow: "hidden",
        },
      }}
    >
      <DialogTitle
        sx={{
          px: 3,
          pt: 3,
          pb: 2,
          fontSize: "20px",
          fontWeight: 700,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {sent ? t.resetLinkSentTitle : t.resetLinkTitle}
        <IconButton onClick={handleClose} disabled={sending} sx={{ color: "var(--app-muted)" }}>
          <IoClose />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 3 }}>
        {sent ? (
          <p style={{ margin: 0 }}>{t.resetLinkSentMessage(email)}</p>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>{t.resetLinkIntro}</p>
            <p style={{ fontWeight: 700, marginBottom: 0 }}>{email}</p>
            {/* {error && (
              <div className="feedback feedback-error" style={{ marginTop: 16 }}>
                {error}
              </div>
            )} */}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.5 }}>
        {sent ? (
          <Button
            onClick={handleClose}
            variant="contained"
            sx={{
              backgroundColor: "var(--app-primary)",
              color: "#fff",
              textTransform: "none",
              fontWeight: 700,
              borderRadius: "12px",
              px: 3,
              "&:hover": { backgroundColor: "var(--app-primary-hover)" },
            }}
          >
            {appText[locale].userManagement.popBox.close}
          </Button>
        ) : (
          <>
            <Button
              onClick={handleClose}
              disabled={sending}
              sx={{
                color: "var(--app-muted)",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "12px",
              }}
            >
              {appText[locale].calendar.cancel}
            </Button>
            <Button
              onClick={handleSend}
              disabled={sending || !email}
              variant="contained"
              sx={{
                backgroundColor: "var(--app-primary)",
                color: "#fff",
                textTransform: "none",
                fontWeight: 700,
                borderRadius: "12px",
                px: 3,
                "&:hover": { backgroundColor: "var(--app-primary-hover)" },
              }}
            >
              {sending ? t.sending : t.sendLink}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default ForgotPasswordDialog;
