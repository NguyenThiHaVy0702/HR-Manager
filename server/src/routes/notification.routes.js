import { Router } from "express";
import { authenticate } from "../middlewares/authentication.middleware.js";
import NotificationController from "../controllers/notification.controller.js";

const router = Router();
const controller = new NotificationController();

router.get("/stream", authenticate, controller.stream);
router.get("/unread-count", authenticate, controller.unreadCount);
router.get("/whoami", authenticate, (req, res) => controller.whoami(req, res));
router.post("/test", authenticate, (req, res, next) =>
  controller.testCreate(req, res, next),
);
router.get("/", authenticate, (req, res, next) => controller.list(req, res, next));
router.patch("/read-all", authenticate, (req, res, next) =>
  controller.markAllRead(req, res, next),
);
router.patch("/:id/read", authenticate, (req, res, next) =>
  controller.markRead(req, res, next),
);

export default router;
