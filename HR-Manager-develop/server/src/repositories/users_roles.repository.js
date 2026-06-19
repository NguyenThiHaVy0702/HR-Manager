import BaseRepository from "./base.repository.js";

class UsersRolesRepository extends BaseRepository {
  constructor() {
    super("users_roles");
  }

  async getUserRoleId(userId) {
    const [result] = await this.pool.query("SELECT * FROM users_roles WHERE user_id = ?", [userId]);
    return result[0];
  }

  async insertUserRole({ user_id, role_id }) {
    const [result] = await this.pool.query(
      "INSERT INTO users_roles (user_id, role_id) VALUES (?, ?)",
      [user_id, role_id],
    );
    return result.insertId;
  }

  /**
   * Replaces the role for a given user (single role only)
   * @param {number} userId
   * @param {number} roleId
   * @returns {Promise<boolean>}
   */
  async updateUserRole(userId, roleId) {
    const [result] = await this.pool.query(
      `UPDATE ${this.tableName} SET role_id = ? WHERE user_id = ?`,
      [roleId, userId],
    );

    // If no row existed yet, insert one instead
    if (result.affectedRows === 0) {
      const [insertResult] = await this.pool.query(
        `INSERT INTO ${this.tableName} (user_id, role_id) VALUES (?, ?)`,
        [userId, roleId],
      );
      return insertResult.affectedRows > 0;
    }

    return true;
  }
}

export default UsersRolesRepository;
