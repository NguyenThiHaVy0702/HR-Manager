// import React, { useState, useCallback } from "react";
// import fetchApi from "../../../utils/fetchApi.js";
import { useSelector } from "react-redux";
import BASE_URL from "../../../config/api.js";
import { CurrentIcon } from "../../../assets/icons.jsx";
import { ADMIN_ROLE } from "../../../consts/layoutConstants.jsx";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import Meter from "../../../components/Meter/Meter.jsx";

export default function CurrentStatus({ data, loading }) {
  const userRoles = useSelector((state) => state.user?.user?.roles || []);
  const isAdmin = userRoles.includes(ADMIN_ROLE);
  // const [isLoading, setIsLoading] = useState(false);

  // const refetch = useCallback(() => {
  //   window.location.reload();
  // }, []);

  if (loading || !data) {
    return <div>Loading current status...</div>;
  }

  const {
    leaveRemain,
    currentDate,
    shiftStatus,
    attendanceRate,
    totalProjects,
    userName,
    attendanceChange,
    remainTask,
    performanceRate,
    taskCompletionHistory = [],
  } = data;

  const chartData = taskCompletionHistory.map((row) => ({
    date: row.date, // e.g. "2026-03-03"
    rate: row.rate, // e.g. 75
    completed: row.completed,
    total: row.total,
  }));

  const placeholderData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (5 - i) * 7);
    return {
      date: d.toISOString().split("T")[0],
      rate: 0,
      completed: 0,
      total: 0,
    };
  });
  const { checkedIn, checkedOut, checkInTime, checkOutTime, status } =
    shiftStatus;

  // const handleCheckIn = async () => {
  //   if (isLoading || checkedIn) return;
  //   setIsLoading(true);
  //   try {
  //     const res = await fetchApi(`${BASE_URL}/dashboard/check-in`, "POST");
  //     if (!res.error) refetch();
  //     else console.error("Check-in error:", res.error);
  //   } catch (error) {
  //     console.error("Check-in failed:", error);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  // const handleCheckOut = async () => {
  //   if (isLoading || !checkedIn || checkedOut) return;
  //   setIsLoading(true);
  //   try {
  //     const res = await fetchApi(`${BASE_URL}/dashboard/check-out`, "POST");
  //     if (!res.error) refetch();
  //     else console.error("Check-out error:", res.error);
  //   } catch (error) {
  //     console.error("Check-out failed:", error);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  const statusColor =
    status === "PRESENT"
      ? "#006733"
      : status === "ABSENT"
        ? "#bf3636"
        : "#b07000";

  return (
    <div className="current-container">
      <div className="current-status">
        <div className="current-info">
          <h1>Good morning, {userName}.</h1>
          <p>
            <CurrentIcon
              style={{ verticalAlign: "middle", marginRight: "5px" }}
            />
            &nbsp;•&nbsp; Today is {currentDate}
          </p>
        </div>

        {/* ── Shift card ── */}
        {!isAdmin && (
          <div className="shift-card" id="box">
            {/* Status badge */}
            <div className="shift-badge" style={{ color: statusColor }}>
              <span className="shift-dot" style={{ background: statusColor }} />
              {status}
            </div>

            {/* Time row */}
            <div className="shift-times">
              <div className="shift-time-block">
                <span className="shift-time-label">Check-in</span>
                <strong className="shift-time-value">
                  {checkedIn ? checkInTime : "—"}
                </strong>
              </div>
              <div className="shift-divider" />
              <div className="shift-time-block">
                <span className="shift-time-label">Check-out</span>
                <strong className="shift-time-value">
                  {checkedOut ? checkOutTime : "—"}
                </strong>
              </div>
            </div>

            {/* Buttons */}
            {/* <div className="shift-actions">
            <button
              className={`shift-btn check-in ${checkedIn ? "done" : ""}`}
              onClick={handleCheckIn}
              disabled={isLoading || checkedIn}
            >
              {checkedIn
                ? "✓ Checked in"
                : isLoading
                  ? "Checking in…"
                  : "Check in"}
            </button>
            <button
              className={`shift-btn check-out ${checkedOut ? "done" : ""}`}
              onClick={handleCheckOut}
              disabled={isLoading || !checkedIn || checkedOut}
            >
              {checkedOut
                ? "✓ Checked out"
                : isLoading
                  ? "Checking out…"
                  : "Check out"}
            </button>
          </div> */}
          </div>
        )}
      </div>

      <div className="staff-related">
        <div className="leave-balance" id="box">
          <strong>ANNUAL LEAVE BALANCE</strong>
          <h1>
            {leaveRemain || 0}{" "}
            <span style={{ fontWeight: "normal", fontSize: "20px" }}>Days</span>
          </h1>
          <p>Next schedule leave: Coming soon</p>
        </div>

        <div className="attend-rate" id="box">
          <strong>ATTENDANCE RATE</strong>
          <h1>{attendanceRate} %</h1>
          <strong
            style={{
              color:
                (parseFloat(attendanceChange) || 0) >= 0
                  ? "#006733"
                  : "#bf3636",
            }}
          >
            {attendanceChange}% from last month
          </strong>
        </div>

        <div className="projects" id="box">
          <strong>ACTIVE PROJECTS</strong>
          <h1>{totalProjects}</h1>
          <p>Currently Assigned</p>
        </div>
      </div>
      <div className="staff-stats">
        <h1>Performance</h1>
        <div className="stats-container">
          <aside>
            <Meter title="AVERAGE PERFORMANCE" rate={performanceRate}></Meter>
            <div className="remain-task" id="box">
              <strong>REMAIN TASKS</strong>
              <h1>{remainTask}</h1>
              <p>Currently Assigned</p>
            </div>
          </aside>

          <div className="task-chart" id="box">
            <h2>Task completion over time</h2>
            <ResponsiveContainer width="100%" height={250}>
              <ComposedChart
                data={chartData.length ? chartData : placeholderData}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => {
                    const date = new Date(d);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 12 }}
                  width={36}
                />
                <Tooltip
                  formatter={(value, name) => [`${value}%`, "Completion rate"]}
                  labelFormatter={(d) => `Week of ${d}`}
                />
                <Bar
                  dataKey="rate"
                  fill="#35C0A3"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={30}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
