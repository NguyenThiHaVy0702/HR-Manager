import React from "react";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../i18n/appText.js";

function ToggleSwitch({ checked, onChange, ariaLabel }) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={checked}
      className={`toggle-switch ${checked ? "toggle-on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

function PreferencesCard() {
  const {
    darkMode,
    setDarkMode,
    language,
    setLanguage,
    notificationSettings,
    setNotificationSettings,
  } = useAppPreferences();

  const locale = language === "vi-VN" ? "vi" : "en";
  const t = appText[locale].profile;

  const setNotif = (key) => (value) =>
    setNotificationSettings((cur) => ({ ...cur, [key]: value }));

  return (
    <section className="settings-panel">
      <div className="section-heading">
        <span className="section-accent section-accent-amber" />
        <div>
          <h2>{t.preferencesTab}</h2>
          <p className="section-copy">{t.interfacePreferencesHint}</p>
        </div>
      </div>

      <div className="preferences-grid">
        <div className="preference-card">
          <div className="toggle-row">
            <div>
              <div className="toggle-title">{t.themeMode}</div>
              <p className="toggle-copy">{t.themeDescription}</p>
            </div>
            <div className="toggle-cluster">
              <span className="toggle-state-label">
                {darkMode ? t.darkModeLabel : t.lightMode}
              </span>
              <ToggleSwitch
                ariaLabel={t.themeMode}
                checked={darkMode}
                onChange={setDarkMode}
              />
            </div>
          </div>
        </div>

        <div className="preference-card">
          <div className="language-row language-row-focus">
            <div>
              <div className="toggle-title">{t.interfaceLanguage}</div>
              <p className="toggle-copy">{t.languageDescription}</p>
            </div>
            <div className="language-options">
              <button
                type="button"
                className={`language-button ${language === "en-US" ? "language-button-active" : ""}`}
                onClick={() => setLanguage("en-US")}
              >
                {t.english}
              </button>
              <button
                type="button"
                className={`language-button ${language === "vi-VN" ? "language-button-active" : ""}`}
                onClick={() => setLanguage("vi-VN")}
              >
                {t.vietnamese}
              </button>
            </div>
          </div>
        </div>

        <div className="preference-card preference-card-wide">
          <div className="toggle-title" style={{ marginBottom: 8 }}>
            {appText[locale].header.notifications}
          </div>
          <p className="notification-copy" style={{ marginTop: 0 }}>
            {t.emailNotificationsHint}
          </p>
          <div className="notification-list">
            <div className="notification-row">
              <div>
                <div className="notification-title">{t.emailNotifications}</div>
              </div>
              <ToggleSwitch
                ariaLabel={t.emailNotifications}
                checked={Boolean(notificationSettings?.email)}
                onChange={setNotif("email")}
              />
            </div>
            <div className="notification-row">
              <div>
                <div className="notification-title">{t.instantAlerts}</div>
              </div>
              <ToggleSwitch
                ariaLabel={t.instantAlerts}
                checked={Boolean(notificationSettings?.push)}
                onChange={setNotif("push")}
              />
            </div>
            <div className="notification-row">
              <div>
                <div className="notification-title">{t.weeklyReports}</div>
              </div>
              <ToggleSwitch
                ariaLabel={t.weeklyReports}
                checked={Boolean(notificationSettings?.weekly)}
                onChange={setNotif("weekly")}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PreferencesCard;
