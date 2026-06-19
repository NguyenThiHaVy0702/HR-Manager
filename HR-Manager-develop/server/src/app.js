import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authentication.routes.js";
import userRoutes from "./routes/user.routes.js";
import accountsRoutes from "./routes/accounts.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import jobsRoutes from "./routes/recruitment.routes.js";
import leaveRoutes from "./routes/leave.routes.js";
import calendarRoutes from "./routes/calendar.routes.js";
import departmentRoutes from "./routes/department.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import publicApiRoutes from "./routes/publicApi.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import BASE_URL from "./config/url.config.js";
import notificationHub from "./handlers/notificationHub.js";

dotenv.config();
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  cors({
    origin: BASE_URL,
    credentials: true,
  }),
);
app.use(express.json());

app.use("/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/accounts", accountsRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/jobs", jobsRoutes);
app.use("/leaves", leaveRoutes);
app.use("/calendar", calendarRoutes);
app.use("/departments", departmentRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/notifications", notificationRoutes);
app.use("/public", cors({ origin: true, credentials: false }), publicApiRoutes);
app.use(errorMiddleware);

notificationHub.startHeartbeat();

export default app;
