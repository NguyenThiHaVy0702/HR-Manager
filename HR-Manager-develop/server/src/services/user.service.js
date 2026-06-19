import UserRepository from "../repositories/user.repository.js";
import UsersRolesRepository from "../repositories/users_roles.repository.js";
/**
 * Service for handling user-related business logic
 */
class UserService {
  constructor() {
    this.userRepository = new UserRepository();
    this.usersRolesRepository = new UsersRolesRepository();
  }

  /**
   * Retrieves a paginated list of users
   * @param {number} limit - Maximum number of users to return
   * @param {number} offset - Number of users to skip
   * @returns {Promise<{total: number, limit: number, offset: number, users: Array}>} Paginated user list
   */
  async getUserList(limit, offset) {
    return await this.userRepository.getUserList(limit, offset);
  }

  /**
   * Retrieves detailed information for a specific user
   * @param {number} userId - User's ID
   * @returns {Promise<{user: Object}>} Object containing user information
   * @throws {Error} If user does not exist
   */
  async getUserInfo(userId) {
    const user = await this.userRepository.getUserInfo(userId);

    if (!user) {
      throw new Error("Non-exist user or fail to connect to server");
    }

    return { user };
  }

  /**
   * Updates user information
   * Note: Email cannot be updated here as it's stored in accounts table
   * @param {number} userId - User's ID
   * @param {Object} data - User data to update
   * @param {string} [data.name] - New name
   * @param {string} [data.avatar] - New avatar URL
   * @param {string} [data.phone_num] - New phone number
   * @param {string} [data.private_mail] - New private mail
   * @param {string} [data.address] - New address
   * @param {string} [data.marital_status] - New marital status
   * @returns {Promise<boolean>} True if update was successful, false otherwise
   */
  async updateUserInfo(userId, data) {
    return await this.userRepository.updateUserInfo(userId, data);
  }

  /**
   * Deletes a user from the system
   * @param {number} userId - User's ID
   * @returns {Promise<boolean>} True if user was deleted successfully, false otherwise
   */
  async deleteUser(userId) {
    return await this.userRepository.deleteUser(userId);
  }

  /**
   * Get users from the system
   * @param {number} managerId - Manager ID
   * @returns {Promise<Array>} Array of user objects
   */
  async getAllUsersByDepartment({ managerId, page, limit, offset }) {
    const manager = await this.userRepository.getUserDepartment(managerId);
    if (!manager) {
      throw new Error("Manager not found");
    }
    if (!manager.department_id) {
      throw new Error("Manager not assigned to department");
    }
    return await this.userRepository.getAllUsersByDepartment({
      deptId: manager.department_id,
      page,
      limit,
      offset,
    });
  }

  /**
   * Get users from the system
   * @param {number} managerId - Manager ID
   * @returns {Number} new User
   */
  async getNewUserByDepartment(managerId) {
    const manager = await this.userRepository.getUserDepartment(managerId);
    if (!manager) {
      throw new Error("Manager not found");
    }
    if (!manager.department_id) {
      throw new Error("Manager not assigned to department");
    }

    return this.userRepository.countNewUsersThisMonthByDepartment(
      manager.department_id,
    );
  }

  /**
   * Updates the department assignment for a user
   * @param {number} userId
   * @param {number|null} departmentId - null removes the assignment
   * @returns {Promise<boolean>}
   * @throws {Error} If user does not exist
   */
  async updateUserDepartment(userId, departmentId) {
    const user = await this.userRepository.getUserInfo(userId);
    if (!user) {
      throw new Error("Non-exist user or fail to connect to server");
    }

    return await this.userRepository.updateUserDepartment(userId, departmentId);
  }

  /**
   * Replaces the full role set for a user
   * @param {number} userId
   * @param {number} roleId
   * @returns {Promise<boolean>}
   * @throws {Error} If user does not exist or roleIds is not a valid array
   */
  async updateUserRole(userId, roleId) {
    const user = await this.userRepository.getUserInfo(userId);
    if (!user) {
      throw new Error("Non-exist user or fail to connect to server");
    }

    const parsed = Number(roleId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error("roleId must be a positive integer");
    }

    return await this.usersRolesRepository.updateUserRole(userId, roleId);
  }
}

export default UserService;
