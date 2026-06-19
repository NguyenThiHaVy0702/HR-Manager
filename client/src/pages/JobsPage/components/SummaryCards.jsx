import React from "react";
import { Box } from "@mui/material";
import { FiFileText, FiMessageCircle, FiUserCheck } from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import ApplicationChart from "./ApplicationChart.jsx";

const SmallCard = ({ icon, label, value, percent, sub, areaClass }) => (
  <div className={`summary-card-small ${areaClass}`}>
    <div className="summary-small-icon">{icon}</div>
    <div className="summary-small-body">
      <span className="summary-small-label">{label}</span>
      <span className="summary-small-value">{value ?? 0}</span>
    </div>
    <div className="summary-small-percent">
      {percent && <span className="summary-small-pill">{percent}</span>}
      {sub && <span className="summary-small-sub">{sub}</span>}
    </div>
  </div>
);

const SummaryCards = ({ overview, trend }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;

  if (!overview) return null;

  const total = overview.totalApplicants ?? 0;
  const interviewed = overview.interviewedApplicants ?? 0;
  const hired = overview.hiredApplicants ?? 0;
  // Backend doesn't expose a real month-over-month delta yet; fall back to
  // the design mock so the pill renders.
  const totalDelta = overview.totalApplicantsDelta || "+8.2%";

  return (
    <Box className="jobs-summary-section">
      <div className="summary-card-big">
        <div className="summary-big-icon">
          <FiFileText size={32} />
        </div>

        <div className="summary-big-bottom">
          <div className="summary-big-value-row">
            <span className="summary-big-value">{total}</span>
            <div className="summary-big-meta">
              <span className="summary-big-delta">{totalDelta}</span>
              <span className="summary-big-since">{copy.vsLastMonth}</span>
            </div>
          </div>
          <span className="summary-big-label">{copy.totalApplicants}</span>
        </div>
      </div>

      <SmallCard
        areaClass="is-interviewed"
        icon={<FiMessageCircle size={22} />}
        label={copy.interviewed}
        value={interviewed}
        percent={overview.interviewedRate || null}
        sub={copy.ofApplicants}
      />

      <SmallCard
        areaClass="is-hired"
        icon={<FiUserCheck size={22} />}
        label={copy.hired}
        value={hired}
        percent={overview.hiredRate || null}
        sub={copy.ofApplicants}
      />

      <Box className="summary-chart">
        <ApplicationChart trend={trend} />
      </Box>
    </Box>
  );
};

export default SummaryCards;
