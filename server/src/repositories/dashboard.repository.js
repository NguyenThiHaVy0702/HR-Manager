import { getPool } from "../config/db.config.js";

/**
 * Repository for dashboard-related database operations
 * Handles all SQL queries for dashboard data aggregation
 */
class DashboardRepository {
  constructor() {
    this.pool = getPool();
  }

  // ─── Company/Admin Queries ─────────────────────────────────────────────────

  /**
   * Gets total employee count for the company
   * @returns {Promise<number>} Total number of employees
   */
  async getTotalEmployees() {
    const [[{ count }]] = await this.pool.query(
      "SELECT COUNT(*) AS count FROM users"
    );
    return count;
  }

  /**
   * Gets company-level leave request statistics
   * @returns {Promise<{pending: number, approved: number}>} Pending and approved leave counts
   */
  async getCompanyLeaveStats() {
    const [[{ pL, aL }]] = await this.pool.query(`
      SELECT
        SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pL,
        SUM(CASE WHEN status = 'APPROVED' AND YEAR(start_date) = YEAR(CURDATE()) AND MONTH(start_date) = MONTH(CURDATE()) THEN 1 ELSE 0 END) AS aL
      FROM leaves
    `);
    return { pending: pL || 0, approved: aL || 0 };
  }

  /**
   * Gets today's attendance count for the company
   * @returns {Promise<number>} Number of employees who checked in today
   */
  async getTodayAttendanceCount() {
    const [[{ todayPresent }]] = await this.pool.query(
      `SELECT COUNT(DISTINCT user_id) AS todayPresent FROM attendance WHERE date = ? AND check_in IS NOT NULL`,
      [new Date().toISOString().split("T")[0]]
    );
    return todayPresent;
  }

  /**
   * Gets total job applicants count for the company
   * @returns {Promise<number>} Total number of applicants
   */
  async getTotalJobApplicants() {
    const [[{ totalApplicants }]] = await this.pool.query(
      "SELECT COUNT(*) AS totalApplicants FROM recruitment_applicants"
    );
    return totalApplicants;
  }

  /**
   * Gets employment status distribution for the company
   * @returns {Promise<{fullTime: number, partTime: number, freelance: number, internship: number}>}
   */
  async getCompanyEmploymentStatus() {
    const [statusRows] = await this.pool.query(
      "SELECT employment_type, COUNT(*) AS count FROM users GROUP BY employment_type"
    );
    const employmentStatus = { fullTime: 0, partTime: 0, freelance: 0, internship: 0 };
    statusRows.forEach(row => {
      const type = row.employment_type?.toLowerCase().replace("-", "");
      if (type === "fulltime") employmentStatus.fullTime = row.count;
      else if (type === "parttime") employmentStatus.partTime = row.count;
      else if (type === "freelance") employmentStatus.freelance = row.count;
      else if (type === "internship") employmentStatus.internship = row.count;
    });
    return employmentStatus;
  }

  // ─── Department/Manager Queries ─────────────────────────────────────────

  /**
   * Gets total employee count for a department
   * @param {number} deptId - Department ID
   * @returns {Promise<number>} Total number of employees in department
   */
  async getTotalEmployeesByDepartment(deptId) {
    const [[{ count }]] = await this.pool.query(
      "SELECT COUNT(*) AS count FROM users WHERE department_id = ?",
      [deptId]
    );
    return count;
  }

  /**
   * Gets department-level leave request statistics
   * @param {number} deptId - Department ID
   * @returns {Promise<{pending: number, approved: number}>}
   */
  async getDepartmentLeaveStats(deptId) {
    const [[{ pL, aL }]] = await this.pool.query(`
      SELECT
        SUM(CASE WHEN l.status = 'PENDING' THEN 1 ELSE 0 END) AS pL,
        SUM(CASE WHEN l.status = 'APPROVED' AND YEAR(l.start_date) = YEAR(CURDATE()) AND MONTH(l.start_date) = MONTH(CURDATE()) THEN 1 ELSE 0 END) AS aL
      FROM leaves l
      JOIN users u ON l.worker_id = u.user_id
      WHERE u.department_id = ?`,
      [deptId]
    );
    return { pending: pL || 0, approved: aL || 0 };
  }

  /**
   * Gets today's attendance count for a department
   * @param {number} deptId - Department ID
   * @returns {Promise<number>} Number of department members who checked in today
   */
  async getTodayAttendanceCountByDepartment(deptId) {
    const today = new Date().toISOString().split("T")[0];
    const [[{ todayPresent }]] = await this.pool.query(
      `SELECT COUNT(DISTINCT a.user_id) AS todayPresent 
       FROM attendance a
       JOIN users u ON a.user_id = u.user_id
       WHERE a.date = ? AND a.check_in IS NOT NULL AND u.department_id = ?`,
      [today, deptId]
    );
    return todayPresent;
  }

  /**
   * Gets job applicants count for a department
   * @param {number} deptId - Department ID
   * @returns {Promise<number>} Number of applicants for department jobs
   */
  async getJobApplicantsByDepartment(deptId) {
    const [[{ deptApplicants }]] = await this.pool.query(
      `SELECT COUNT(*) AS deptApplicants 
       FROM recruitment_applicants a
       JOIN recruitment_jobs j ON a.job_id = j.job_id
       WHERE j.department_id = ?`,
      [deptId]
    );
    return deptApplicants || 0;
  }

  /**
   * Gets employment status distribution for a department
   * @param {number} deptId - Department ID
   * @returns {Promise<{fullTime: number, partTime: number, freelance: number, internship: number}>}
   */
  async getDepartmentEmploymentStatus(deptId) {
    const [statusRows] = await this.pool.query(
      "SELECT employment_type, COUNT(*) AS count FROM users WHERE department_id = ? GROUP BY employment_type",
      [deptId]
    );
    const employmentStatus = { fullTime: 0, partTime: 0, freelance: 0, internship: 0 };
    statusRows.forEach(row => {
      const type = row.employment_type?.toLowerCase().replace("-", "");
      if (type === "fulltime") employmentStatus.fullTime = row.count;
      else if (type === "parttime") employmentStatus.partTime = row.count;
      else if (type === "freelance") employmentStatus.freelance = row.count;
      else if (type === "internship") employmentStatus.internship = row.count;
    });
    return employmentStatus;
  }

  // ─── Employee/Personal Queries ───────────────────────────────────────────

  /**
   * Gets leave statistics for a specific employee
   * @param {number} userId - User ID
   * @returns {Promise<{pending: number, approved: number}>}
   */
  async getEmployeeLeaveStats(userId) {
    const [[{ pL, aL }]] = await this.pool.query(`
      SELECT
        SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pL,
        SUM(CASE WHEN status = 'APPROVED' AND YEAR(start_date) = YEAR(CURDATE()) AND MONTH(start_date) = MONTH(CURDATE()) THEN 1 ELSE 0 END) AS aL
      FROM leaves WHERE worker_id = ?`,
      [userId]
    );
    return { pending: pL || 0, approved: aL || 0 };
  }

  /**
   * Gets pending personal tasks count
   * @param {number} userId - User ID
   * @returns {Promise<number>} Number of pending personal tasks
   */
  async getPendingPersonalTasks(userId) {
    const [[{ taskCount }]] = await this.pool.query(
      "SELECT COUNT(*) AS taskCount FROM calendar_events WHERE (assigned_to = ? OR created_by = ?) AND category = 'Personal' AND is_completed = 0",
      [userId, userId]
    );
    return Number(taskCount) || 0;
  }

  /**
   * Gets personal task progress statistics
   * @param {number} userId - User ID
   * @returns {Promise<{completed: number, total: number}>}
   */
  async getPersonalTaskProgress(userId) {
    const [[{ completedTasks, totalTasks }]] = await this.pool.query(
      "SELECT SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) as completedTasks, COUNT(*) as totalTasks FROM calendar_events WHERE (assigned_to = ? OR created_by = ?) AND category = 'Personal'",
      [userId, userId]
    );
    return {
      completed: Number(completedTasks) || 0,
      total: Number(totalTasks) || 0
    };
  }

  // ─── Shared Queries ────────────────────────────────────────────────────────

  /**
   * Gets today's schedules
   * @param {number} userId - User ID
   * @param {number|null} deptId - Department ID
   * @returns {Promise<Array>} Array of schedule events
   */
  async getTodaySchedules(userId, deptId) {
    const [schedules] = await this.pool.query(
      `SELECT DISTINCT ce.event_id AS id, ce.title, ce.category, ce.start_time, ce.end_time
       FROM calendar_events ce
       WHERE DATE(ce.start_time) = CURDATE()
       AND (
         -- Rule 1: Creator always sees
         ce.created_by = ?
         
         -- Rule 2: Assigned users see the event
         OR (JSON_CONTAINS(ce.assigned_to, ?))

         -- Rule 3: If NO one is assigned, follow general visibility rules
         OR (
           (ce.assigned_to IS NULL OR JSON_LENGTH(ce.assigned_to) = 0)
           AND (
             ce.type = 'company'
             OR (ce.type = 'department' AND ce.department_id = ?)
           )
         )
       )
       ORDER BY ce.start_time ASC LIMIT 2`,
      [userId, String(userId), deptId]
    );
    return schedules;
  }

  /**
   * Gets today's attendance list
   * @param {string} today - Today's date string
   * @param {string|null} scope - 'company', 'department', or null for personal
   * @param {number|null} deptId - Department ID (for department scope)
   * @param {number|null} userId - User ID (for personal scope)
   * @returns {Promise<Array>} Array of attendance records
   */
  async getAttendanceList(today, scope, deptId = null, userId = null) {
    let query, params;
    
    if (scope === "company") {
      query = `
        SELECT u.user_id, u.name, d.name AS department_name, a.check_in, a.check_out, a.status
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.department_id
        LEFT JOIN attendance a ON u.user_id = a.user_id AND a.date = ?
        ORDER BY a.check_in DESC LIMIT 10`;
      params = [today];
    } else if (scope === "department") {
      query = `
        SELECT u.user_id, u.name, d.name AS department_name, a.check_in, a.check_out, a.status
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.department_id
        LEFT JOIN attendance a ON u.user_id = a.user_id AND a.date = ?
        WHERE u.department_id = ?
        ORDER BY a.check_in DESC LIMIT 10`;
      params = [today, deptId];
    } else {
      query = `
        SELECT u.user_id, u.name, d.name AS department_name, a.check_in, a.check_out, a.status
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.department_id
        LEFT JOIN attendance a ON u.user_id = a.user_id AND a.date = ?
        WHERE u.user_id = ?
        ORDER BY a.check_in DESC LIMIT 10`;
      params = [today, userId];
    }

    const [attendanceList] = await this.pool.query(query, params);
    return attendanceList;
  }

  /**
   * Gets personal tasks for a user
   * @param {number} userId - User ID
   * @returns {Promise<Array>} Array of personal tasks
   */
  async getPersonalTasks(userId) {
    const [tasks] = await this.pool.query(
      `SELECT event_id AS id, title, is_completed AS status, start_time AS due_date
       FROM calendar_events
       WHERE assigned_to = ? AND category = 'Personal'
       ORDER BY start_time ASC LIMIT 3`,
      [userId]
    );
    return tasks;
  }

/**
   * Gets attendance report heat map for the current week
   * @param {number} totalRef - Reference total (employee count)
   * @param {number|null} deptId - Department ID (optional)
   * @param {number|null} userId - User ID (optional, for personal)
   * @returns {Promise<Array>} Array of daily attendance rates
   */
  async getAttendanceReport(totalRef, deptId = null, userId = null) {
    return await Promise.all(
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(async (weekday, i) => {
        const now = new Date();
        let day = now.getDay();
        if (day === 0) day = 7;
        const monday = new Date(now);
        monday.setDate(now.getDate() - (day - 1));
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const dateStr = d.toISOString().split("T")[0];

        let query = `SELECT COUNT(DISTINCT a.user_id) AS presentCount FROM attendance a JOIN users u ON a.user_id = u.user_id WHERE a.date = ? AND a.check_in IS NOT NULL`;
        const params = [dateStr];

        if (deptId) { query += " AND u.department_id = ?"; params.push(deptId); }
        if (userId) { query += " AND u.user_id = ?"; params.push(userId); }

        const [[{ presentCount }]] = await this.pool.query(query, params);
        const rate = totalRef > 0 ? Math.round((presentCount / totalRef) * 100) : 0;

        return { day: weekday.substring(0, 3), present: rate, date: dateStr };
      })
    );
  }

  /**
   * Gets attendance report heat map for the previous week
   * @param {number} totalRef - Reference total (employee count)
   * @param {number|null} deptId - Department ID (optional)
   * @param {number|null} userId - User ID (optional, for personal)
   * @returns {Promise<Array>} Array of daily attendance rates
   */
  async getAttendanceReportPreviousWeek(totalRef, deptId = null, userId = null) {
    const now = new Date();
    let day = now.getDay();
    if (day === 0) day = 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - (day - 1));
    // Previous week's Monday is 7 days before current week's Monday
    const prevMonday = new Date(monday);
    prevMonday.setDate(monday.getDate() - 7);

    return await Promise.all(
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(async (weekday, i) => {
        const d = new Date(prevMonday);
        d.setDate(prevMonday.getDate() + i);
        const dateStr = d.toISOString().split("T")[0];

        let query = `SELECT COUNT(DISTINCT a.user_id) AS presentCount FROM attendance a JOIN users u ON a.user_id = u.user_id WHERE a.date = ? AND a.check_in IS NOT NULL`;
        const params = [dateStr];

        if (deptId) { query += " AND u.department_id = ?"; params.push(deptId); }
        if (userId) { query += " AND u.user_id = ?"; params.push(userId); }

        const [[{ presentCount }]] = await this.pool.query(query, params);
        const rate = totalRef > 0 ? Math.round((presentCount / totalRef) * 100) : 0;

        return { day: weekday.substring(0, 3), present: rate, date: dateStr };
      })
    );
  }
}

export default DashboardRepository;
