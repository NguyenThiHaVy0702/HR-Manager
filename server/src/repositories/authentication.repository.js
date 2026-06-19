import BaseRepository from "./base.repository.js";

/**
 * Repository for authentication-related database operations
 * @extends BaseRepository
 */
class AuthenticationRepository extends BaseRepository {
  constructor() {
    super("accounts");
  }

  /**
   * Retrieves a user by email with their associated roles
   * @param {string} email - User's email address
   * @returns {Promise<Object|null>} User object with roles or null if not found
   */
  async getUserByEmail(email) {
    console.log(email)
    const [rows] = await this.pool.query(
      `
      SELECT
        u.user_id,
        a.account_id,
        a.email,
        a.password AS password_hash,
        a.is_active,
        u.name,
        GROUP_CONCAT(r.role_name) AS roles
      FROM accounts a
      LEFT JOIN users u ON a.account_id = u.account_id
      LEFT JOIN users_roles ur ON u.user_id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.role_id
      WHERE a.email = ?
      GROUP BY u.user_id, a.account_id
      `,
      [email],
    );

    console.log(rows);
    return rows[0] || null;
  }

  /**
   * Creates account with verification token
   * @param {string} email - User's email
   * @param {string} passwordHash - Hashed password
   * @param {string} token - Verification token
   * @param {Date} expires - Token expiration date
   * @param connection
   * @returns {Promise<number>} Inserted account ID
   */
  async createAccountWithVerification(
    email,
    passwordHash,
    token,
    expires,
    connection = null,
  ) {
    const queryFn = connection
      ? connection.query.bind(connection)
      : this.pool.query.bind(this.pool);
    const [result] = await queryFn(
      `
      INSERT INTO accounts
        (email, password, verification_token, verification_expire)
      VALUES (?, ?, ?, ?)
      `,
      [email, passwordHash, token, expires],
    );
    return result.insertId;
  }

  /**
   * Assigns a role to a user
   * @param {number} userId - User's ID
   * @param {string} roleName - Name of the role to assign
   * @returns {Promise<boolean>} True if role was assigned successfully, false otherwise
   */
  async assignRole(userId, roleName) {
    const [[role]] = await this.pool.query(
      `
      SELECT role_id
      FROM roles
      WHERE role_name = ?
      LIMIT 1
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
   * Retrieves an account by verification token
   * @param {string} token - Verification token
   * @returns {Promise<Object|null>} Account object with verification info or null if not found
   */
  async getUserByVerificationToken(token) {
    const [rows] = await this.pool.query(
      `
      SELECT a.account_id, a.verification_expire
      FROM accounts a
      WHERE a.verification_token = ?
      `,
      [token],
    );

    return rows[0] || null;
  }

  /**
   *
   * @param token
   * @returns {Promise<*|null>}
   */
  async getUserByResetPasswordToken(token) {
    const [rows] = await this.pool.query(
      "SELECT a.account_id, a.email, a.reset_password_expired_at FROM accounts a WHERE reset_password_token = ?", [token]
    )
    return rows[0] || null;
  }

  /**
   * Activates a user account and clears verification token
   * @param {number} accountId - Account's ID
   * @returns {Promise<boolean>} True if activation was successful
   */
  async activateAccount(accountId) {
    console.log(accountId);
    const [result] = await this.pool.query(
      `
      UPDATE accounts
      SET
        is_active = 1,
        verification_token = NULL,
        verification_expire = NULL
      WHERE account_id = ?
      `,
      [accountId],
    );

    return result.affectedRows > 0;
  }

  /**
   * Retrieves the live active status for a user via their account
   * @param {number} userId - User's ID
   * @returns {Promise<number|null>} is_active value (1 active, 0 deactivated) or null if not found
   */
  async getActiveStatusByUserId(userId) {
    const [rows] = await this.pool.query(
      `
      SELECT a.is_active
      FROM users u
      JOIN accounts a ON u.account_id = a.account_id
      WHERE u.user_id = ?
      `,
      [userId],
    );

    return rows.length > 0 ? rows[0].is_active : null;
  }

  /**
   * Retrieves the password hash for a user via their account
   * @param {number} userId - User's ID
   * @returns {Promise<string|null>} Password hash or null if user not found
   */
  async getPasswordHashByUserId(userId) {
    const [rows] = await this.pool.query(
      `
      SELECT a.password AS password_hash
      FROM users u
      JOIN accounts a ON u.account_id = a.account_id
      WHERE u.user_id = ?
      `,
      [userId],
    );

    return rows.length > 0 ? rows[0].password_hash : null;
  }

  /**
   * Updates the password for a user's account
   * @param {number} userId - User's ID
   * @param {string} newPasswordHash - New hashed password
   * @returns {Promise<boolean>} True if password was updated successfully
   */
  async updatePasswordByUserId(userId, newPasswordHash) {
    const [result] = await this.pool.query(
      `
      UPDATE accounts a
      JOIN users u ON a.account_id = u.account_id
      SET a.password = ?,
          a.updated_at = NOW()
      WHERE u.user_id = ?
      `,
      [newPasswordHash, userId],
    );

    return result.affectedRows > 0;
  }
}

export default AuthenticationRepository;
