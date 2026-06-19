import React, { useMemo } from "react";
import useFetchApi from "../../hooks/useFetchApi.jsx";
import BASE_URL from "../../config/api.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import SchedulesWidget from "./components/SchedulesWidget.jsx";
import AttendanceReportChart from "./components/AttendanceReportChart.jsx";
import EmploymentStatus from "./components/EmploymentStatus.jsx";
import "./DashBoard.css";

export default function DashBoard() {
  const { data: response, loading, error, fetchApi } = useFetchApi({
    url: `${BASE_URL}/dashboard/full`,
    options: { withCredentials: true },
  });

  const schedules = useMemo(() => {
    const list = response?.data?.schedules || [];
    return list.map((s) => {
      const dateStr = s.start_time ? s.start_time.replace(" ", "T") : null;
      const date = dateStr ? new Date(dateStr) : null;

      return {
        ...s,
        start_time: dateStr || s.start_time,
        end_time: s.end_time ? s.end_time.replace(" ", "T") : s.end_time,
        startTimeLabel:
          date && !Number.isNaN(date.getTime())
            ? date.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })
            : "",
      };
    });
  }, [response]);

  if (loading) return <div className="dashboard-loading">Loading dashboard...</div>;
  if (error) return <div className="dashboard-error">Error: {error}</div>;

  const data = response?.data;
  if (!data) return null;

  return (
    <PageLayout>
      <main className="dashboard-main-container">
        <SummaryCards data={data} />
        
        <div className="dashboard-grid">
          <div className="dashboard-col left-col">
            <SchedulesWidget schedules={schedules} onScheduleCreated={fetchApi} />
          </div>

          <div className="dashboard-col middle-col">
            <AttendanceReportChart data={data.attendanceReport} role={data.role} attendanceChange={data.attendanceChange} />
          </div>

          <div className="dashboard-col right-col">
            <EmploymentStatus data={data.employmentStatus} />
          </div>
        </div>
      </main>
    </PageLayout>
  );
}
