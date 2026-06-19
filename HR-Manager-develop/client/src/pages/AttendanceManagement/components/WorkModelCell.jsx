import React from "react";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import {getWorkModel} from "../utils.js";

const WorkModelCell = ({departmentName}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].common.workModels;
    
    const {label, color} = getWorkModel(departmentName);
    
    // Map the internal label to translated label
    let translatedLabel = copy.onSite;
    if (label === "Remote") translatedLabel = copy.remote;
    if (label === "Hybrid") translatedLabel = copy.hybrid;

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: color }} />
            <span className="cell-text-main">{translatedLabel}</span>
        </div>
    );
};

export default WorkModelCell;
