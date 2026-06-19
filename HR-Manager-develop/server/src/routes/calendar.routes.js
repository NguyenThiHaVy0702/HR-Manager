import express from "express";
import CalendarController from "../controllers/calendar.controller.js";
import { authenticate } from "../middlewares/authentication.middleware.js";
import { createCalendarDTO, updateCalendarDTO, toggleTaskDTO } from "../dtos/calendar.dto.js";

const router = express.Router();
const calendarController = new CalendarController();

// All calendar routes require authentication
router.use(authenticate);

// Get my visible events
router.get("/my-events", calendarController.getMyEvents);

// Create new event
router.post("/events", createCalendarDTO, calendarController.createEvent);

// Update event
router.put("/events/:id", updateCalendarDTO, calendarController.updateEvent);

// Delete event
router.delete("/events/:id", calendarController.deleteEvent);

// Toggle task status
router.patch("/tasks/:id/toggle", toggleTaskDTO, calendarController.toggleTask);

export default router;
