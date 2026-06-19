import BaseRepository from "./base.repository.js";

/**
 * Repository for leave balance-related database operations
 * @extends BaseRepository
 */
class LeaveBalanceRepository extends BaseRepository {
  constructor() {
    super("leave_balance");
  }

  /**
   * Computes used leave days from APPROVED leaves (inclusive date range),
   * scoped to a specific year.
   */
  async getUsedDaysFromLeaves(userId, year) {
    const [rows] = await this.pool.query(
      `
        SELECT
          COALESCE(
            SUM(DATEDIFF(COALESCE(l.end_date, l.start_date), l.start_date) + 1),
            0
          ) AS used_days
        FROM leaves l
        WHERE l.worker_id = ?
          AND l.status = 'APPROVED'
          AND YEAR(l.start_date) = ?
      `,
      [userId, year],
    );

    return rows.length > 0 ? Number(rows[0].used_days || 0) : 0;
  }

  /**
   * Gets the remaining available leave days for a user (current year)
   * @param {number} userId - User ID
   * @returns {Promise<number>} Available days (0 if no record)
   */
  async getLeaveRemain(userId) {
    const currentYear = new Date().getFullYear();
    const [rows] = await this.pool.query(
      `SELECT total_days
       FROM ${this.tableName}
       WHERE user_id = ? AND year = ?`,
      [userId, currentYear],
    );

    const total = rows.length > 0 ? Number(rows[0].total_days || 0) : 0;
    if (!total) return 0;

    const used = await this.getUsedDaysFromLeaves(userId, currentYear);
    return Math.max(total - used, 0);
  }

  /**
   * Gets the full leave balance record for a user (current year)
   * @param {number} userId - User ID
   * @returns {Promise<Object|null>} Balance record
   */
  async getFullBalance(userId) {
    const currentYear = new Date().getFullYear();
    const [rows] = await this.pool.query(
      `SELECT total_days, year
       FROM ${this.tableName}
       WHERE user_id = ? AND year = ?`,
      [userId, currentYear],
    );

    if (rows.length === 0) return null;

    const total = Number(rows[0].total_days || 0);
    const used = await this.getUsedDaysFromLeaves(userId, currentYear);
    const available = Math.max(total - used, 0);

    return {
      total_days: total,
      used_days: used,
      available_days: available,
      year: currentYear,
    };
  }

  /**
   * Deducts leave days by incrementing used_days
   * @param {number} userId - User ID
   * @param {number} days   - Number of days to deduct
   * @returns {Promise<boolean>}
   */
  async deductBalance(userId, days) {
    const [result] = await this.pool.query(
      `UPDATE ${this.tableName}
       SET used_days = used_days + ?
       WHERE user_id = ? AND year = YEAR(CURDATE())`,
      [days, userId]
    );
    return result.affectedRows > 0;
  }
}

export default LeaveBalanceRepository;
