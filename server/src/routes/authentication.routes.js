import express from "express";
import AuthenticationController from "../controllers/authentication.controller.js";
import {
  loginDTO,
  registerDTO,
  updatePasswordDTO,
} from "../dtos/account.dto.js";
import {
  loginRateLimiter,
  apiRateLimiter,
} from "../middlewares/rateLimit.middleware.js";
import { authenticate } from "../middlewares/authentication.middleware.js";
import { accountStatusMiddleware } from "../middlewares/accountStatus.middleware.js";

const router = express.Router();
const authController = new AuthenticationController();

//TODO: supplement the DTO later
router.post("/login", loginDTO, authController.login);
router.get("/protected", authenticate, accountStatusMiddleware, authController.protectedRoute);
router.post("/register", registerDTO, authController.register);
router.post("/logout", authController.logout);

router.post("/send_verify_email", authController.sendVerifyEmail);
router.get("/verify-account/:token", authController.verifyEmail);
router.post("/forgot-password", authController.sendResetPasswordEmail)
router.get("/verify-reset-password/:token", authController.verifyResetPasswordToken)
router.patch("/reset-password", authController.resetPassword);
router.patch(
  "/update_password",
  authenticate,
  updatePasswordDTO,
  authController.updatePassword,
);

export default router;
