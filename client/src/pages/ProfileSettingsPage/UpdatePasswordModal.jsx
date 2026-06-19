import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
} from "@mui/material";
import { FiLock, FiEye, FiEyeOff } from "react-icons/fi";
import { IoClose } from "react-icons/io5";
import { updateCurrentUserPassword } from "../../services/profile.service.js";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";

const EMPTY = { oldPassword: "", newPassword: "", confirmPassword: "" };

function FieldIcon({ children }) {
  return <span className="field-icon">{children}</span>;
}

function getStrengthTone(password) {
  if (!password) return "muted";
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /\d/.test(password),
  ].filter(Boolean).length;
  if (checks <= 1) return "danger";
  if (checks <= 3) return "warning";
  return "success";
}

function isStrong(p) {
  return p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
}

function PasswordField({ label, name, value, onChange, visible, onToggle, placeholder, showLabel, hideLabel }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="input-shell">
        <FieldIcon>
          <FiLock />
        </FieldIcon>
        <input
          name={name}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />
        <IconButton
          type="button"
          aria-label={visible ? hideLabel : showLabel}
          onClick={onToggle}
          size="small"
          sx={{ ml: 1, color: "var(--settings-muted)" }}
        >
          {visible ? <FiEyeOff /> : <FiEye />}
        </IconButton>
      </div>
    </label>
  );
}

function UpdatePasswordModal({ open, onClose, onSaved }) {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const t = appText[locale].profile;
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  // const [errorMessage, setErrorMessage] = useState("");
  const [visible, setVisible] = useState({ old: false, next: false, confirm: false });
  const {showError} = useToast();

  const close = () => {
    setForm(EMPTY);
    // setErrorMessage("");
    setVisible({ old: false, next: false, confirm: false });
    onClose();
  };

  const handleField = (e) => {
    const { name, value } = e.target;
    setForm((cur) => ({ ...cur, [name]: value }));
  };

  const tone = getStrengthTone(form.newPassword);
  const toneLabel =
    tone === "danger"
      ? t.strengthWeak
      : tone === "warning"
        ? t.strengthMedium
        : tone === "success"
          ? t.strengthStrong
          : t.strengthNotEntered;

  // const mismatch =
  //   Boolean(form.confirmPassword) && form.newPassword !== form.confirmPassword;
  // const reused =
  //   Boolean(form.oldPassword) && form.oldPassword === form.newPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    // setErrorMessage("");

    if (!form.oldPassword || !form.newPassword) {
      setErrorMessage(t.enterPasswords);
      return;
    }
    if (!form.confirmPassword) {
      setErrorMessage(t.confirmPasswordRequired);
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setErrorMessage(t.passwordMismatch);
      return;
    }
    if (form.oldPassword === form.newPassword) {
      setErrorMessage(t.passwordSame);
      return;
    }
    if (!isStrong(form.newPassword)) {
      setErrorMessage(t.passwordRule);
      return;
    }

    try {
      setSaving(true);
      await updateCurrentUserPassword({
        oldPassword: form.oldPassword,
        newPassword: form.newPassword,
      });
      close();
      onSaved();
    } catch (err) {
      setErrorMessage(err.message || t.passwordUpdateFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : close}
      maxWidth="sm"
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
        {t.updatePassword}
        <IconButton onClick={close} disabled={saving} sx={{ color: "var(--app-muted)" }}>
          <IoClose />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 3 }}>
        <form id="update-password-form" onSubmit={handleSubmit}>
          <PasswordField
            label={t.currentPassword}
            name="oldPassword"
            value={form.oldPassword}
            onChange={handleField}
            visible={visible.old}
            onToggle={() => setVisible((v) => ({ ...v, old: !v.old }))}
            placeholder={t.currentPasswordPlaceholder}
            showLabel={t.showPassword}
            hideLabel={t.hidePassword}
          />
          <div style={{ height: 16 }} />
          <PasswordField
            label={t.newPassword}
            name="newPassword"
            value={form.newPassword}
            onChange={handleField}
            visible={visible.next}
            onToggle={() => setVisible((v) => ({ ...v, next: !v.next }))}
            placeholder={t.newPasswordPlaceholder}
            showLabel={t.showPassword}
            hideLabel={t.hidePassword}
          />
          <div style={{ height: 16 }} />
          <PasswordField
            label={t.confirmNewPassword}
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleField}
            visible={visible.confirm}
            onToggle={() => setVisible((v) => ({ ...v, confirm: !v.confirm }))}
            placeholder={t.confirmPasswordPlaceholder}
            showLabel={t.showPassword}
            hideLabel={t.hidePassword}
          />

          <div className="password-actions-row" style={{ marginTop: 16 }}>
            <div className={`strength-chip tone-${tone}`}>
              {t.passwordStrength}: {toneLabel}
            </div>
          </div>

          {/* {(mismatch || reused) && (
            <div className="inline-feedback inline-feedback-error">
              {mismatch
                ? t.passwordMismatch
                : t.passwordSame}
            </div>
          )} */}

          {/* {errorMessage && (
            <div className="feedback feedback-error" style={{ marginTop: 12 }}>
              {errorMessage}
            </div>
          )} */}
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.5 }}>
        <Button
          onClick={close}
          disabled={saving}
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
          type="submit"
          form="update-password-form"
          variant="contained"
          disabled={saving}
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
          {saving ? t.updatingPassword : t.updatePassword}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default UpdatePasswordModal;
