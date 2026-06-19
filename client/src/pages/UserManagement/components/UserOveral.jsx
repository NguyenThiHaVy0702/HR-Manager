import DonutChart from "./DonutChart";
import { FiUsers, FiUserPlus } from "react-icons/fi";
import { useSelector } from "react-redux";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

export default function UserOveral({ data }) {
  const portion = data?.portion;
  const newUser = data?.newUser;
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].userManagement;

  return (
    <section className="user-dashboard-summary">
      <div className="user-stats-layout">
        <div className="stats-cards-col">
          <article className="leave-surface leave-summary-card">
            <div className="summary-main">
              <div className="leave-summary-label">{copy.totalEmployee}</div>
              <div className="summary-value-row">
                <div className="leave-summary-value">{data?.data?.meta?.total || 0}</div>
                <div className="value-group">
                  <span className="leave-badge">+2.5%</span>
                </div>
              </div>
              <div className="meta-text">{copy.sinceLastMonth}</div>
            </div>
            <div className="leave-summary-icon accent-teal">
              <FiUsers size={24} />
            </div>
          </article>

          <article className="leave-surface leave-summary-card">
            <div className="summary-main">
              <div className="leave-summary-label">{copy.newEmployees}</div>
              <div className="summary-value-row">
                <div className="leave-summary-value">{newUser || 0}</div>
                <div className="value-group">
                  <span className="leave-badge">+12</span>
                </div>
              </div>
              <div className="meta-text">{copy.newHires}</div>
            </div>
            <div className="leave-summary-icon accent-mint">
              <FiUserPlus size={24} />
            </div>
          </article>
        </div>

        <article className="leave-surface leave-card department-portion-card">
          <div className="leave-card-head">
            <h2>{copy.deptDistribution}</h2>
          </div>
          <div className="donut-chart-container">
            <DonutChart data={portion}></DonutChart>
          </div>
        </article>
      </div>
    </section>
  );
}
