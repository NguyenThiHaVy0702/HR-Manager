import express from "express";
import AttendanceController from "../controllers/attendance.controller.js";
import {authenticate} from "../middlewares/authentication.middleware.js";
import {authorize} from "../middlewares/authorization.middleware.js";
import {apiRateLimiter} from "../middlewares/rateLimit.middleware.js";

const router = express.Router();
const controller = new AttendanceController();

router.use(apiRateLimiter, authenticate);

router.post("/check-in", controller.checkIn);
router.get("/me/today", controller.getMyToday);

router.get("/", authorize("ADMIN", "HR", "MANAGER"), controller.listAttendance);
router.patch("/:userId/:date", authorize("ADMIN", "HR"), controller.updateStatus);

export default router;
