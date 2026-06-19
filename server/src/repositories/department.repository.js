import BaseRepository from "./base.repository.js";

/**
 * Repository for department-related database operations
 * @extends BaseRepository
 */
class DepartmentRepository extends BaseRepository {
  constructor() {
    super("departments");
  }

  /**
   * Finds a department by name
   * @param {string} name - Department name
   * @returns {Promise<Object|null>} The found department or null if not found
   */
  async findByName(name) {
    const [rows] = await this.pool.query(
      `SELECT * FROM ${this.tableName} WHERE name = ?`,
      [name],
    );

    return rows[0] || null;
  }

  /**
   * Gets employee count for each department
   * @returns {Promise<Array>} List of departments with employee count
   */
  async getDepartmentCounts() {
    const [rows] = await this.pool.query(`
    SELECT 
      d.department_id,
      d.name,
      COUNT(u.user_id) AS employee_count
    FROM departments d
    LEFT JOIN users u 
      ON d.department_id = u.department_id
    GROUP BY d.department_id, d.name
  `);

    return rows;
  }

  /**
   * Gets role portion in a department (normalized per user)
   * @param {number} departmentId - Department ID
   * @returns {Promise<Array>} List of roles with weighted portion
   */
  async getRolePortionInDepartment(departmentId) {
    const [rows] = await this.pool.query(
      `
    SELECT 
      r.role_id,
      r.role_name,
      SUM(1.0 / urc.role_total) AS weighted_count
    FROM users u
    JOIN users_roles ur 
      ON u.user_id = ur.user_id
    JOIN roles r 
      ON ur.role_id = r.role_id
    JOIN (
      SELECT user_id, COUNT(*) AS role_total
      FROM users_roles
      GROUP BY user_id
    ) urc
      ON ur.user_id = urc.user_id
    WHERE u.department_id = ?
    GROUP BY r.role_id, r.role_name
  `,
      [departmentId],
    );

    return rows;
  }
}

export default DepartmentRepository;
