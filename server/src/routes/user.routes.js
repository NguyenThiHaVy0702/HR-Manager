import express from "express";
import UserController from "../controllers/user.controller.js";
import { createUserDTO, updateUserInfoDTO } from "../dtos/user.dto.js";
import { authenticate } from "../middlewares/authentication.middleware.js";
import { authorize } from "../middlewares/authorization.middleware.js";
import { apiRateLimiter } from "../middlewares/rateLimit.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";

const router = express.Router();
const userController = new UserController();

router.get("", authenticate, authorize("ADMIN"), userController.getUserList);

router.post(
  "/create",
  apiRateLimiter,
  authenticate,
  authorize("ADMIN"),
  createUserDTO,
  userController.createUser,
);

router.get("/all", authenticate, userController.getAllUsers);

router.get("/info", authenticate, userController.getUserInfo);

router.post(
  "/me/avatar",
  authenticate,
  (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (!err) return next();
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File too large (max 5MB)" });
      }
      if (err.message === "UNSUPPORTED_FILE_TYPE") {
        return res
          .status(400)
          .json({ message: "Unsupported file type. Use JPEG, PNG, WebP or GIF." });
      }
      return next(err);
    });
  },
  userController.uploadAvatar,
);

router.get("/me/settings", authenticate, userController.getMySettings);
router.patch("/me/settings", authenticate, userController.updateMySettings);

router.patch(
  "/update_info",
  authenticate,
  updateUserInfoDTO,
  userController.updateUserInfo,
);

router.patch(
  "/info",
  authenticate,
  updateUserInfoDTO,
  userController.updateUserInfo,
);

router.patch(
  "/role",
  authenticate,
  authorize("ADMIN"),
  userController.updateUserRole,
);
router.patch(
  "/department",
  authenticate,
  authorize("ADMIN"),
  userController.updateUserDepartment,
);

router.delete(
  "/delete_user",
  authenticate,
  authorize("ADMIN"),
  userController.deleteUser,
);

router.get(
  "/manager",
  authenticate,
  authorize("ADMIN", "MANAGER"),
  userController.getAllUsersByDepartment,
);

export default router;
