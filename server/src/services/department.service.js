import DepartmentRepository from "../repositories/department.repository.js";
import UserRepository from "../repositories/user.repository.js";

/**
 * Service for handling department-related business logic
 */
class DepartmentService {
  constructor() {
    this.departmentRepository = new DepartmentRepository();
    this.userRepository = new UserRepository();
  }

  /**
   * Gets the portion (percentage) of employees in each department
   * @returns {Promise<Array>} List of departments with count and portion percentage
   */
  async getCompanyPortion() {
    const departments = await this.departmentRepository.getDepartmentCounts();

    const normalized = departments.map((dept) => ({
      id: dept.department_id,
      label: dept.name,
      count: Number(dept.employee_count),
    }));

    const total = normalized.reduce((sum, item) => sum + item.count, 0);

    return normalized.map((item) => ({
      ...item,
      portion:
        total === 0 ? 0 : Number(((item.count / total) * 100).toFixed(2)),
    }));
  }

  /**
   * Gets the portion (percentage) of roles in a department (normalized per user)
   * @param {number} managerId - Manager ID
   * @returns {Promise<Array>} List of roles with count and portion percentage
   */
  async getRolePortion(managerId) {
    const manager = await this.userRepository.getUserDepartment(managerId);
    if (!manager) throw new Error("Manager not found");
    if (!manager.department_id)
      throw new Error("Manager not assigned to department");

    const roles = await this.departmentRepository.getRolePortionInDepartment(
      manager.department_id,
    );

    const normalized = roles.map((role) => ({
      id: role.role_id,
      label: role.role_name,
      count: Number(role.weighted_count),
    }));

    const total = normalized.reduce((sum, item) => sum + item.count, 0);

    return normalized.map((item) => ({
      ...item,
      portion:
        total === 0 ? 0 : Number(((item.count / total) * 100).toFixed(2)),
    }));
  }
}

export default DepartmentService;
