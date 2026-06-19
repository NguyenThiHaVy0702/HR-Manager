import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "./TeamPerformanceChart.css";

export default function TeamPerformanceChart({ data }) {
  return (
    <div className="widget-card team-perf-widget">
      <div className="widget-header">
        <h3 className="widget-title">Team Performance</h3>
        <button className="filter-btn">Last 6 Months </button>
      </div>

      <div className="perf-score">
        <span className="score-value">89.52%</span>
      </div>
      <div className="perf-change">
        <span className="change-badge">+3.84%</span>{" "}
        <span className="change-text">Increased vs last month</span>
      </div>

      <div className="perf-chart-container">
        <ResponsiveContainer width="100%" height={160}>
          <LineChart
            data={data}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#f1f3f5"
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#adb5bd" }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#adb5bd" }}
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(val) => `${val}%`}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "8px",
                border: "none",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              }}
            />
            <Line
              type="monotone"
              dataKey="score"
              stroke="#20c997"
              strokeWidth={2}
              dot={{ r: 4, fill: "#20c997", strokeWidth: 2, stroke: "#fff" }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
