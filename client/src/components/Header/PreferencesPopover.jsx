import React from "react";
import {
  Box,
  Typography,
  IconButton,
  Popover,
  Stack,
  Divider,
  Button,
} from "@mui/material";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../i18n/appText.js";
import { FiX, FiCheck } from "react-icons/fi";
import "./PreferencesPopover.css";

const PreferencesPopover = ({ anchorEl, onClose }) => {
  const {
    darkMode,
    setDarkMode,
    language,
    setLanguage,
    notificationSettings,
    setNotificationSettings,
    browserDefaults,
  } = useAppPreferences();

  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].profile;

  const hasPreferenceOverrides =
    darkMode !== browserDefaults.darkMode ||
    language !== browserDefaults.language ||
    JSON.stringify(notificationSettings) !== JSON.stringify(browserDefaults.notifications);

  const handleResetPreferences = () => {
    setDarkMode(browserDefaults.darkMode);
    setLanguage(browserDefaults.language);
    setNotificationSettings(browserDefaults.notifications);
  };

  const open = Boolean(anchorEl);
  const id = open ? "preferences-popover" : undefined;

  return (
    <Popover
      id={id}
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      disableScrollLock
      anchorOrigin={{
        vertical: "bottom",
        horizontal: "right",
      }}
      transformOrigin={{
        vertical: "top",
        horizontal: "right",
      }}
      PaperProps={{
        sx: {
          mt: 1.5,
          width: { xs: "90vw", sm: 440 },
          maxWidth: "100%",
          borderRadius: "24px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
          border: darkMode ? "1px solid #334155" : "1px solid rgba(226, 232, 240, 0.8)",
          bgcolor: darkMode ? "#1e293b" : "#ffffff",
          color: darkMode ? "#f8fafc" : "#1e293b",
        },
      }}
    >
      <Box className={`pref-popover-shell ${darkMode ? "theme-dark" : ""}`}>
        <header className="pref-header">
          <Box>
            <Typography variant="subtitle2" className="pref-eyebrow">
              {copy.interfacePreferences}
            </Typography>
            <Typography variant="body2" className="pref-desc">
              {copy.interfacePreferencesHint}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small" sx={{ color: "inherit", opacity: 0.7 }}>
            <FiX size={20} />
          </IconButton>
        </header>

        <Divider sx={{ opacity: 0.1 }} />

        <Box className="pref-content">
          {/* Theme Mode */}
          <Box className="pref-item">
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography className="pref-title">{copy.themeMode}</Typography>
                <Typography className="pref-item-desc">{copy.themeDescription}</Typography>
              </Box>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Typography className="pref-state-label" sx={{ fontSize: '10px' }}>
                  {darkMode ? copy.darkModeLabel : copy.lightMode}
                </Typography>
                <button
                  aria-pressed={darkMode}
                  className={`pref-toggle ${darkMode ? "is-active" : ""}`}
                  onClick={() => setDarkMode((prev) => !prev)}
                  type="button"
                >
                  <span />
                </button>
              </Stack>
            </Stack>
          </Box>

          {/* Language Selection */}
          <Box className="pref-item">
            <Typography className="pref-title" sx={{ mb: 1 }}>{copy.interfaceLanguage}</Typography>
            <Stack direction="row" spacing={1}>
              <button
                className={`pref-lang-btn ${language === "vi-VN" ? "is-active" : ""}`}
                onClick={() => setLanguage("vi-VN")}
              >
                {copy.vietnamese}
                {language === "vi-VN" && <FiCheck size={14} style={{ marginLeft: 6 }} />}
              </button>
              <button
                className={`pref-lang-btn ${language === "en-US" ? "is-active" : ""}`}
                onClick={() => setLanguage("en-US")}
              >
                {copy.english}
                {language === "en-US" && <FiCheck size={14} style={{ marginLeft: 6 }} />}
              </button>
            </Stack>
          </Box>

          {/* Notifications */}
          <Box className="pref-item">
            <Typography className="pref-title" sx={{ mb: 1.5 }}>{copy.emailNotifications}</Typography>
            <Stack spacing={1}>
              {[
                { key: "email", label: copy.emailNotifications, desc: copy.emailNotificationsHint },
                { key: "push", label: copy.instantAlerts, desc: copy.instantAlertsHint },
                { key: "weekly", label: copy.weeklyReports, desc: copy.weeklyReportsHint },
              ].map((item) => (
                <label key={item.key} className="pref-notif-row">
                  <Box sx={{ flex: 1 }}>
                    <Typography className="notif-label">{item.label}</Typography>
                    <Typography className="notif-desc">{item.desc}</Typography>
                  </Box>
                  <input
                    type="checkbox"
                    checked={notificationSettings[item.key]}
                    onChange={() =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        [item.key]: !prev[item.key],
                      }))
                    }
                  />
                </label>
              ))}
            </Stack>
          </Box>
        </Box>

        <footer className="pref-footer">
          <Typography className="pref-hint">{copy.preferenceSaved}</Typography>
          <button
            className="pref-reset-btn"
            onClick={handleResetPreferences}
            disabled={!hasPreferenceOverrides}
          >
            {copy.resetDefaults}
          </button>
        </footer>
      </Box>
    </Popover>
  );
};

export default PreferencesPopover;
