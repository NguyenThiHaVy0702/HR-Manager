import BaseRepository from "./base.repository.js";
import { getPagingMeta } from "../utils/pagination.utils.js";

/**
 * Repository for user-related database operations
 * @extends BaseRepository
 */
class UserRepository extends BaseRepository {
  constructor() {
    super("users");
  }

  /**
   * @param name
   * @param createdAt
   * @returns {Promise<number>}
   */
  async createUser({ accountId, name, createdAt }) {
    const [result] = await this.pool.query(
      "INSERT INTO users (account_id, name, created_at) VALUES (?, ?, ?)",
      [accountId, name, createdAt],
    );
    return result.insertId;
  }

  /**
   * Creates a new user linked to an account
   * @param {number} accountId - Account ID
   * @param {string} name - User's name
   * @param department_id
   * @param connection
   * @returns {Promise<number>} Inserted user ID
   */
  async linkUser(accountId, name, department_id = null, connection = null) {
    const queryFn = connection
      ? connection.query.bind(connection)
      : this.pool.query.bind(this.pool);
    const [result] = await queryFn(
      `
                INSERT INTO users (account_id, department_id, name)
                VALUES (?, ?, ?)
            `,
      [accountId, department_id, name],
    );
    return result.insertId;
  }

  /**
   * Retrieves a paginated list of users with their roles and email
   * @param page
   * @param {number} limit - Maximum number of users to return
   * @param {number} offset - Number of users to skip
   * @returns {Promise<{total: number, limit: number, offset: number, users: Array}>} Paginated user list
   */
  async getUserList({ page, limit, offset }) {
    const [rows] = await this.pool.query(
      `
      SELECT u.user_id,
             u.department_id,
             u.name,
             u.avatar,
             u.phone_num,
             u.private_mail,
             u.address,
             u.marital_status,
             u.employment_type,
             u.work_model,
             u.created_at,
             a.email,
             d.name AS department,
             GROUP_CONCAT(r.role_name ORDER BY r.role_name SEPARATOR ', ') AS roles
      FROM users u
               LEFT JOIN departments d ON u.department_id = d.department_id
               LEFT JOIN accounts a ON u.account_id = a.account_id
               LEFT JOIN users_roles ur ON u.user_id = ur.user_id
               LEFT JOIN roles r ON ur.role_id = r.role_id
      GROUP BY u.user_id
      ORDER BY u.user_id ASC
      LIMIT ? OFFSET ?
    `,
      [limit, offset],
    );

    // Get total number
    const [[{ total }]] = await this.pool.query(
      `SELECT COUNT(*) AS total
             FROM users`,
    );

    return {
      total,
      limit,
      offset,
      users: rows.map((user) => ({
        user_id: user.user_id,
        department_id: user.department_id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        phone_num: user.phone_num,
        private_mail: user.private_mail,
        address: user.address,
        marital_status: user.marital_status,
        employment_type: user.employment_type,
        work_model: user.work_model,
        created_at: user.created_at,
        department_name: user.department,
        roles: user.roles ? user.roles.split(", ") : [],
      })),
      meta: getPagingMeta({ page, limit, total }),
    };
  }

  /**
   * Retrieves detailed information for a specific user
   * @param {number} userId - User's ID
   * @returns {Promise<Object|null>} User object with roles or null if not found
   */
  async getUserInfo(userId) {
    // Get user with email from accounts table
    const [rows] = await this.pool.query(
      `
                SELECT u.user_id,
                       u.department_id,
                       d.name                                  AS department_name,
                       u.name,
                       a.email,
                       u.avatar,
                       u.phone_num,
                       u.private_mail,
                       u.address,
                       u.marital_status,
                       u.employment_type,
                       u.work_model,
                       u.created_at,
                       GROUP_CONCAT(r.role_name SEPARATOR ',') AS roles
                FROM users u
                         LEFT JOIN accounts a ON u.account_id = a.account_id
                         LEFT JOIN departments d ON u.department_id = d.department_id
                         LEFT JOIN users_roles ur ON u.user_id = ur.user_id
                         LEFT JOIN roles r ON ur.role_id = r.role_id
                WHERE u.user_id = ?
                GROUP BY u.user_id
            `,
      [userId],
    );

    if (!rows[0]) return null;

    const user = rows[0];
    return {
      user_id: user.user_id,
      department_id: user.department_id,
      department_name: user.department_name,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      phone_num: user.phone_num,
      private_mail: user.private_mail,
      address: user.address,
      marital_status: user.marital_status,
      employment_type: user.employment_type,
      work_model: user.work_model,
      roles: user.roles ? user.roles.split(",") : [],
      created_at: user.created_at,
    };
  }

  /**
   * Retrieves the raw user row by ID.
   * Used by features that only need base fields such as department_id.
   * @param {number} userId
   * @returns {Promise<Object|null>}
   */
  async getUserById(userId) {
    const [rows] = await this.pool.query(
      `
                SELECT user_id, account_id, department_id, name, created_at, updated_at
                FROM users
                WHERE user_id = ?
                LIMIT 1
            `,
      [userId],
    );

    return rows[0] || null;
  }

  /**
   * Lightweight lookup of a user's employment metadata.
   * Used by the attendance service to determine required daily hours.
   * @param {number} userId
   * @returns {Promise<{user_id:number,name:string,email:string|null,employment_type:string,work_model:string}|null>}
   */
  async getEmploymentInfo(userId) {
    const [rows] = await this.pool.query(
      `
        SELECT u.user_id,
               u.name,
               a.email,
               u.employment_type,
               u.work_model
        FROM users u
          LEFT JOIN accounts a ON a.account_id = u.account_id
        WHERE u.user_id = ?
        LIMIT 1
      `,
      [userId],
    );
    return rows[0] || null;
  }

  /**
   * Resolves a user_id from a login email (accounts.email).
   * Used by the public/kiosk check-in endpoint.
   * @param {string} email
   * @returns {Promise<{user_id:number}|null>}
   */
  async findIdByEmail(email) {
    const [rows] = await this.pool.query(
      `
        SELECT u.user_id
        FROM users u
          INNER JOIN accounts a ON a.account_id = u.account_id
        WHERE a.email = ?
        LIMIT 1
      `,
      [email],
    );
    return rows[0] || null;
  }

  /**
   * Get user name by ID - efficient single column query
   * @param {number} userId - User's ID
   * @returns {Promise<{name: string}|null>} User name object or null if not found
   */
  async getNameById(userId) {
    const [rows] = await this.pool.query(
      `SELECT name
             FROM users
             WHERE user_id = ?`,
      [userId],
    );
    return rows[0] ? rows[0] : null;
  }

  /**
   * Gets users by department ID
   * @param {number} deptId - Department ID
   * @returns {Promise<Array<Object>>} Array of user objects
   */
  async getUsersByDepartment(deptId) {
    const [rows] = await this.pool.query(
      `SELECT *
             FROM ${this.tableName}
             WHERE department_id = ?`,
      [deptId],
    );
    return rows.map((row) => row.user_id);
  }

  /**
   * Gets user IDs that have a given role (company-wide).
   * @param {string} roleName - Exact role name (e.g. "ADMIN", "SUPER_ADMIN").
   * @returns {Promise<number[]>}
   */
  async getUsersByRole(roleName) {
    const [rows] = await this.pool.query(
      `SELECT u.user_id
         FROM users u
         JOIN users_roles ur ON u.user_id = ur.user_id
         JOIN roles r ON ur.role_id = r.role_id
        WHERE r.role_name = ?`,
      [roleName],
    );
    return rows.map((row) => row.user_id);
  }

  /**
   * Gets user IDs that have a given role AND belong to a given department.
   * @param {string} roleName     - Exact role name (e.g. "MANAGER", "HR").
   * @param {number} departmentId
   * @returns {Promise<number[]>}
   */
  async getUsersByRoleAndDepartment(roleName, departmentId) {
    if (!departmentId) return [];
    const [rows] = await this.pool.query(
      `SELECT u.user_id
         FROM users u
         JOIN users_roles ur ON u.user_id = ur.user_id
         JOIN roles r ON ur.role_id = r.role_id
        WHERE r.role_name = ? AND u.department_id = ?`,
      [roleName, departmentId],
    );
    return rows.map((row) => row.user_id);
  }

  /**
   * Assigns a role to a user
   * @param {number} userId - User's ID
   * @param {string} roleName - Name of the role to assign
   * @returns {Promise<boolean>} True if role was assigned successfully, false otherwise
   */
  async assignRoleToUser(userId, roleName) {
    const [[role]] = await this.pool.query(
      `
                SELECT role_id
                FROM roles
                WHERE role_name = ? LIMIT 1
            `,
      [roleName],
    );

    if (!role) {
      return false;
    }

    const [result] = await this.pool.query(
      `
                INSERT INTO users_roles (user_id, role_id)
                VALUES (?, ?)
            `,
      [userId, role.role_id],
    );

    return result.affectedRows > 0;
  }

  /**
   * Updates user information dynamically based on provided fields
   * Note: Email cannot be updated here as it's in the accounts table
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
  async updateUserInfo(
    userId,
    {
      name,
      avatar,
      phone_num,
      private_mail,
      address,
      marital_status,
      department_id,
      employment_type,
      work_model,
    },
  ) {
    // Build dynamic fields
    const fields = [];
    const values = [];

    if (name !== undefined) {
      fields.push("name = ?");
      values.push(name);
    }

    if (avatar !== undefined) {
      fields.push("avatar = ?");
      values.push(avatar);
    }

    if (phone_num !== undefined) {
      fields.push("phone_num = ?");
      values.push(phone_num);
    }

    if (private_mail !== undefined) {
      fields.push("private_mail = ?");
      values.push(private_mail);
    }

    if (address !== undefined) {
      fields.push("address = ?");
      values.push(address);
    }

    if (marital_status !== undefined) {
      fields.push("marital_status = ?");
      values.push(marital_status);
    }

    if (department_id !== undefined) {
      fields.push("department_id = ?");
      values.push(department_id);
    }

    if (employment_type !== undefined) {
      fields.push("employment_type = ?");
      values.push(employment_type);
    }

    if (work_model !== undefined) {
      fields.push("work_model = ?");
      values.push(work_model);
    }

    // Nothing to update
    if (fields.length === 0) {
      return false;
    }

    values.push(userId);

    const [result] = await this.pool.query(
      `
                UPDATE users
                SET ${fields.join(", ")},
                    updated_at = NOW()
                WHERE user_id = ?
            `,
      values,
    );

    return result.affectedRows > 0;
  }

  /**
   * Deletes a user from the database
   * @param {number} userId - User's ID
   * @returns {Promise<boolean>} True if user was deleted successfully, false otherwise
   */
  async deleteUser(userId) {
    const [result] = await this.pool.query(
      `
                DELETE
                FROM users
                WHERE user_id = ?
            `,
      [userId],
    );
    return result.affectedRows > 0;
  }

  /**
   * Get user department info for dashboard (lightweight)
   * @param {number} userId - User's ID
   * @returns {Promise<Object|null>} {user_id, department_id, name, department_name} or null
   */
  async getUserDepartment(userId) {
    const [rows] = await this.pool.query(
      `
      SELECT 
        u.user_id,
        u.department_id, 
        u.name,
        d.name AS department_name
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.department_id
      WHERE u.user_id = ?
      `,
      [userId],
    );
    return rows[0] || null;
  }

  /**
   * Gets all non-admin user IDs across company
   * @returns {Promise<Array<number>>} Array of user_id without 'admin' role
   */
  async getAllNonAdminUserIds() {
    const [rows] = await this.pool.query(
      `
      SELECT u.user_id
      FROM users u
      LEFT JOIN users_roles ur ON u.user_id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.role_id AND UPPER(r.role_name) = 'ADMIN'
      WHERE r.role_id IS NULL
      `,
    );
    return rows.map((row) => row.user_id);
  }

  /**
   * Gets users by department ID
   * @param {number} deptId - Department ID
   * @param {number} page
   * @param {number} limit
   * @param {number} offset
   * @returns {Promise<Object>} Paginated user objects filtered by department
   */
  async getAllUsersByDepartment({ deptId, page, limit, offset }) {
    const [rows] = await this.pool.query(
      `
      SELECT u.user_id,
             u.department_id,
             u.name,
             u.avatar,
             u.phone_num,
             u.private_mail,
             u.address,
             u.marital_status,
             u.employment_type,
             u.work_model,
             u.created_at,
             a.email,
             d.name AS department,
             GROUP_CONCAT(r.role_name ORDER BY r.role_name SEPARATOR ', ') AS roles
      FROM users u
               LEFT JOIN departments d ON u.department_id = d.department_id
               LEFT JOIN accounts a ON u.account_id = a.account_id
               LEFT JOIN users_roles ur ON u.user_id = ur.user_id
               LEFT JOIN roles r ON ur.role_id = r.role_id
      WHERE u.department_id = ?
      GROUP BY u.user_id
      ORDER BY u.user_id ASC
      LIMIT ? OFFSET ?
    `,
      [deptId, limit, offset],
    );

    const [[{ total }]] = await this.pool.query(
      `SELECT COUNT(*) AS total FROM users WHERE department_id = ?`,
      [deptId],
    );

    return {
      total,
      limit,
      offset,
      users: rows.map((user) => ({
        user_id: user.user_id,
        department_id: user.department_id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        phone_num: user.phone_num,
        private_mail: user.private_mail,
        address: user.address,
        marital_status: user.marital_status,
        employment_type: user.employment_type,
        created_at: user.created_at,
        department_name: user.department,
        roles: user.roles ? user.roles.split(", ") : [],
      })),
      meta: getPagingMeta({ page, limit, total }),
    };
  }

  /**
   * Counts new users in the current month
   * @returns {Promise<number>} Number of new users in current month
   */
  async countNewUsersThisMonth() {
    const [rows] = await this.pool.query(`
      SELECT COUNT(*) AS count
      FROM users
      WHERE YEAR(created_at) = YEAR(CURDATE())
        AND MONTH(created_at) = MONTH(CURDATE())
    `);

    return Number(rows[0].count);
  }

  /**
   * Counts new users in the current month for a specific department
   * @param {number} departmentId - Department ID
   * @returns {Promise<number>} Number of new users in the department this month
   */
  async countNewUsersThisMonthByDepartment(departmentId) {
    const [rows] = await this.pool.query(
      `
      SELECT COUNT(*) AS count
      FROM users
      WHERE YEAR(created_at) = YEAR(CURDATE())
        AND MONTH(created_at) = MONTH(CURDATE())
        AND department_id = ?
    `,
      [departmentId],
    );

    return Number(rows[0].count);
  }

  /**
   * Updates the department for a given user
   * @param {number} userId
   * @param {number|null} departmentId - null to unassign
   * @returns {Promise<boolean>}
   */
  async updateUserDepartment(userId, departmentId) {
    const [result] = await this.pool.query(
      `UPDATE users SET department_id = ? WHERE user_id = ?`,
      [departmentId ?? null, userId],
    );
    return result.affectedRows > 0;
  }
}

export default UserRepository;
