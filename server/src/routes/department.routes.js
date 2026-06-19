import express from "express";
import DepartmentController from "../controllers/department.controller.js";
import { authenticate } from "../middlewares/authentication.middleware.js";

const router = express.Router();
const departmentController = new DepartmentController();

// All department routes require authentication
router.use(authenticate);

// Get all departments (useful for dropdowns)
router.get("/", departmentController.getAllDepartments);

export default router;
