import { Router } from "express";
import DashboardController from "../controllers/dashboard.controller.js";
import { authenticate } from "../middlewares/authentication.middleware.js";
import { authorize } from "../middlewares/authorization.middleware.js";
import { LEVEL_TWO_ROLE, LEVEL_FOUR_ROLE } from "../consts/globalConstants.js";
import {accountStatusMiddleware} from "../middlewares/accountStatus.middleware.js";

const router = Router();
const dashboardController = new DashboardController();

router.use(authenticate, accountStatusMiddleware);

router.get("/", dashboardController.getDashboard);
router.get("/full", dashboardController.getFullDashboard);
router.get(
  "/manager",
  authorize(LEVEL_TWO_ROLE, LEVEL_FOUR_ROLE),
  dashboardController.getManagerDashboard,
);

router.get(
  "/admin",
  authorize(LEVEL_FOUR_ROLE),
  dashboardController.getAdminDashboard,
);

export default router;
