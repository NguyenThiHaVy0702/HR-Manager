import React from "react";
import { FiCheckCircle, FiClock, FiUsers, FiAlertCircle } from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const AttendanceSummary = ({summary}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].attendance.summary;

    if (!summary) return null;
    const total = Number(summary.total_records) || 0;
    const present = Number(summary.present_days) || 0;
    const late = Number(summary.late_days) || 0;
    const absent = Number(summary.absent_days) || 0;
    const avgHoursRaw = Number(summary.avg_work_hours);
    const avgHours = Number.isFinite(avgHoursRaw) ? Math.max(0, avgHoursRaw) : 0;

    const onLeavePct = total === 0 ? 0 : Math.round((absent / total) * 100);

    return (
        <div className="attn-summary-grid">
            <div className="attn-summary-card">
                <div className="attn-summary-label">
                    <span className="attn-summary-icon" style={{ backgroundColor: '#e7f8ee', color: '#2a9d66' }}>
                        <FiCheckCircle size={14} />
                    </span>
                    {copy.onTime}
                </div>
                <div className="attn-summary-value" style={{ color: '#2a9d66' }}>
                    {present}
                </div>
                <div className="attn-summary-footer">{copy.onTimeSubtitle}</div>
            </div>

            <div className="attn-summary-card">
                <div className="attn-summary-label">
                    <span className="attn-summary-icon" style={{ backgroundColor: '#fff4df', color: '#c18a1a' }}>
                        <FiClock size={14} />
                    </span>
                    {copy.late}
                </div>
                <div className="attn-summary-value" style={{ color: '#c18a1a' }}>
                    {late}
                </div>
                <div className="attn-summary-footer">{copy.lateSubtitle}</div>
            </div>

            <div className="attn-summary-card">
                <div className="attn-summary-label">
                    <span className="attn-summary-icon" style={{ backgroundColor: '#fcece1', color: '#e67e22' }}>
                        <FiUsers size={14} />
                    </span>
                    {copy.total}
                </div>
                <div className="attn-summary-value">
                    {total} <span> {avgHours ? copy.avgHours(avgHours) : ""}</span>
                </div>
                <div className="attn-summary-footer">{copy.totalSubtitle}</div>
            </div>

            <div className="attn-summary-card" style={{ borderLeft: '4px solid #ef6b6b' }}>
                <div className="attn-summary-label">
                    <span className="attn-summary-icon" style={{ backgroundColor: '#fff0f0', color: '#ef6b6b' }}>
                        <FiAlertCircle size={14} />
                    </span>
                    {copy.absent}
                </div>
                <div className="attn-summary-value" style={{ color: '#ef6b6b' }}>
                    {absent}
                </div>
                <div className="attn-summary-footer">{copy.absentSubtitle(onLeavePct)}</div>
            </div>
        </div>
    );
};

export default AttendanceSummary;
