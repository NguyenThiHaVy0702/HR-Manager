import BaseRepository from "./base.repository.js";

/**
 * Repository for Calendar and Scheduling operations
 * @extends BaseRepository
 */
class CalendarRepository extends BaseRepository {
  constructor() {
    super("calendar_events");
  }

  /**
   * Retrieves events visible to a specific user based on their role and department
   * @param {number} userId - The user's ID
   * @param {string} role - The user's role (e.g., 'ADMIN', 'MANAGER', 'EMPLOYEE')
   * @param {number} departmentId - The user's department ID
   * @returns {Promise<Array>} List of visible calendar events
   */
  async getEventsForUser(userId, role, departmentId) {
    const query = `
      SELECT DISTINCT ce.*, creator_r.role_name AS creator_role FROM calendar_events ce
      LEFT JOIN users_roles creator_ur ON ce.created_by = creator_ur.user_id
      LEFT JOIN roles creator_r ON creator_ur.role_id = creator_r.role_id
      WHERE 
        -- Rule 1: Creator always sees
        ce.created_by = ?
        
        -- Rule 2: Admins always see everything
        OR ? = 'ADMIN'

        -- Rule 3: Assigned users see the event
        OR (JSON_CONTAINS(ce.assigned_to, ?))

        -- Rule 4: If NO one is assigned, follow general visibility rules
        OR (
          (ce.assigned_to IS NULL OR JSON_LENGTH(ce.assigned_to) = 0)
          AND (
            ce.type = 'company'
            OR (ce.type = 'department' AND ce.department_id = ?)
          )
        )

      ORDER BY ce.start_time ASC
    `;

    const [rows] = await this.pool.query(query, [userId, role, String(userId), departmentId]);
    return rows;
  }

  /**
   * Create a new event and return the inserted ID
   * @param {Object} data - Event data
   * @returns {Promise<number>} Created event ID
   */
  async createOne(data) {
    const sanitized = { ...data };
    if (sanitized.assigned_to && Array.isArray(sanitized.assigned_to)) {
      sanitized.assigned_to = JSON.stringify(sanitized.assigned_to);
    }
    const result = await this.create(sanitized);
    return result.id;
  }

  /**
   * Find an event by its ID
   * @param {number} id - Event ID
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const [rows] = await this.pool.query(
      `SELECT ce.*, r.role_name AS creator_role 
       FROM calendar_events ce
       LEFT JOIN users_roles ur ON ce.created_by = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.role_id
       WHERE ce.event_id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  /**
   * Delete an event by ID
   * @param {number} id - Event ID
   * @returns {Promise<boolean>}
   */
  async deleteOne(id) {
    const [result] = await this.pool.query(
      `DELETE FROM calendar_events WHERE event_id = ?`,
      [id]
    );
    return result.affectedRows > 0;
  }

  /**
   * Update an event by ID
   * @param {number} id - Event ID
   * @param {Object} data - Data to update
   * @returns {Promise<boolean>}
   */
  async updateOne(id, data) {
    const fields = Object.keys(data);
    const values = Object.values(data).map((v) =>
      Array.isArray(v) ? JSON.stringify(v) : v,
    );
    const setClause = fields.map((field) => `${field} = ?`).join(", ");

    const [result] = await this.pool.query(
      `UPDATE calendar_events SET ${setClause}, updated_at = NOW() WHERE event_id = ?`,
      [...values, id],
    );

    return result.affectedRows > 0;
  }

  /**
   * Updates the completion status of a task
   * @param {number} eventId - The event/task ID
   * @param {number} userId - The user who is assigned the task
   * @param {boolean} isCompleted - The new status
   * @returns {Promise<boolean>}
   */
  async toggleTaskCompletion(eventId, userId, isCompleted) {
    const [result] = await this.pool.query(
      `UPDATE calendar_events SET is_completed = ?, updated_at = NOW() 
       WHERE event_id = ? AND JSON_CONTAINS(assigned_to, ?)`,
      [isCompleted, eventId, String(userId)]
    );
    return result.affectedRows > 0;
  }

  /**
   * Finds events that overlap with a given time range and are created by specific roles
   * @param {string} startTime - ISO/MySQL datetime string
   * @param {string} endTime - ISO/MySQL datetime string
   * @param {Array<string>} roles - Roles to check against
   * @returns {Promise<Array>} Overlapping events
   */
  async findOverlaps(startTime, endTime, roles) {
    if (!roles || roles.length === 0) return [];

    const query = `
      SELECT ce.* FROM calendar_events ce
      JOIN users u ON ce.created_by = u.user_id
      JOIN users_roles ur ON u.user_id = ur.user_id
      JOIN roles r ON ur.role_id = r.role_id
      WHERE r.role_name IN (?)
      AND (
        (ce.start_time <= ? AND ce.end_time > ?) OR
        (ce.start_time < ? AND ce.end_time >= ?) OR
        (ce.start_time >= ? AND ce.end_time <= ?)
      )
    `;

    const [rows] = await this.pool.query(query, [roles, startTime, startTime, endTime, endTime, startTime, endTime]);
    return rows;
  }

  async findCompanyOverlaps(startTime, endTime, excludeEventId = null) {
    const params = [endTime, startTime];
    let query = `
      SELECT ce.*
      FROM calendar_events ce
      WHERE ce.type = 'company'
        AND ce.start_time < ?
        AND ce.end_time > ?
    `;

    if (excludeEventId) {
      query += ` AND ce.event_id <> ?`;
      params.push(excludeEventId);
    }

    const [rows] = await this.pool.query(query, params);
    return rows;
  }

  async findDepartmentOverlaps(
    startTime,
    endTime,
    departmentId,
    excludeEventId = null,
  ) {
    if (!departmentId) return [];

    const params = [departmentId, endTime, startTime];
    let query = `
      SELECT ce.*
      FROM calendar_events ce
      WHERE ce.type = 'department'
        AND ce.department_id = ?
        AND ce.start_time < ?
        AND ce.end_time > ?
    `;

    if (excludeEventId) {
      query += ` AND ce.event_id <> ?`;
      params.push(excludeEventId);
    }

    const [rows] = await this.pool.query(query, params);
    return rows;
  }

  async findTaskOverlaps(startTime, endTime, assignedToArray, excludeEventId = null) {
    if (!assignedToArray || !Array.isArray(assignedToArray) || assignedToArray.length === 0) return [];

    const conditions = assignedToArray.map(() => `JSON_CONTAINS(ce.assigned_to, ?)`).join(' OR ');
    const params = [...assignedToArray.map(id => String(id)), endTime, startTime];
    let query = `
      SELECT ce.*
      FROM calendar_events ce
      WHERE ce.type = 'task'
        AND (${conditions})
        AND ce.start_time < ?
        AND ce.end_time > ?
    `;

    if (excludeEventId) {
      query += ` AND ce.event_id <> ?`;
      params.push(excludeEventId);
    }

    const [rows] = await this.pool.query(query, params);
    return rows;
  }

  async findCreatorRoleOverlaps(
    startTime,
    endTime,
    creatorRoles,
    excludeEventId = null,
  ) {
    if (!creatorRoles || creatorRoles.length === 0) return [];

    const params = [creatorRoles, endTime, startTime];
    let query = `
      SELECT DISTINCT ce.*, r.role_name AS creator_role
      FROM calendar_events ce
      JOIN users_roles ur ON ce.created_by = ur.user_id
      JOIN roles r ON ur.role_id = r.role_id
      WHERE r.role_name IN (?)
        AND ce.start_time < ?
        AND ce.end_time > ?
    `;

    if (excludeEventId) {
      query += ` AND ce.event_id <> ?`;
      params.push(excludeEventId);
    }

    const [rows] = await this.pool.query(query, params);
    return rows;
  }
}

export default CalendarRepository;
