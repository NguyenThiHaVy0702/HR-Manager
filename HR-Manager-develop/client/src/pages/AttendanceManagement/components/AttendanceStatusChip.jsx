import React from "react";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const AttendanceStatusChip = ({status}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].common.attendanceStatus;

    const STYLE = {
        PRESENT: {label: copy.present, className: "status-present"},
        LATE: {label: copy.late, className: "status-late"},
        ABSENT: {label: copy.absent, className: "status-absent"},
        ON_LEAVE: {label: copy.onLeave, className: "status-leave"},
    };

    const key = String(status || "").toUpperCase();
    const style = STYLE[key] || {label: key || "—", className: "status-leave"};
    
    return (
        <span className={`attn-status ${style.className}`}>
            {style.label}
        </span>
    );
};

export default AttendanceStatusChip;
