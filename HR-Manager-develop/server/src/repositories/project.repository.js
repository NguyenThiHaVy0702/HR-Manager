import BaseRepository from "./base.repository.js";

/**
 * Repository for project-related database operations
 * @extends BaseRepository
 */
class ProjectRepository extends BaseRepository {
  constructor() {
    super("projects");
  }

  /**
   * Gets paginated list of projects with creator info and member count
   * @param {number} limit - Page limit
   * @param {number} offset - Page offset
   * @param {string} [status] - Optional status filter
   * @returns {Promise<{total: number, projects: Array}>} Paginated projects
   */
  async getProjectList(limit = 10, offset = 0, status = null) {
    let query = `
      SELECT 
        p.*,
        u.name AS creator_name,
        (SELECT COUNT(*) FROM projects_users pu WHERE pu.project_id = p.project_id) AS member_count
      FROM ${this.tableName} p
      JOIN users u ON p.created_by = u.user_id
    `;
    const params = [];

    if (status) {
      query += ` WHERE p.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY p.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const [rows] = await this.pool.query(query, params);

    let countQuery = `SELECT COUNT(*) AS total FROM ${this.tableName}`;
    const countParams = status ? [status] : [];
    if (status) {
      countQuery += ` WHERE status = ?`;
    }
    const [[{ total }]] = await this.pool.query(countQuery, countParams);

    return { total, projects: rows, limit, offset };
  }

  /**
   * Gets full project details with members and basic stats
   * @param {number} projectId - Project ID
   * @returns {Promise<Object|null>} Project details or null
   */
  async getProjectById(projectId) {
    const [projectRows] = await this.pool.query(
      `SELECT p.*, u.name AS creator_name FROM ${this.tableName} p 
       JOIN users u ON p.created_by = u.user_id WHERE p.project_id = ?`,
      [projectId],
    );

    if (!projectRows[0]) return null;

    // Get members
    const [members] = await this.pool.query(
      `SELECT pu.user_id, u.name, pu.project_role 
       FROM projects_users pu 
       JOIN users u ON pu.user_id = u.user_id 
       WHERE pu.project_id = ?`,
      [projectId],
    );

    // Get task count
    const [[{ task_count }]] = await this.pool.query(
      `SELECT COUNT(*) AS task_count FROM tasks t 
       WHERE EXISTS (
         SELECT 1 FROM projects_users pu 
         WHERE pu.project_id = ?
         AND pu.user_id IN (t.assigned_by, t.assigned_to)
       )`,
      [projectId],
    );

    return {
      ...projectRows[0],
      members,
      task_count,
    };
  }

  /**
   * Adds a user as member to project
   * @param {number} projectId
   * @param {number} userId
   * @param {string} [projectRole='MEMBER']
   * @returns {Promise<boolean>} Success flag
   */
  async addMember(projectId, userId, projectRole = "MEMBER") {
    try {
      const [result] = await this.pool.query(
        `INSERT INTO projects_users (project_id, user_id, project_role) VALUES (?, ?, ?)`,
        [projectId, userId, projectRole],
      );
      return result.affectedRows > 0;
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") return false; // Already member
      throw error;
    }
  }

  /**
   * Removes a user from project
   * @param {number} projectId
   * @param {number} userId
   * @returns {Promise<boolean>} Success flag
   */
  async removeMember(projectId, userId) {
    const [result] = await this.pool.query(
      `DELETE FROM projects_users WHERE project_id = ? AND user_id = ?`,
      [projectId, userId],
    );
    return result.affectedRows > 0;
  }

  /**
   * Gets all projects for a user (creator or member)
   * @param {number} userId
   * @param {number} [limit]
   * @param {number} [offset]
   * @returns {Promise<Array>} User projects
   */
  async getUserProjects(userId, limit = 10, offset = 0) {
    const [rows] = await this.pool.query(
      `SELECT DISTINCT p.* FROM ${this.tableName} p 
       WHERE p.created_by = ? 
       OR EXISTS (
         SELECT 1 FROM projects_users pu WHERE pu.project_id = p.project_id AND pu.user_id = ?
       ) 
       ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`,
      [userId, userId, limit, offset],
    );
    return rows;
  }

  /**
   * Updates project status
   * @param {number} projectId
   * @param {string} status
   * @returns {Promise<boolean>} Success flag
   *
   */
  async updateStatus(projectId, status) {
    const [result] = await this.pool.query(
      `UPDATE ${this.tableName} SET status = ?, updated_at = NOW() WHERE project_id = ?`,
      [status, projectId],
    );
    return result.affectedRows === 1;
  }
  /**
   * Counts total projects a user is involved in (creator or member)
   * @param {number} userId - User ID
   * @returns {Promise<number>} Total project count
   */
  async countUserProjects(userId) {
    const [[{ total }]] = await this.pool.query(
      `SELECT COUNT(DISTINCT p.project_id) AS total FROM ${this.tableName} p 
      WHERE p.created_by = ?
      OR EXISTS (
        SELECT 1 FROM projects_users pu 
        WHERE pu.project_id = p.project_id AND pu.user_id = ?
      )`,
      [userId, userId],
    );
    return total;
  }
}

export default ProjectRepository;
