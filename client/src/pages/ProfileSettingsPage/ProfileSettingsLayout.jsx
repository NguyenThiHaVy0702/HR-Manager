import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import "./ProfileSettingsPage.css";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";

const tabClass = ({ isActive }) =>
  isActive ? "profile-tab profile-tab-active" : "profile-tab";

function ProfileSettingsLayout() {
  const { darkMode } = useAppPreferences();

  return (
    <PageLayout>
      <div className={`settings-shell ${darkMode ? "theme-dark" : ""}`}>
        <header className="settings-header">
          <div className="settings-header-copy">
            <p className="eyebrow">Account</p>
            <h1>Profile settings</h1>
          </div>
        </header>

        <nav className="profile-tabs" aria-label="Profile sections">
          <NavLink to="/profile/personal" className={tabClass} end>
            Personal Information
          </NavLink>
          <NavLink to="/profile/settings" className={tabClass} end>
            Settings
          </NavLink>
        </nav>

        <Outlet />
      </div>
    </PageLayout>
  );
}

export default ProfileSettingsLayout;
