import React, { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { FiActivity, FiMail, FiShield, FiUser, FiPhone, FiMapPin, FiHeart } from "react-icons/fi";
import { getCurrentUserProfile } from "../../services/profile.service.js";
import { setUser } from "../../reducers/counters.js";
import EditPersonalInfoModal from "./EditPersonalInfoModal.jsx";
import { appText } from "../../i18n/appText.js";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";

function getInitials(name) {
  if (!name) return "HR";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

function formatRoleLabel(roles) {
  const label = Array.isArray(roles) && roles.length ? roles.join(", ") : "Employee";
  return label.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function valueOrDash(v) {
  return typeof v === "string" && v.trim() ? v : "—";
}

function PersonalInfoTab() {
  const dispatch = useDispatch();
  const { language } = useAppPreferences();
  const t = appText[language === "vi-VN" ? "vi" : "en"].profile;
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const user = await getCurrentUserProfile();
        if (!mounted) return;
        setProfile(user);
      } catch (err) {
        if (mounted) setErrorMessage(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const joinedDate = useMemo(() => {
    if (!profile?.created_at) return "—";
    return new Date(profile.created_at).toLocaleDateString(language === "vi-VN" ? "vi-VN" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }, [profile, language]);

  const completionStats = useMemo(() => {
    const values = [
      profile?.name,
      profile?.email,
      profile?.phone_num,
      profile?.private_mail,
      profile?.address,
      profile?.marital_status,
    ];
    const completed = values.filter((v) => typeof v === "string" && v.trim()).length;
    return {
      completed,
      total: values.length,
      percent: Math.round((completed / values.length) * 100),
    };
  }, [profile]);

  const handleSaved = (updated) => {
    setProfile(updated);
    dispatch(
      setUser({
        user: { ...(updated || {}), name: updated.name, avatar: updated.avatar },
      }),
    );
    setSuccessMessage(t.profileUpdated);
    setErrorMessage("");
    setEditOpen(false);
  };

  if (loading) {
    return (
      <div className="settings-loading-shell">
        <div className="settings-loading-card">{t.loading}</div>
      </div>
    );
  }

  const MARITAL_LABELS = {
    single: t.single,
    married: t.married,
    divorced: t.divorced,
    widowed: t.widowed,
  };

  return (
    <div className="settings-body">
      <section className="hero-strip">
        <div className="hero-card hero-card-primary">
          <span className="hero-label">
            <FiActivity size={16} />
            {t.profileCompletion}
          </span>
          <strong>{completionStats.percent}%</strong>
          <div
            aria-label={`Profile completion ${completionStats.percent} percent`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={completionStats.percent}
            className="completion-progress"
            role="progressbar"
          >
            <span
              className="completion-progress-bar"
              style={{ width: `${completionStats.percent}%` }}
            />
          </div>
          <p>
            {t.fieldsWithData(completionStats.completed, completionStats.total)}
          </p>
        </div>
        <div className="hero-card">
          <span className="hero-label">
            <FiMail size={16} />
            {t.workEmailLabel}
          </span>
          <strong>{profile?.email || "Not available"}</strong>
          <p>{t.lockedForSafety}</p>
        </div>
        <div className="hero-card">
          <span className="hero-label">
            <FiShield size={16} />
            {t.accountCreated}
          </span>
          <strong>{joinedDate}</strong>
          <p>{t.fromAccountRecord}</p>
        </div>
      </section>

      <div className="settings-stack">
        {(errorMessage || successMessage) && (
          <div className="feedback-banner">
            {errorMessage ? <div className="feedback feedback-error">{errorMessage}</div> : null}
            {successMessage ? (
              <div className="feedback feedback-success">{successMessage}</div>
            ) : null}
          </div>
        )}

        <section className="settings-panel profile-panel">
          <div className="section-heading">
            <span className="section-accent" />
            <div>
              <h2>{t.personalInformation}</h2>
              <p className="section-copy">{t.personalInformationHint}</p>
            </div>
          </div>

          <div className="profile-grid">
            <div className="profile-summary-card">
              <div className="avatar-frame">
                {profile?.avatar ? (
                  <img alt={profile?.name || "Profile avatar"} className="avatar-image" src={profile.avatar} />
                ) : (
                  <div className="avatar-fallback">{getInitials(profile?.name)}</div>
                )}
              </div>
              <div className="summary-name">{profile?.name || t.noNameYet}</div>
              <div className="summary-role">{profile?.roles?.length ? profile.roles.join(", ") : t.employee}</div>
              <div className="summary-meta">{profile?.department_name || t.noDepartment}</div>
              <div className="summary-stats">
                <div className="summary-stat">
                  <span>{t.memberSince}</span>
                  <strong>{joinedDate}</strong>
                </div>
                <div className="summary-stat">
                  <span>{t.department}</span>
                  <strong>{profile?.department_name || t.noDepartment}</strong>
                </div>
                <div className="summary-stat">
                  <span>{t.accountRole}</span>
                  <strong>{profile?.roles?.length ? profile.roles.join(", ") : t.employee}</strong>
                </div>
              </div>
            </div>

            <div className="profile-fields-card">
              <div className="details-grid">
                <div className="details-item">
                  <div className="details-label">
                    <FiUser size={14} />
                    {t.fullName}
                  </div>
                  <div className="details-value">{valueOrDash(profile?.name)}</div>
                </div>
                <div className="details-item">
                  <div className="details-label">
                    <FiMail size={14} />
                    {t.workEmailLabel}
                  </div>
                  <div className="details-value">{valueOrDash(profile?.email)}</div>
                </div>
                <div className="details-item">
                  <div className="details-label">
                    <FiPhone size={14} />
                    {t.phoneNumber}
                  </div>
                  <div className="details-value">{valueOrDash(profile?.phone_num)}</div>
                </div>
                <div className="details-item">
                  <div className="details-label">
                    <FiMail size={14} />
                    {t.personalEmail}
                  </div>
                  <div className="details-value">{valueOrDash(profile?.private_mail)}</div>
                </div>
                <div className="details-item details-item-wide">
                  <div className="details-label">
                    <FiMapPin size={14} />
                    {t.address}
                  </div>
                  <div className="details-value">{valueOrDash(profile?.address)}</div>
                </div>
                <div className="details-item">
                  <div className="details-label">
                    <FiHeart size={14} />
                    {t.maritalStatus}
                  </div>
                  <div className="details-value">{MARITAL_LABELS[profile?.marital_status] || "—"}</div>
                </div>
              </div>

              <div className="form-actions form-actions-inline">
                <p className="form-hint">{t.personalInformationHint}</p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => setEditOpen(true)}
                >
                  {appText[language === "vi-VN" ? "vi" : "en"].calendar.edit}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {profile && (
        <EditPersonalInfoModal
          open={editOpen}
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

export default PersonalInfoTab;
