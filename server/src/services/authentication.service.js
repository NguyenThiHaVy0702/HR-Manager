import AuthenticationRepository from "../repositories/authentication.repository.js";
import UserRepository from "../repositories/user.repository.js";
import bcrypt from "bcrypt";
import { createToken } from "../utils/jwt.utils.js";
// import { sendVerificationEmail } from "../utils/mail.utils.js";
import crypto from "crypto";

/**
 * Service for handling authentication operations
 */
class AuthenticationService {
  constructor() {
    this.authRepository = new AuthenticationRepository();
    this.userRepository = new UserRepository();
  }
  /**
   * Changes user password after verifying old password
   * @param {number} userId - User ID
   * @param {string} oldPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If old password incorrect or user not found
   */
  async updatePassword(userId, oldPassword, newPassword) {
    const currentPasswordHash =
      await this.authRepository.getPasswordHashByUserId(userId);

    if (!currentPasswordHash) {
      throw new Error("User not found");
    }

    const isMatch = await bcrypt.compare(oldPassword, currentPasswordHash);
    if (!isMatch) {
      throw new Error("Old password is incorrect");
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    return await this.authRepository.updatePasswordByUserId(
      userId,
      newPasswordHash,
    );
  }
}

export default AuthenticationService;
