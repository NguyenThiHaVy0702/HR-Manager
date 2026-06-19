import BaseRepository from "./base.repository.js";

/**
 * Repository for task-related database operations
 * @extends BaseRepository
 */
class TaskRepository extends BaseRepository {
  constructor() {
    super("tasks");
  }

  /**
   * Gets user's task completion rate (% COMPLETED tasks assigned_to user) in date range
   * @param {number} userId - User ID
   * @param {string} startDate - YYYY-MM-DD
   * @param {string} endDate - YYYY-MM-DD
   * @returns {Promise<number>} Completion rate (0-100)
   */
  async getUserTaskCompletionRate(userId, startDate, endDate) {
    const [[{ total }]] = await this.pool.query(
      `SELECT COUNT(*) AS total FROM ${this.tableName} 
       WHERE assigned_to = ? AND created_at BETWEEN ? AND ?`,
      [userId, startDate, endDate],
    );

    const [[{ completed }]] = await this.pool.query(
      `SELECT COUNT(*) AS completed FROM ${this.tableName} 
       WHERE assigned_to = ? AND status = 'COMPLETED' AND created_at BETWEEN ? AND ?`,
      [userId, startDate, endDate],
    );

    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }

  /**
   * Gets average task quality score for user in date range
   * @param {number} userId - User ID
   * @param {string} startDate - YYYY-MM-DD
   * @param {string} endDate - YYYY-MM-DD
   * @returns {Promise<number>} Avg quality (0-100) or 0
   */
  async getUserAvgQuality(userId, startDate, endDate) {
    const [[{ avg }]] = await this.pool.query(
      `SELECT AVG(tp.quality) AS avg FROM task_progress tp
       JOIN ${this.tableName} t ON tp.task_id = t.task_id
       WHERE t.assigned_to = ? AND t.created_at BETWEEN ? AND ?`,
      [userId, startDate, endDate],
    );
    return avg || 0;
  }

  /**
   * Gets count of remaining tasks (PENDING or IN_PROGRESS) assigned to a user
   * @param {number} userId - User ID
   * @returns {Promise<number>} Count of remaining tasks
   */
  async getRemainTask(userId) {
    const [[{ count }]] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM ${this.tableName} 
       WHERE assigned_to = ? AND status IN ('PENDING', 'IN_PROGRESS')`,
      [userId],
    );
    return count || 0;
  }

  async getTaskCompletionScore(userId, fromDate, toDate) {
    const [rows] = await this.pool.query(
      `
    SELECT 
      (
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(*), 0)
      ) * 100 AS task_score
    FROM ${this.tableName}
    WHERE assigned_to = ?
      AND created_at BETWEEN ? AND ?
  `,
      [userId, fromDate, toDate],
    );

    return rows[0]?.task_score || 0;
  }

  /**
   * Gets task completion rate history grouped by week or day
   * @param {number} userId - User ID
   * @param {string} fromDate - YYYY-MM-DD start date
   * @param {string} toDate - YYYY-MM-DD end date
   * @param {'week'|'day'} groupBy - Grouping interval (default: 'week')
   * @returns {Promise<Array<{date: string, total: number, completed: number, rate: number}>>} Weekly/daily completion history
   */
  async getTaskCompletionHistory(userId, fromDate, toDate, groupBy = "week") {
    const groupExpr =
      groupBy === "week"
        ? `YEARWEEK(created_at, 1)`
        : `DATE_FORMAT(created_at, '%Y-%m-%d')`;

    const [rows] = await this.pool.query(
      `
    SELECT
      MIN(DATE(created_at)) AS date,
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed,
      ROUND(
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(*), 0) * 100
      ) AS rate
    FROM ${this.tableName}
    WHERE assigned_to = ?
      AND created_at BETWEEN ? AND ?
    GROUP BY ${groupExpr}
    ORDER BY ${groupExpr} ASC
    `,
      [userId, fromDate, toDate],
    );

    return rows;
  }
}

export default TaskRepository;
