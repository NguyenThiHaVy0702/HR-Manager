import React, { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Stack,
  IconButton,
} from "@mui/material";
import { IoClose } from "react-icons/io5";
import { updateCurrentUserProfile } from "../../services/profile.service.js";
import useUploadAvatar from "../../hooks/useUploadAvatar.js";
import { appText } from "../../i18n/appText.js";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";

const EMPTY_FORM = {
  name: "",
  avatar: "",
  phone_num: "",
  private_mail: "",
  address: "",
  marital_status: "single",
};

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    backgroundColor: "#ffffff",
    color: "var(--app-text)",
    "& fieldset": {
      borderColor: "var(--app-input-border)",
    },
    "&:hover fieldset": {
      borderColor: "var(--app-input-border-strong)",
    },
    "&.Mui-focused fieldset": {
      borderColor: "var(--app-primary)",
      borderWidth: "2px",
    },
  },
  "& .MuiInputLabel-root": {
    color: "var(--app-muted)",
    fontWeight: 500,
    fontSize: "14px",
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: "var(--app-primary)",
  },
  "& .MuiSelect-icon": {
    color: "var(--app-muted)",
  },
  "& .MuiInputBase-input::placeholder": {
    color: "var(--app-subtle)",
    opacity: 1,
  },
};

function getInitials(name) {
  if (!name) return "HR";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

function EditPersonalInfoModal({ open, profile, onClose, onSaved }) {
  const { language } = useAppPreferences();
  const t = appText[language === "vi-VN" ? "vi" : "en"].profile;
  const avatarInputRef = useRef(null);
  const { submit: submitAvatar, uploading, error: uploadError } = useUploadAvatar();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  // const [errorMessage, setErrorMessage] = useState("");
  const {showError} = useToast();

  useEffect(() => {
    if (!open || !profile) return;
    setForm({
      name: profile.name || "",
      avatar: profile.avatar || "",
      phone_num: profile.phone_num || "",
      private_mail: profile.private_mail || "",
      address: profile.address || "",
      marital_status: profile.marital_status || "single",
    });
    // setErrorMessage("");
  }, [open, profile]);

  const handleField = (event) => {
    const { name, value } = event.target;
    setForm((cur) => ({ ...cur, [name]: value }));
  };

  const handleAvatarPick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const url = await submitAvatar(file);
    if (url) {
      setForm((cur) => ({ ...cur, avatar: url }));
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      // setErrorMessage(t.enterFullName);
      showError(t.enterFullName);
      return;
    }
    try {
      setSaving(true);
      // setErrorMessage("");
      const updated = await updateCurrentUserProfile({
        ...form,
        name: form.name.trim(),
        phone_num: form.phone_num.trim(),
        private_mail: form.private_mail.trim(),
        address: form.address.trim(),
      });
      onSaved(updated);
    } catch (err) {
      setErrorMessage(err.message || t.saveProfileFailed);
    } finally {
      setSaving(false);
    }
  };

  // const visibleError = errorMessage || uploadError;

  const MARITAL_OPTIONS = [
    { value: "single", label: t.single },
    { value: "married", label: t.married },
    { value: "divorced", label: t.divorced },
    { value: "widowed", label: t.widowed },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      disableScrollLock
      fullWidth
      maxWidth="md"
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
        {t.personalInformation}
        <IconButton onClick={onClose} sx={{ color: "var(--app-muted)" }}>
          <IoClose />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 3 }}>
        <div className="profile-grid">
          <div className="profile-summary-card">
            <div className="avatar-frame">
              {form.avatar ? (
                <img alt={form.name || "Profile avatar"} className="avatar-image" src={form.avatar} />
              ) : (
                <div className="avatar-fallback">{getInitials(form.name)}</div>
              )}
            </div>
            <button
              type="button"
              className="upload-button"
              disabled={uploading}
              onClick={() => avatarInputRef.current?.click()}
            >
              {uploading ? t.uploadingImage : t.uploadImage}
            </button>
            <input
              accept="image/*"
              id="profile-avatar-input"
              ref={avatarInputRef}
              type="file"
              onChange={handleAvatarPick}
              style={{ display: "none" }}
            />
          </div>

          <div className="profile-fields-card">
            <Stack spacing={2.5}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label={t.fullName}
                  name="name"
                  placeholder={t.fullNamePlaceholder}
                  value={form.name}
                  onChange={handleField}
                  fullWidth
                  size="small"
                  sx={fieldSx}
                />
                <TextField
                  label={t.workEmailLabel}
                  value={profile?.email || ""}
                  fullWidth
                  disabled
                  size="small"
                  sx={fieldSx}
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label={t.phoneNumber}
                  name="phone_num"
                  placeholder={t.phoneNumberPlaceholder}
                  value={form.phone_num}
                  onChange={handleField}
                  fullWidth
                  size="small"
                  sx={fieldSx}
                />
                <TextField
                  label={t.personalEmail}
                  name="private_mail"
                  placeholder={t.personalEmailPlaceholder}
                  value={form.private_mail}
                  onChange={handleField}
                  fullWidth
                  size="small"
                  sx={fieldSx}
                />
              </Stack>

                <TextField
                  label={t.address}
                  name="address"
                  placeholder={t.addressPlaceholder}
                  value={form.address}
                  onChange={handleField}
                  fullWidth
                  size="small"
                  sx={fieldSx}
                />

                <TextField
                  select
                  label={t.maritalStatus}
                  name="marital_status"
                  value={form.marital_status}
                  onChange={handleField}
                  fullWidth
                  size="small"
                  sx={fieldSx}
                >
                {MARITAL_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </TextField>

              {/* {visibleError && (
                <div className="feedback feedback-error">
                  {visibleError}
                </div>
              )} */}
            </Stack>
          </div>
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.5 }}>
        <Button
          onClick={onClose}
          disabled={saving}
          sx={{
            color: "var(--app-muted)",
            fontWeight: 700,
            textTransform: "none",
            borderRadius: "12px",
          }}
        >
          {appText[language === "vi-VN" ? "vi" : "en"].calendar.cancel}
        </Button>
        <Button
          onClick={handleSave}
          disabled={saving}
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
          {saving ? t.saving : t.saveChanges}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default EditPersonalInfoModal;
