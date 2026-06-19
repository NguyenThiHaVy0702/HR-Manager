import BaseRepository from "./base.repository.js";
import { getPagingMeta } from "../utils/pagination.utils.js";
import { WORK_DAY_START, WORK_DAY_END } from "../config/attendance.config.js";

const ALLOWED_SORT_COLUMNS = [
  "date",
  "check_in",
  "check_out",
  "work_hours",
  "late_minutes",
  "status",
  "name",
];
const ALLOWED_STATUSES = ["PRESENT", "LATE", "ABSENT"];

/**
 * Repository for attendance-related database operations
 * @extends BaseRepository
 */
class AttendanceRepository extends BaseRepository {
  constructor() {
    super("attendance");
  }

  /**
   * Rolling check-in / check-out.
   * - First tap of the day inserts a row with check_in (and late_minutes/status).
   * - Subsequent taps overwrite check_out and recompute work_hours / early_minutes.
   *
   * Concurrency: relies on the unique (user_id, date) key. If a racing tap
   * tries to insert at the same instant, the second INSERT trips ER_DUP_ENTRY
   * and we fall through to the UPDATE branch, treating it as a check-out.
   *
   * @param {number} userId
   * @param {string} date YYYY-MM-DD
   * @param {string} time HH:MM:SS
   * @returns {Promise<{action:"CHECK_IN"|"CHECK_OUT", record:Object}>}
   */
  async punch(userId, date, time) {
    const existing = await this.findByUserDate(userId, date);

    if (!existing) {
      try {
        await this._insertCheckIn(userId, date, time);
        const record = await this.findByUserDate(userId, date);
        return { action: "CHECK_IN", record };
      } catch (err) {
        // Concurrent insert — fall through to the update branch.
        if (err && err.code !== "ER_DUP_ENTRY") {
          throw err;
        }
      }
    }

    await this._updateCheckOut(userId, date, time);
    const record = await this.findByUserDate(userId, date);
    return { action: "CHECK_OUT", record };
  }

  async _insertCheckIn(userId, date, time) {
    const checkInDateTime = new Date(`${date}T${time}`);
    const expectedStart = new Date(`${date}T${WORK_DAY_START}`);
    const lateMinutes =
      checkInDateTime > expectedStart
        ? Math.floor((checkInDateTime - expectedStart) / (1000 * 60))
        : 0;
    const status = lateMinutes > 0 ? "LATE" : "PRESENT";

    await this.pool.query(
      `INSERT INTO ${this.tableName} (user_id, date, check_in, late_minutes, status)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, date, time, lateMinutes, status],
    );
  }

  async _updateCheckOut(userId, date, time) {
    const existing = await this.findByUserDate(userId, date);
    if (!existing || !existing.check_in) {
      // Defensive — shouldn't happen because punch() only calls this after an insert/find.
      throw new Error("Cannot check out without a check_in record");
    }

    const checkInDateTime = new Date(`${date}T${existing.check_in}`);
    const checkOutDateTime = new Date(`${date}T${time}`);
    const expectedEnd = new Date(`${date}T${WORK_DAY_END}`);

    const earlyMinutes =
      checkOutDateTime < expectedEnd
        ? Math.floor((expectedEnd - checkOutDateTime) / (1000 * 60))
        : 0;

    const workMs = checkOutDateTime - checkInDateTime;
    const workHours = Math.max(
      0,
      Math.round((workMs / (1000 * 60 * 60)) * 100) / 100,
    );

    await this.pool.query(
      `
        UPDATE ${this.tableName}
        SET check_out = ?, work_hours = ?, early_minutes = ?, updated_at = NOW()
        WHERE user_id = ? AND date = ?
      `,
      [time, workHours, earlyMinutes, userId, date],
    );
  }

  /**
   * Finds attendance record by user and date
   * @param {number} userId - User ID
   * @param {string} date - Date in YYYY-MM-DD format
   * @returns {Promise<Object|null>} Attendance record or null
   */
  async findByUserDate(userId, date) {
    const [rows] = await this.pool.query(
      `SELECT * FROM ${this.tableName} WHERE user_id = ? AND date = ?`,
      [userId, date],
    );
    return rows[0] || null;
  }

  /**
   * Gets paginated attendance records for a user in date range
   * @param {number} userId - User ID
   * @param {string} startDate - Start date YYYY-MM-DD
   * @param {string} endDate - End date YYYY-MM-DD
   * @param {number} limit - Page limit
   * @param {number} offset - Page offset
   * @returns {Promise<{total: number, records: Array}>} Paginated records
   */
  async getAttendanceByUser(
    userId,
    startDate,
    endDate,
    limit = 31,
    offset = 0,
  ) {
    const [rows] = await this.pool.query(
      `
      SELECT * FROM ${this.tableName}
      WHERE user_id = ? AND date BETWEEN ? AND ?
      ORDER BY date DESC
      LIMIT ? OFFSET ?
    `,
      [userId, startDate, endDate, limit, offset],
    );

    const [[{ total }]] = await this.pool.query(
      `
      SELECT COUNT(*) AS total FROM ${this.tableName}
      WHERE user_id = ? AND date BETWEEN ? AND ?
    `,
      [userId, startDate, endDate],
    );

    return { total, records: rows, limit, offset };
  }

  /**
   * Gets attendance summary stats for a user in date range
   * @param {number} userId - User ID
   * @param {string} startDate - Start date YYYY-MM-DD
   * @param {string} endDate - End date YYYY-MM-DD
   * @returns {Promise<Object>} Summary stats
   */
  async getAttendanceSummary(userId, startDate, endDate) {
    const [[summary]] = await this.pool.query(
      `
      SELECT
        COUNT(*) AS total_days,
        SUM(CASE WHEN status = 'PRESENT' THEN 1 ELSE 0 END) AS present_days,
        SUM(CASE WHEN status = 'LATE' THEN 1 ELSE 0 END) AS late_days,
        SUM(CASE WHEN status = 'ABSENT' THEN 1 ELSE 0 END) AS absent_days,
        SUM(CASE WHEN status = 'LEAVE' THEN 1 ELSE 0 END) AS leave_days,
        ROUND(AVG(GREATEST(work_hours, 0)), 2) AS avg_work_hours,
        SUM(late_minutes) AS total_late_minutes
      FROM ${this.tableName}
      WHERE user_id = ? AND date BETWEEN ? AND ?
    `,
      [userId, startDate, endDate],
    );

    return summary;
  }

  /**
   * Paginated attendance list with user + department joins.
   * Scope: if `departmentId` provided -> restrict to that department (manager scope).
   * Filters: date (single) or dateFrom/dateTo range, search (user name/email), status.
   */
  async listPaginated({
    page = 1,
    limit = 10,
    sortBy = "date",
    sortOrder = "desc",
    search = null,
    status = null,
    date = null,
    dateFrom = null,
    dateTo = null,
    departmentId = null,
  }) {
    const column = ALLOWED_SORT_COLUMNS.includes(sortBy) ? sortBy : "date";
    const order = String(sortOrder).toLowerCase() === "asc" ? "ASC" : "DESC";
    const qualifiedColumn = column === "name" ? `u.name` : `a.${column}`;

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, parseInt(limit, 10) || 10);
    const offset = (safePage - 1) * safeLimit;

    const whereParts = [];
    const params = [];

    if (departmentId) {
      whereParts.push("u.department_id = ?");
      params.push(departmentId);
    }
    if (date) {
      whereParts.push("a.date = ?");
      params.push(date);
    } else {
      if (dateFrom) {
        whereParts.push("a.date >= ?");
        params.push(dateFrom);
      }
      if (dateTo) {
        whereParts.push("a.date <= ?");
        params.push(dateTo);
      }
    }
    if (status && ALLOWED_STATUSES.includes(status)) {
      whereParts.push("a.status = ?");
      params.push(status);
    }
    if (search) {
      whereParts.push("(u.name LIKE ? OR acc.email LIKE ?)");
      const term = `%${search}%`;
      params.push(term, term);
    }

    const whereClause = whereParts.length
      ? `WHERE ${whereParts.join(" AND ")}`
      : "";

    const [rows] = await this.pool.query(
      `
        SELECT a.attendance_id,
               a.user_id,
               a.date,
               a.check_in,
               a.check_out,
               a.work_hours,
               a.late_minutes,
               a.early_minutes,
               a.status,
               a.note,
               u.name,
               u.avatar,
               u.department_id,
               d.name  AS department_name,
               (
                 SELECT GROUP_CONCAT(DISTINCT r.role_name ORDER BY r.role_name SEPARATOR ', ')
                 FROM users_roles ur
                 JOIN roles r ON r.role_id = ur.role_id
                 WHERE ur.user_id = u.user_id
               ) AS job_title,
               acc.email
        FROM ${this.tableName} a
          INNER JOIN users u ON u.user_id = a.user_id
          LEFT JOIN departments d ON d.department_id = u.department_id
          LEFT JOIN accounts acc ON acc.account_id = u.account_id
        ${whereClause}
        ORDER BY ${qualifiedColumn} ${order}, a.attendance_id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, safeLimit, offset],
    );

    const [[{ total }]] = await this.pool.query(
      `
        SELECT COUNT(*) AS total
        FROM ${this.tableName} a
          INNER JOIN users u ON u.user_id = a.user_id
          LEFT JOIN accounts acc ON acc.account_id = u.account_id
        ${whereClause}
      `,
      params,
    );

    return {
      records: rows,
      meta: getPagingMeta({ page: safePage, limit: safeLimit, total }),
    };
  }

  /**
   * Summary counts (present/late/absent/avg hours) with same scope filters.
   */
  async getScopedSummary({
    departmentId = null,
    date = null,
    dateFrom = null,
    dateTo = null,
  }) {
    const whereParts = [];
    const params = [];
    if (departmentId) {
      whereParts.push("u.department_id = ?");
      params.push(departmentId);
    }
    if (date) {
      whereParts.push("a.date = ?");
      params.push(date);
    } else {
      if (dateFrom) {
        whereParts.push("a.date >= ?");
        params.push(dateFrom);
      }
      if (dateTo) {
        whereParts.push("a.date <= ?");
        params.push(dateTo);
      }
    }
    const whereClause = whereParts.length
      ? `WHERE ${whereParts.join(" AND ")}`
      : "";

    const [[summary]] = await this.pool.query(
      `
        SELECT
          COUNT(*) AS total_records,
          SUM(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END) AS present_days,
          SUM(CASE WHEN a.status = 'LATE' THEN 1 ELSE 0 END) AS late_days,
          SUM(CASE WHEN a.status = 'ABSENT' THEN 1 ELSE 0 END) AS absent_days,
          ROUND(AVG(GREATEST(a.work_hours, 0)), 2) AS avg_work_hours,
          SUM(a.late_minutes) AS total_late_minutes
        FROM ${this.tableName} a
          INNER JOIN users u ON u.user_id = a.user_id
        ${whereClause}
      `,
      params,
    );

    return summary;
  }

  /**
   * Updates attendance status and note (admin use)
   * @param {number} userId - User ID
   * @param {string} date - Date YYYY-MM-DD
   * @param {string} status - Status: PRESENT/LATE/ABSENT/LEAVE
   * @param {string} [note] - Optional note
   * @returns {Promise<boolean>} Success flag
   */
  async updateStatus(userId, date, status, note = null) {
    const fields = ["status = ?"];
    const values = [status];

    if (note !== null) {
      fields.push("note = ?");
      values.push(note);
    }

    values.push(userId, date);

    const [result] = await this.pool.query(
      `
      UPDATE ${this.tableName}
      SET ${fields.join(", ")}, updated_at = NOW()
      WHERE user_id = ? AND date = ?
    `,
      values,
    );

    return result.affectedRows === 1;
  }

  /**
   * @param {number} userId - User ID
   * @param {number} fromDate - from date
   * @param {number} toDate - to date
   * @return {number} Attendance score
   */
  async getAttendanceScore(userId, fromDate, toDate) {
    const [rows] = await this.pool.query(
      `
    SELECT 
      (
        SUM(
          CASE 
            WHEN status = 'PRESENT' THEN 1
            WHEN status = 'LATE' THEN 0.8
            ELSE 0
          END
        ) / NULLIF(COUNT(*), 0)
      ) * 100 AS attendance_score
    FROM ${this.tableName}
    WHERE user_id = ?
      AND date BETWEEN ? AND ?
  `,
      [userId, fromDate, toDate],
    );

    return rows[0]?.attendance_score || 0;
  }
}

export default AttendanceRepository;
