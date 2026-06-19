import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FiArrowRight,
  FiBriefcase,
  FiCalendar,
  FiClock,
  FiMoreHorizontal,
  FiUsers,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import "./SummaryCards.css";

export default function SummaryCards({ data: fullData }) {
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const commonCopy = appText[locale].accounts;
  const copy = appText[locale].dashboard;
  const [openMenuId, setOpenMenuId] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const data = fullData?.summary;
  const role = fullData?.role;
  
  if (!data) return null;

  const isAdmin = role === "ADMIN";
  const isManager = role === "MANAGER";
  const isEmployee = role === "EMPLOYEE";

  const cards = useMemo(
    () => [
      {
        id: "employees",
        icon: FiUsers,
        title: isAdmin
          ? copy.totalEmployees
          : isManager
            ? copy.teamMembers
            : copy.leaveBalance,
        value: isEmployee
          ? (data.leaveBalance?.available_days ?? data.totalEmployees)
          : data.totalEmployees,
        subtitle: isEmployee ? copy.daysLeft : copy.members,

        path: isAdmin ? "/user-management" : "/profile",
      },
      {
        id: "attendance",
        icon: FiClock,
        title: isEmployee
          ? copy.myAttendance
          : isManager
            ? copy.teamAttendance
            : copy.attendance,
        value: `${data.attendanceRate}%`,
        subtitle: isEmployee ? copy.rateThisMonth : copy.presentToday,
        path: "/attendance",
      },
      {
        id: "leaves",
        icon: FiCalendar,
        title: isEmployee
          ? copy.myLeaves
          : isManager
            ? copy.teamLeaves
            : copy.leaveRequests,
        value: data.leaveRequests.pending,
        subtitle: copy.pending,
        extraValue:
          data.leaveRequests.approved > 0
            ? {
                value: data.leaveRequests.approved,
                subtitle: copy.approved,
              }
            : null,
        path: "/leaves",
      },
      {
        id: "tasks",
        icon: FiBriefcase,
        title: isEmployee
          ? copy.myTasks
          : isManager
            ? copy.deptApplicants
            : copy.jobApplicants,
        value: data.jobApplicants,
        subtitle: isEmployee ? copy.todo : copy.applicants,
        path: isEmployee ? "/calendar" : "/jobs",
      },
    ],
    [data, isAdmin, isEmployee, isManager],
  );

  const handleNavigate = (e, path) => {
    if (e) e.stopPropagation();
    setOpenMenuId(null);
    navigate(path);
  };

  const toggleMenu = (e, id) => {
    e.stopPropagation();
    setOpenMenuId(openMenuId === id ? null : id);
  };

  return (
    <div className="summary-cards-container">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <article
            key={card.id}
            className={`leave-surface leave-summary-card ${index === 0 ? "is-highlighted" : ""}`}
            onClick={() => handleNavigate(null, card.path)}
            style={{ cursor: "pointer" }}
          >
            <div className="leave-summary-label">
              <span>{card.title}</span>
            </div>
            
            <div className="leave-summary-value">
              <div className="value-group-main">
                {card.value}
                <span className="value-unit">{card.subtitle}</span>
              </div>
              
              {card.extraValue && (
                <div className="value-group-extra">
                  {card.extraValue.value}
                  <span className="value-unit">{card.extraValue.subtitle}</span>
                </div>
              )}
            </div>

            <div className="leave-summary-meta">
              <span className="leave-badge">
                {card.id === "attendance" ? (fullData?.attendanceChange || "+0%") : "+0%"}
              </span>
              <span>{copy.sinceLastMonth || "Since last month"}</span>
            </div>

            <span className={`leave-summary-icon accent-${index === 0 ? "teal" : "mint"}`}>
              <Icon size={22} />
            </span>
          </article>
        );
      })}
    </div>
  );
}
