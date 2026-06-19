import React from "react";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import "./AttendanceReportChart.css";

export default function AttendanceReportChart({ data, role, attendanceChange }) {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].dashboard;
  
  const avgRate = Math.round(data.reduce((acc, curr) => acc + curr.present, 0) / data.length);
  const isNegative = attendanceChange && attendanceChange.startsWith("-");
  const changeClass = isNegative ? "score-change negative" : "score-change ";

  return (
    <div className="widget-card attendance-report-widget">
      <div className="widget-header">
        <h3 className="widget-title">
          {role === "ADMIN" ? copy.companyAttendance : (role === "MANAGER" ? copy.teamAttendance : copy.myAttendanceTrend)}
        </h3>
        {/*<button className="filter-btn">{copy.thisWeek} &or;</button>button*/}
      </div>

      <div className="attendance-score">
        <span className="score-value">{avgRate}%</span>
        <span className={changeClass}>{attendanceChange || '0%'}</span>
      </div>
      <div className="score-label">{copy.weeklyAvgRate}</div>

      <div className="heatmap-container">
        <div className="heatmap-y-axis">
          <span>08:00</span>
          <span>08:30</span>
          <span>09:00</span>
          <span>09:30</span>
          <span>10:00</span>
          <span>10:30</span>
          <span>11:00</span>
        </div>
        <div className="heatmap-grid">
          {data.map((dayData, dIdx) => (
            <div key={dIdx} className="heatmap-col">
              {[...Array(7)].map((_, tIdx) => {
                // Determine shade based on the real attendance rate for that day
                let shade = 'heatmap-cell-empty';
                const rate = dayData.present;
                
                if (rate > 90) {
                  if (tIdx % 3 === 0) shade = 'heatmap-cell-darkest';
                  else shade = 'heatmap-cell-dark';
                } else if (rate > 70) {
                  if (tIdx % 2 === 0) shade = 'heatmap-cell-dark';
                  else shade = 'heatmap-cell-medium';
                } else if (rate > 50) {
                  shade = 'heatmap-cell-medium';
                } else if (rate > 0) {
                  shade = 'heatmap-cell-light';
                }

                return <div key={tIdx} className={`heatmap-cell ${shade}`}></div>;
              })}
              <div className="heatmap-x-label">{dayData.day}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
