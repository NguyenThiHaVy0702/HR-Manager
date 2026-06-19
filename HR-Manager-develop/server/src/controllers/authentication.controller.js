import AuthenticationService from "../services/authentication.service.js";
import AuthenticationRepository from "../repositories/authentication.repository.js";
import bcrypt from "bcrypt";
import { createToken } from "../utils/jwt.utils.js";
import crypto from "crypto";
import UserRepository from "../repositories/user.repository.js";
import { LEVEL_ONE_ROLE } from "../consts/globalConstants.js";
import AccountsRepository from "../repositories/accounts.repository.js";
import { sendVerificationEmail } from "../services/mail.service.js";
import RolesRepository from "../repositories/roles.repository.js";
import UsersRolesRepository from "../repositories/users_roles.repository.js";
import * as mailerRepository from "../services/mail.service.js";

const authService = new AuthenticationService();
const authRepository = new AuthenticationRepository();
const userRepository = new UserRepository();
const accountsRepository = new AccountsRepository();
const usersRolesRepository = new UsersRolesRepository();
const rolesRepository = new RolesRepository();

/**
 * Controller for handling authentication-related HTTP requests
 */
class AuthController {
  /**
   * Handles user login
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with token and user data
   */
  async login(req, res) {
    try {
      const { email, password } = req.body;
      const existAccount = await authRepository.getUserByEmail(email);

      if (!existAccount) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isMatchedPassword = await bcrypt.compare(
        password,
        existAccount.password_hash,
      );

      const isActivated = existAccount.is_active;
      if (isActivated === 0) {
        return res
          .status(403)
          .json({ message: "Account is not activated yet!" });
      }

      if (!isMatchedPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = createToken({
        user_id: existAccount.user_id,
        roles: existAccount.roles ? existAccount.roles.split(",") : [],
        status: existAccount.is_active,
      });

      return res
        .status(200)
        .cookie("access_token", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          maxAge: 60 * 60 * 1000,
          sameSite: "strict",
        })
        .json({
          message: "Login successful",
          userInfo: existAccount,
        });
    } catch (err) {
      console.error("LOGIN ERROR:", err);
      return res.status(500).json({
        message: err.message || "An internal server error occurred",
      });
    }
  }

  /**
   * Handles user registration
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with registration confirmation
   */
  async register(req, res) {
    try {
      const { email, password, name } = req.body;
      const existAccount = await authRepository.getUserByEmail(email);
      if (existAccount) {
        return res.status(401).json({ message: "Account already exists" });
      }
      const passwordHash = await bcrypt.hash(password, 10);

      const accountId = await accountsRepository.createOne({
        email,
        passwordHash,
        role: LEVEL_ONE_ROLE,
        isActive: 0,
      });
      const role = await rolesRepository.getRoleByName(LEVEL_ONE_ROLE);
      const user = await userRepository.createUser({
        accountId,
        name,
        createdAt: new Date(),
      });
      await usersRolesRepository.insertUserRole({
        user_id: user,
        role_id: role.role_id,
      });

      return res.status(201).json({
        message: "Registration successful.",
      });
    } catch (err) {
      console.error("REGISTER ERROR:", err);

      return res.status(500).json({
        message: err.message,
      });
    }
  }

  /**
   * Handles email verification
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with verification status
   */
  async verifyEmail(req, res) {
    try {
      const { token } = req.params;
      if (!token) {
        return res.status(400).json({ message: "Token is required" });
      }

      const account = await authRepository.getUserByVerificationToken(token);

      if (!account) {
        return res
          .status(401)
          .json({ message: "No user found or token expired" });
      }

      if (new Date(account.verification_expire) < new Date()) {
        return res.status(401).json({ message: "Outdated token" });
      }

      await authRepository.activateAccount(account.account_id);
      await accountsRepository.insertVerificationToken({
        id: account.account_id,
        token: null,
        expiredDate: null,
      });

      return res.status(200).json({
        message: "Email verified successfully",
      });
    } catch (err) {
      return res.status(500).json({ message: err.message || err });
    }
  }

  async sendVerifyEmail(req, res) {
    try {
      const { id, email } = req.body;
      const token = crypto.randomBytes(32).toString("hex");
      const expiredDate = new Date(Date.now() + 60 * 60 * 1000);
      await accountsRepository.insertVerificationToken({
        id,
        token,
        expiredDate,
      });
      await sendVerificationEmail({ email, token });
      return res.status(200).json({ message: "Verification successfully" });
    } catch (err) {
      return res
        .status(500)
        .json({
          message: err.message || "Failed to retrieve verification email",
        });
    }
  }

  /**
   * Handles user logout
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Object} JSON response with logout confirmation
   */
  async logout(req, res) {
    return res.clearCookie("access_token").status(200).json({
      message: "Logout successful",
    });
  }

  /**
   * Updates password for the authenticated user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with operation status
   */
  async updatePassword(req, res) {
    try {
      const userId = req.user.user_id;
      const { oldPassword, newPassword } = req.body;

      const currentPasswordHash =
        await authRepository.getPasswordHashByUserId(userId);

      if (!currentPasswordHash) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      // TODO:
      const isMatch = await bcrypt.compare(oldPassword, currentPasswordHash);
      if (!isMatch) {
        return res.status(401).json({ message: "Passwords do not match" });
      }

      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      const result = await authRepository.updatePasswordByUserId(
        userId,
        newPasswordHash,
      );

      if (!result) {
        return res.status(400).json({
          message: "Failed to update password",
        });
      }

      return res.status(200).json({
        message: "Password updated successfully",
      });
    } catch (err) {
      return res.status(500).json({
        message: err.message || "Failed to update password",
      });
    }
  }

  /**
   *
   * @param req
   * @param res
   * @returns {Promise<*>}
   */
  async sendResetPasswordEmail(req, res) {
    try {
      const { email } = req.body;
      const token = crypto.randomBytes(32).toString("hex");
      const expiredDate = new Date(Date.now() + 60 * 60 * 1000);
      await accountsRepository.insertVerificationTokenToResetPassword({
        email,
        token,
        expiredDate,
      });
      await mailerRepository.sendResetPasswordEmail({ email, token });
      return res
        .status(200)
        .json({ message: "Reset password email sent successfully" });
    } catch (err) {
      return res.status(500).json({ message: err.message || err });
    }
  }

  /**
   *
   * @param req
   * @param res
   * @returns {Promise<*>}
   */
  async verifyResetPasswordToken(req, res) {
    try {
      const { token } = req.params;
      const account = await authRepository.getUserByResetPasswordToken(token);
      if (!account) {
        return res.status(401).json({ message: "No user found" });
      }
      if (new Date(account.reset_password_expired_at) < new Date()) {
        return res.status(401).json({ message: "Token verification expired" });
      }
      if (account.is_active === 0) {
        return res
          .status(401)
          .json({
            message: "Your account is not verified yet, check your email",
          });
      }
      return res
        .status(200)
        .json({
          message: "Verification successfully",
          data: { email: account.email },
        });
    } catch (error) {
      return res.status(500).json({ message: error.message || error });
    }
  }

  /**
   *
   * @param req
   * @param res
   * @returns {Promise<*>}
   */
  async resetPassword(req, res) {
    try {
      const { newPassword, token } = req.body;
      const account = await authRepository.getUserByResetPasswordToken(token);
      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      const result = await authRepository.updatePasswordByUserId(
        account.account_id,
        newPasswordHash,
      );
      if (!result) {
        return res.status(400).json({
          message: "Failed to update password",
        });
      }
      await accountsRepository.insertVerificationTokenToResetPassword({
        email: account.email,
        token: null,
        expiredDate: null,
      });
      return res.status(200).json({
        message: "Password updated successfully",
      });
    } catch (err) {
      return res.status(500).json({
        message: err.message || err,
      });
    }
  }

  /**
   * Protected route action
   * @param {*} req
   * @param {*} res
   * @returns
   */
  protectedRoute = (req, res) => {
    return res.json({ user: { id: req.user.user_id, roles: req.user.roles, status: req.user.status } });
  };
}

export default AuthController;
