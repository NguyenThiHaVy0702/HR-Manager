import NotificationRepository from "../repositories/notifications.repository.js";
import notificationHub from "../handlers/notificationHub.js";

const notificationRepository = new NotificationRepository();

class NotificationService {
  /**
   * Insert one notification row for `userId` and push it via SSE if any
   * connections are open.
   *
   * Push failures are logged and swallowed — the DB row is the source of
   * truth. The client picks it up on next refresh / reconnect.
   *
   * @param {Object} args
   * @param {number} args.userId
   * @param {string} args.title
   * @param {string} args.message
   * @param {string} [args.type="system"]
   * @param {string|null} [args.link=null]
   * @returns {Promise<Object|null>} the inserted row, or null if INSERT failed.
   */
  async notify({ userId, title, message, type = "system", link = null }) {
    try {
      const id = await notificationRepository.createNotification(
        userId,
        title,
        message,
        type,
        link,
      );
      const row = await notificationRepository.findById(id);
      if (row) {
        try {
          notificationHub.publish(userId, row);
        } catch (pushErr) {
          console.error("[notify] push failed:", pushErr?.message || pushErr);
        }
      }
      return row;
    } catch (err) {
      console.error("[notify] insert failed:", err?.message || err);
      return null;
    }
  }

  /**
   * Loop notify() across a list of user IDs. Caller is responsible for
   * deduping (e.g. removing the actor's own user_id).
   * @param {number[]} userIds
   * @param {Object} payload  same shape as notify() minus userId
   */
  async notifyMany(userIds, payload) {
    for (const userId of userIds) {
      await this.notify({ ...payload, userId });
    }
  }
}

export default NotificationService;
