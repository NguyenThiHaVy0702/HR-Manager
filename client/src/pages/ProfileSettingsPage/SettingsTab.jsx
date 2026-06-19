import React, { useState } from "react";
import { useSelector } from "react-redux";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../i18n/appText.js";
import UpdatePasswordModal from "./UpdatePasswordModal.jsx";
import ForgotPasswordDialog from "./ForgotPasswordDialog.jsx";
import PreferencesCard from "./PreferencesCard.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";

function SettingsTab() {
  const userState = useSelector((state) => state.user);
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const t = appText[locale].profile;
  const email = userState?.user?.email || "";

  const [updateOpen, setUpdateOpen] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  // const [successMessage, setSuccessMessage] = useState("");
  const {showSuccess} = useToast();

  const handlePasswordSaved = () => {
    setSuccessMessage(t.passwordUpdatedShort);
  };

  return (
    <div className="settings-body">
      <div className="settings-stack">
        {/* {successMessage && (
          <div className="feedback-banner">
            <div className="feedback feedback-success">{successMessage}</div>
          </div>
        )} */}

        <section className="settings-panel security-panel">
          <div className="section-heading">
            <span className="section-accent section-accent-teal" />
            <div>
              <h2>{t.passwordTitle}</h2>
              <p className="section-copy">{t.securitySectionHint}</p>
            </div>
          </div>

          <div className="password-summary-row">
            <div>
              <div className="password-summary-label">{t.currentPassword}</div>
              <div className="password-summary-dots" aria-label={t.hiddenPassword}>
                ********
              </div>
            </div>
            <button
              type="button"
              className="primary-button"
              onClick={() => setUpdateOpen(true)}
            >
              {t.updatePassword}
            </button>
          </div>

          <button
            type="button"
            className="forgot-password-link"
            onClick={() => setForgotOpen(true)}
          >
            {t.forgotPasswordPrompt}
          </button>
        </section>

        <PreferencesCard />
      </div>

      <UpdatePasswordModal
        open={updateOpen}
        onClose={() => setUpdateOpen(false)}
        onSaved={handlePasswordSaved}
      />
      <ForgotPasswordDialog
        open={forgotOpen}
        email={email}
        onClose={() => setForgotOpen(false)}
      />
    </div>
  );
}

export default SettingsTab;
