import { Router } from "express";
import leaveController from "../controllers/leave.controller.js";
import { authenticate } from "../middlewares/authentication.middleware.js";
import { authorize } from "../middlewares/authorization.middleware.js";
import { createLeaveDTO, updateLeaveDTO, reviewLeaveDTO } from "../dtos/leave.dto.js";

const router = Router();

router.get("/", authenticate, leaveController.getLeaves);

router.get("/balance", authenticate, leaveController.getBalance);

router.post(
  "/",
  authenticate,
  createLeaveDTO,
  leaveController.createLeave
);

router.get("/:id", authenticate, leaveController.getLeaveById);

router.patch(
  "/:id/review",
  authenticate,
  authorize("ADMIN", "MANAGER", "HR"),
  reviewLeaveDTO,
  leaveController.reviewLeave
);

router.patch(
  "/:id/undo-review",
  authenticate,
  authorize("ADMIN", "MANAGER", "HR"),
  leaveController.undoReview
);

router.patch(
  "/:id",
  authenticate,
  updateLeaveDTO,
  leaveController.updateLeave
);

router.delete(
  "/:id",
  authenticate,
  leaveController.deleteLeave
);

export default router;
