import BaseRepository from "./base.repository.js";
import { getCursorQuery, getCursorMeta } from "../utils/pagination.utils.js";

/**
 * Repository for leave request database operations.
 * Extends BaseRepository targeting the `leaves` table.
 */
class LeaveRepository extends BaseRepository {
  constructor() {
    super("leaves");
  }

  /**
   * List leave requests with pagination.
   * @param {Object} query           - Parsed query params (limit, cursor, sortBy, sortOrder)
   * @param {number|null} workerId   - If provided, scope results to this worker only
   * @param {number|null} departmentId - If provided, scope results to this department
   */
  async getLeaveList(query, workerId = null, departmentId = null) {
    const limit = parseInt(query.limit) || 20;

    const { column, order, whereClause, params } = getCursorQuery(
      query,
      ["leave_id", "created_at"],
      "created_at"
    );

    // Inject extra filter clauses
    let extraWhere = "1=1";
    const extraParams = [];

    if (workerId) {
      extraWhere += " AND p.worker_id = ?";
      extraParams.push(workerId);
    }

    if (departmentId) {
      extraWhere += " AND u.department_id = ?";
      extraParams.push(departmentId);
    }

    // Merge cursor WHERE with our extra clauses
    const finalWhere = whereClause
      ? `${whereClause} AND ${extraWhere}`
      : `WHERE ${extraWhere}`;

    const [rows] = await this.pool.query(
      `
      SELECT
        p.leave_id, p.worker_id,
        u.name AS worker_name,
        d.name AS department_name,
        p.reason, p.leave_type, p.start_date, p.end_date,
        (DATEDIFF(COALESCE(p.end_date, p.start_date), p.start_date) + 1) AS leave_days,
        p.status,
        p.approve_by,
        a.name AS approver_name,
        p.created_at, p.updated_at,
        (SELECT GROUP_CONCAT(r.role_name) FROM users_roles ur JOIN roles r ON ur.role_id = r.role_id WHERE ur.user_id = p.worker_id) AS worker_roles
      FROM leaves p
      JOIN users u ON p.worker_id = u.user_id
      LEFT JOIN departments d ON u.department_id = d.department_id
      LEFT JOIN users a ON p.approve_by = a.user_id
      ${finalWhere}
      ORDER BY p.${column} ${order}
      LIMIT ?
      `,
      [...params, ...extraParams, limit + 1]
    );

    // Count query scoped to worker/dept if needed
    let countSql = `SELECT COUNT(*) AS total FROM leaves p JOIN users u ON p.worker_id = u.user_id WHERE 1=1`;
    const countParams = [];
    if (workerId) {
      countSql += " AND p.worker_id = ?";
      countParams.push(workerId);
    }
    if (departmentId) {
      countSql += " AND u.department_id = ?";
      countParams.push(departmentId);
    }
    const [[{ total }]] = await this.pool.query(countSql, countParams);

    return getCursorMeta(rows, limit, column, total);
  }

  /**
   * Dynamically update allowed leave fields.
   * Only ADMIN may change status; other callers should not pass status.
   */
  async updateLeave(leaveId, updateData) {
    const allowedFields = [
      "reason",
      "leave_type",
      "start_date",
      "end_date",
      "status",
      "approve_by",
    ];

    const fields = [];
    const values = [];

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(updateData[field]);
      }
    });

    if (fields.length === 0) return false;

    values.push(leaveId);

    const [result] = await this.pool.query(
      `UPDATE leaves SET ${fields.join(", ")}, updated_at = NOW()
       WHERE leave_id = ?`,
      values
    );

    return result.affectedRows > 0;
  }

  /**
   * Delete a leave request.
   * The caller is responsible for verifying ownership before calling this.
   */
  async deleteLeave(leaveId) {
    const [result] = await this.pool.query(
      `DELETE FROM leaves WHERE leave_id = ?`,
      [leaveId]
    );
    return result.affectedRows > 0;
  }

  /**
   * Find a single leave request by ID.
   * Mirrors the column shape of getLeaveList so callers get consistent data.
   */
  async findLeaveById(leaveId) {
    const [rows] = await this.pool.query(
      `
      SELECT
        p.leave_id, p.worker_id,
        u.name       AS worker_name,
        u.department_id AS worker_department_id,
        d.name       AS department_name,
        p.reason, p.leave_type, p.start_date, p.end_date,
        (DATEDIFF(COALESCE(p.end_date, p.start_date), p.start_date) + 1) AS leave_days,
        p.status,
        p.approve_by,
        a.name       AS approver_name,
        p.created_at, p.updated_at,
        (SELECT GROUP_CONCAT(r.role_name)
           FROM users_roles ur
           JOIN roles r ON ur.role_id = r.role_id
          WHERE ur.user_id = p.worker_id) AS worker_roles
      FROM leaves p
      JOIN  users u ON p.worker_id = u.user_id
      LEFT JOIN departments d ON u.department_id = d.department_id
      LEFT JOIN users      a ON p.approve_by    = a.user_id
      WHERE p.leave_id = ?
      `,
      [leaveId]
    );
    return rows[0] || null;
  }
  /**
   * Check if a worker has any existing PENDING or APPROVED leaves
   * that overlap with a given date range.
   */
  async findOverlappingLeave(workerId, startDate, endDate) {
    const [rows] = await this.pool.query(
      `SELECT leave_id FROM leaves
       WHERE worker_id = ?
         AND status IN ('PENDING', 'APPROVED')
         AND (
           (start_date <= ? AND end_date >= ?) -- New range inside existing
           OR (start_date >= ? AND start_date <= ?) -- Existing start inside new
           OR (end_date >= ? AND end_date <= ?) -- Existing end inside new
         )`,
      [workerId, startDate, startDate, startDate, endDate, startDate, endDate]
    );
    return rows[0] || null;
  }
}

export default LeaveRepository;
