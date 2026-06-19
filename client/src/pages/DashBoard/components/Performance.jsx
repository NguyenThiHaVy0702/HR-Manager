import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useEffect, useState } from "react";

function useIsMobile(breakpoint = 576) {
  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth < breakpoint,
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [breakpoint]);
  return isMobile;
}

export default function Performance({ data }) {
  const isMobile = useIsMobile();

  if (!data) return <div></div>;

  const {
    attendanceHistoryLast7Days,
    departmentName,
    todayProductivityRate,
    totalMembers,
    weeklyProductivityHistoryLast5Days,
  } = data;

  const dayNames7 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const attendanceChart =
    attendanceHistoryLast7Days?.map((item) => ({
      day: dayNames7[new Date(item.date).getDay()],
      rate: item.rate,
    })) || [];

  const weekDays5 = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const productivityChart =
    weeklyProductivityHistoryLast5Days?.map((item, index) => ({
      day: weekDays5[index],
      rate: item.rate,
    })) || [];

  const chartHeight = isMobile ? 160 : 220;
  const barSize = isMobile ? 16 : 30;
  const yAxisWidth = isMobile ? 36 : 48;

  const sharedChartProps = {
    margin: isMobile
      ? { top: 4, right: 8, left: -8, bottom: 0 }
      : { top: 4, right: 16, left: 0, bottom: 0 },
  };

  const sharedYAxis = (
    <YAxis
      domain={[0, 100]}
      unit="%"
      width={yAxisWidth}
      tick={{ fontSize: isMobile ? 10 : 12 }}
    />
  );

  const sharedXAxis = (
    <XAxis dataKey="day" tick={{ fontSize: isMobile ? 10 : 12 }} />
  );

  return (
    <div className="perform-sect">
      <h1>Team Performance</h1>
      <div className="perform-container">
        <div className="team-warper">
          <div className="department-head" id="box">
            <p className="procduct-head">Department</p>
            <h2>{departmentName}</h2>
          </div>
          <div className="productivity" id="box">
            <p className="procduct-head">Productivity Score</p>
            <h1>{todayProductivityRate} %</h1>
          </div>
          <div className="total-member" id="box">
            <p className="member-head">Total members</p>
            <h1>{totalMembers}</h1>
          </div>
        </div>

        {attendanceChart.length > 0 && (
          <div className="attendance-chart" id="box">
            <h2>Last 7 Days Attendance Rate</h2>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <ComposedChart data={attendanceChart} {...sharedChartProps}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                {sharedXAxis}
                {sharedYAxis}
                <Tooltip
                  formatter={(value, name) => [
                    `${value}%`,
                    name === "rate" ? "Attendance Rate" : "Target",
                  ]}
                />
                <Bar
                  dataKey="rate"
                  fill="#36c0a3"
                  radius={[4, 4, 0, 0]}
                  barSize={barSize}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        {productivityChart.length > 0 && (
          <div className="productivity-chart" id="box">
            <h2>Weekly Productivity Rate</h2>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <ComposedChart data={productivityChart} {...sharedChartProps}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                {sharedXAxis}
                {sharedYAxis}
                <Tooltip
                  formatter={(value, name) => [
                    `${value}%`,
                    name === "rate" ? "Productivity Rate" : "Target",
                  ]}
                />
                <Bar
                  dataKey="rate"
                  fill="#36c0a3"
                  radius={[4, 4, 0, 0]}
                  barSize={barSize}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
