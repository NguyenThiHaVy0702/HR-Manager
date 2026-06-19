import React from "react";
import { useAppPreferences } from "../../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../../i18n/appText.js";

const StatusChip = ({active}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].accounts;

    return (
        <span className={`accounts-status-pill ${active ? "status-active" : "status-inactive"}`}>
            {active ? copy.activeStatus : copy.inactiveStatus}
        </span>
    );
};

export default StatusChip;
