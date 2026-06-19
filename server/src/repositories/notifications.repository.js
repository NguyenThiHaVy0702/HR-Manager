import BaseRepository from "./base.repository.js";

/**
 * Repository for handling user notifications
 * @extends BaseRepository
 */
class NotificationRepository extends BaseRepository {
  constructor() {
    super("notifications");
  }

  /**
   * Creates a notification for a specific user
   * @param {number} userId - Recipient user ID
   * @param {string} title - Notification title
   * @param {string} message - Notification message
   * @param {string} type - Notification type (e.g., 'calendar', 'task', 'system')
   * @param {string} link - Optional link for redirection
   * @returns {Promise<number>} Created notification ID
   */
  async createNotification(userId, title, message, type = 'system', link = null) {
    const [result] = await this.pool.query(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, title, message, type, link]
    );
    return result.insertId;
  }

  /**
   * Gets unread notifications for a user
   * @param {number} userId - User ID
   * @returns {Promise<Array>} List of notifications
   */
  async getUnreadForUser(userId) {
    const [rows] = await this.pool.query(
      `SELECT * FROM notifications WHERE user_id = ? AND is_read = FALSE ORDER BY created_at DESC`,
      [userId]
    );
    return rows;
  }

  /**
   * Marks a notification as read
   * @param {number} notificationId - Notification ID
   * @returns {Promise<boolean>} Success flag
   */
  async markAsRead(notificationId) {
    const [result] = await this.pool.query(
      `UPDATE notifications SET is_read = TRUE, updated_at = NOW() WHERE notification_id = ?`,
      [notificationId]
    );
    return result.affectedRows > 0;
  }

  /**
   * Recent notifications for a user (read + unread), newest first.
   * @param {number} userId
   * @param {number} limit
   * @returns {Promise<Array>}
   */
  async listRecentForUser(userId, limit = 20) {
    const [rows] = await this.pool.query(
      `SELECT notification_id, user_id, title, message, type, link, is_read, created_at, updated_at
         FROM notifications
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?`,
      [userId, limit],
    );
    return rows;
  }

  /**
   * Number of unread notifications for a user.
   * @param {number} userId
   * @returns {Promise<number>}
   */
  async countUnreadForUser(userId) {
    const [[row]] = await this.pool.query(
      `SELECT COUNT(*) AS unread
         FROM notifications
        WHERE user_id = ? AND is_read = FALSE`,
      [userId],
    );
    return Number(row?.unread || 0);
  }

  /**
   * Mark a single notification read, but only if it belongs to userId.
   * @param {number} notificationId
   * @param {number} userId
   * @returns {Promise<boolean>} true if a row was updated
   */
  async markOneReadForUser(notificationId, userId) {
    const [result] = await this.pool.query(
      `UPDATE notifications
          SET is_read = TRUE
        WHERE notification_id = ? AND user_id = ?`,
      [notificationId, userId],
    );
    return result.affectedRows > 0;
  }

  /**
   * Mark every unread notification read for a user.
   * @param {number} userId
   * @returns {Promise<number>} affected row count
   */
  async markAllReadForUser(userId) {
    const [result] = await this.pool.query(
      `UPDATE notifications
          SET is_read = TRUE
        WHERE user_id = ? AND is_read = FALSE`,
      [userId],
    );
    return result.affectedRows;
  }

  /**
   * Re-fetch one row by id. Used by NotificationService to return the inserted
   * record (with timestamps) so it can be pushed via SSE without callers
   * building the row themselves.
   * @param {number} notificationId
   * @returns {Promise<Object|null>}
   */
  async findById(notificationId) {
    const [rows] = await this.pool.query(
      `SELECT notification_id, user_id, title, message, type, link, is_read, created_at, updated_at
         FROM notifications
        WHERE notification_id = ?`,
      [notificationId],
    );
    return rows[0] || null;
  }
}

export default NotificationRepository;
