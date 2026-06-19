import UserService from "../services/user.service.js";
import AuthenticationService from "../services/authentication.service.js";
import { getPagination } from "../utils/pagination.utils.js";
import UserRepository from "../repositories/user.repository.js";
import DepartmentService from "../services/department.service.js";
import { uploadAvatarBuffer } from "../services/upload.service.js";
import UserSettingsService from "../services/userSettings.service.js";

const userService = new UserService();
const authService = new AuthenticationService();
const userRepository = new UserRepository();
const deptRepository = new DepartmentService();
const userSettingsService = new UserSettingsService();

/**
 * Controller for handling user-related HTTP requests
 */
class UserController {
  static forbiddenSelfUpdateFields = new Set([
    "user_id",
    "account_id",
    "email",
    "roles",
    "role",
    "department_id",
    "department_name",
  ]);

  static normalizeSelfUpdatePayload(payload) {
    const normalized = { ...payload };

    ["name", "phone_num", "private_mail", "address", "avatar"].forEach(
      (field) => {
        if (typeof normalized[field] === "string") {
          normalized[field] = normalized[field].trim();
        }
      },
    );

    if (typeof normalized.private_mail === "string") {
      normalized.private_mail = normalized.private_mail.toLowerCase();
    }

    if (typeof normalized.marital_status === "string") {
      normalized.marital_status = normalized.marital_status
        .trim()
        .toUpperCase();
    }

    return normalized;
  }

  /**
   * Retrieves a paginated list of users
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with users list and pagination metadata
   */
  async getUserList(req, res) {
    try {
      const pagination = getPagination(req.query);

      const result = await userRepository.getUserList(pagination);
      const portion = await deptRepository.getCompanyPortion();
      const newUser = await userRepository.countNewUsersThisMonth();

      return res.status(200).json({
        message: "Users retrieved successfully",
        data: result,
        newUser: newUser,
        portion: portion,
      });
    } catch (err) {
      return res.status(500).json({
        message: err.message || "Failed to retrieve users",
      });
    }
  }

  /**
   * Retrieves all users (without pagination) for dropdowns/assignment
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with all users
   */
  async getAllUsers(req, res) {
    try {
      const [rows] = await userRepository.pool.query(
        "SELECT user_id, name, department_id FROM users ORDER BY name ASC",
      );
      return res.status(200).json(rows);
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  }

  /**
   * Retrieves information for the authenticated user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with user information
   */
  async getUserInfo(req, res) {
    try {
      const userId = req.user.user_id;

      const result = await userService.getUserInfo(userId);

      return res.status(200).json({
        message: "User info retrieved successfully",
        user: result.user,
      });
    } catch (err) {
      return res.status(404).json({
        message: err.message || "User not found",
      });
    }
  }

  /**
   * Creates a new user (admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with created user data
   */
  async createUser(req, res) {
    try {
      const { name, email, password } = req.body;

      //TODO: create profile user instead of creating another user
      const user = await authService.createUser(name, email, password);

      return res.status(201).json({
        message: "User created successfully",
        user,
      });
    } catch (err) {
      return res.status(500).json({
        message: err.message || "Failed to create user",
      });
    }
  }

  /**
   * Updates user information for the authenticated user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with operation status
   */
  async updateUserInfo(req, res) {
    try {
      const forbiddenFields = Object.keys(req.body).filter((field) =>
        UserController.forbiddenSelfUpdateFields.has(field),
      );

      if (forbiddenFields.length > 0) {
        return res.status(403).json({
          message: `You cannot update these fields from this endpoint: ${forbiddenFields.join(", ")}`,
        });
      }

      const userId = req.user.user_id;
      const normalizedBody = UserController.normalizeSelfUpdatePayload(
        req.body,
      );
      const { name, avatar, phone_num, private_mail, address, marital_status } =
        normalizedBody;

      const success = await userService.updateUserInfo(userId, {
        name,
        avatar,
        phone_num,
        private_mail,
        address,
        marital_status,
      });

      if (!success) {
        return res.status(400).json({
          message: "No changes made or user not found",
        });
      }

      const updatedUser = await userService.getUserInfo(userId);

      return res.status(200).json({
        message: "User info updated successfully",
        user: updatedUser.user,
      });
    } catch (err) {
      return res.status(500).json({
        message: err.message || "Failed to update user info",
      });
    }
  }

  /**
   * Deletes the authenticated user account
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with operation status
   */
  async deleteUser(req, res) {
    try {
      const userId = req.user.user_id;

      const success = await userService.deleteUser(userId);

      if (!success) {
        return res.status(404).json({
          message: "User not found or already deleted",
        });
      }

      return res.status(200).json({
        message: "User deleted successfully",
      });
    } catch (err) {
      return res.status(500).json({
        message: err.message || "Failed to delete user",
      });
    }
  }

  /**
   * Gets users in the authenticated manager's department with pagination
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with paginated department users
   */
  async getAllUsersByDepartment(req, res) {
    try {
      const pagination = getPagination(req.query);
      const managerId = req.user.user_id;

      const result = await userService.getAllUsersByDepartment({
        managerId,
        ...pagination,
      });

      const portion = await deptRepository.getRolePortion(managerId);
      const newUser = await userService.getNewUserByDepartment(managerId);

      return res.status(200).json({
        message: "Department users retrieved successfully",
        data: result,
        newUser: newUser,
        portion: portion,
      });
    } catch (err) {
      if (err.message) {
        return res.status(404).json({ message: err.message });
      }
      return res.status(500).json({
        message: err.message || "Failed to retrieve department users",
      });
    }
  }
  /**
   * Updates the department assignment for a specific user (admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with updated user data
   */
  async updateUserDepartment(req, res) {
    try {
      const { user_id, department_id } = req.body;

      const success = await userService.updateUserDepartment(
        user_id,
        department_id ?? null,
      );

      if (!success) {
        return res.status(404).json({
          message: "User not found or no change made",
        });
      }

      const updatedUser = await userService.getUserInfo(user_id);

      return res.status(200).json({
        message: "User department updated successfully",
        user: updatedUser.user,
      });
    } catch (err) {
      if (err.message.includes("Non-exist user")) {
        return res.status(404).json({ message: err.message });
      }
      return res.status(500).json({
        message: err.message || "Failed to update user department",
      });
    }
  }

  /**
   * Updates the role for a specific user (admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with updated user data
   */
  async updateUserRole(req, res) {
    try {
      const { user_id, role_id } = req.body;

      if (!role_id) {
        return res.status(400).json({ message: "role_id is required" });
      }

      const success = await userService.updateUserRole(user_id, role_id);

      if (!success) {
        return res.status(404).json({
          message: "User not found or no change made",
        });
      }

      const updatedUser = await userService.getUserInfo(user_id);

      return res.status(200).json({
        message: "User role updated successfully",
        user: updatedUser.user,
      });
    } catch (err) {
      if (err.message.includes("Non-exist user")) {
        return res.status(404).json({ message: err.message });
      }
      if (err.message.includes("roleId must be")) {
        return res.status(400).json({ message: err.message });
      }
      return res.status(500).json({
        message: err.message || "Failed to update user role",
      });
    }
  }

  /**
   * Uploads an avatar image for the authenticated user and returns the Cloudinary URL
   * @param {Object} req - Express request object (expects req.file from multer)
   * @param {Object} res - Express response object
   * @param {Function} next - Express next middleware function
   * @returns {Promise<Object>} JSON response with the uploaded image URL
   */
  async uploadAvatar(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file provided" });
      }
      const url = await uploadAvatarBuffer(req.file.buffer, req.file.mimetype);
      return res.status(200).json({ url });
    } catch (err) {
      return next(err);
    }
  }

  async getMySettings(req, res, next) {
    try {
      const userId = req.user?.user_id;
      const data = await userSettingsService.getMySettings(userId);
      return res.status(200).json({ data });
    } catch (err) {
      if (err?.code === "INVALID_SETTINGS") {
        return res.status(400).json({ message: err.message });
      }
      return next(err);
    }
  }

  async updateMySettings(req, res, next) {
    try {
      const userId = req.user?.user_id;
      const data = await userSettingsService.updateMySettings(userId, req.body || {});
      return res.status(200).json({ data });
    } catch (err) {
      if (err?.code === "INVALID_SETTINGS") {
        return res.status(400).json({ message: err.message });
      }
      return next(err);
    }
  }
}

export default UserController;
