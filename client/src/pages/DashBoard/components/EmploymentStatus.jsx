import React from "react";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import "./EmploymentStatus.css";
import { FiMoreHorizontal } from "react-icons/fi";

export default function EmploymentStatus({ data }) {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].dashboard;

  if (!data) return null;

  const isPersonal = data.isPersonal;
  const total = data.fullTime + data.partTime + data.freelance + data.internship;
  
  // Calculate percentages
  const p1 = total > 0 ? (data.fullTime / total) * 100 : 0;
  const p2 = total > 0 ? (data.partTime / total) * 100 : 0;
  const p3 = total > 0 ? (data.freelance / total) * 100 : 0;
  const p4 = total > 0 ? (data.internship / total) * 100 : 0;

  return (
    <div className="widget-card status-widget">
      <div className="widget-header">
        <h3 className="widget-title">{isPersonal ? copy.taskProgress : copy.employmentStatus}</h3>
        <FiMoreHorizontal className="more-icon" />
      </div>

      <div className="status-total">
        <span className="total-value">{isPersonal ? `${Math.round(p1)}%` : total}</span>
        <span className="total-label">{isPersonal ? copy.completed : copy.employees}</span>
      </div>

      <div className="status-bar-chart">
        <div className="bar-segment ft" style={{ width: `${p1}%` }}></div>
        <div className="bar-segment pt" style={{ width: `${p2}%` }}></div>
        <div className="bar-segment fl" style={{ width: `${p3}%` }}></div>
        <div className="bar-segment in" style={{ width: `${p4}%` }}></div>
      </div>
      <div className="status-axis">
        <span>0%</span>
        <span>100%</span>
      </div>

      <div className="status-grid">
        <div className="status-item">
          <div className="status-dot dot-ft"></div>
          <div className="status-info">
            <span className="status-name">{isPersonal ? copy.completed : copy.fullTime}</span>
            <span className="status-detail">{Math.round(p1)}% — {data.fullTime} {isPersonal ? copy.tasks : copy.employees}</span>
          </div>
        </div>
        <div className="status-item">
          <div className="status-dot dot-pt"></div>
          <div className="status-info">
            <span className="status-name">{isPersonal ? copy.inProgress : copy.partTime}</span>
            <span className="status-detail">{Math.round(p2)}% — {data.partTime} {isPersonal ? copy.tasks : copy.employees}</span>
          </div>
        </div>
        {!isPersonal && (
          <>
            <div className="status-item">
              <div className="status-dot dot-fl"></div>
              <div className="status-info">
                <span className="status-name">{copy.freelance}</span>
                <span className="status-detail">{Math.round(p3)}% — {data.freelance} {copy.employees}</span>
              </div>
            </div>
            <div className="status-item">
              <div className="status-dot dot-in"></div>
              <div className="status-info">
                <span className="status-name">{copy.internship}</span>
                <span className="status-detail">{Math.round(p4)}% — {data.internship} {copy.employees}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
