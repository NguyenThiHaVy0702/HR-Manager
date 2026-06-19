import NotificationRepository from "../repositories/notifications.repository.js";
import notificationHub from "../handlers/notificationHub.js";
import NotificationService from "../services/notification.service.js";

const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService();

const RECENT_LIMIT = 20;

class NotificationController {
  async list(req, res, next) {
    try {
      const userId = req.user.user_id;
      const [items, unreadCount] = await Promise.all([
        notificationRepository.listRecentForUser(userId, RECENT_LIMIT),
        notificationRepository.countUnreadForUser(userId),
      ]);
      return res.status(200).json({ data: items, unreadCount });
    } catch (err) {
      return next(err);
    }
  }

  async unreadCount(req, res, next) {
    try {
      const userId = req.user.user_id;
      const unreadCount = await notificationRepository.countUnreadForUser(userId);
      return res.status(200).json({ unreadCount });
    } catch (err) {
      return next(err);
    }
  }

  async markRead(req, res, next) {
    try {
      const userId = req.user.user_id;
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid notification id" });
      }
      const updated = await notificationRepository.markOneReadForUser(id, userId);
      if (!updated) {
        return res.status(404).json({ message: "Notification not found" });
      }
      const row = await notificationRepository.findById(id);
      return res.status(200).json({ data: row });
    } catch (err) {
      return next(err);
    }
  }

  async markAllRead(req, res, next) {
    try {
      const userId = req.user.user_id;
      const affected = await notificationRepository.markAllReadForUser(userId);
      return res.status(200).json({ data: { affected } });
    } catch (err) {
      return next(err);
    }
  }

  /**
   * DEBUG: returns the decoded JWT user payload so the client can compare
   * its redux user_id against what the server actually sees from the cookie.
   */
  whoami(req, res) {
    return res.status(200).json({
      user: req.user,
      hub_connection_count: notificationHub.connections.get(req.user.user_id)?.size || 0,
    });
  }

  /**
   * DEBUG: creates a self-notification for req.user.user_id with hardcoded
   * test content. Bypasses the attendance trigger so we can isolate "is the
   * SSE pipeline working?" from "is the producer wired?".
   */
  async testCreate(req, res, next) {
    try {
      const callerId = req.user.user_id;
      const rawTarget = req.body?.target_user_id;
      const targetUserId =
        rawTarget === undefined || rawTarget === null || rawTarget === ""
          ? callerId
          : Number(rawTarget);
      if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
        return res.status(400).json({ message: "Invalid target_user_id" });
      }
      const isSelf = targetUserId === callerId;
      const row = await notificationService.notify({
        userId: targetUserId,
        title: isSelf ? "Test notification" : `Test from user ${callerId}`,
        message: `Test created at ${new Date().toISOString()}${
          isSelf ? "" : ` by user ${callerId}`
        }`,
        type: "test",
        link: "/dashboard",
      });
      return res.status(201).json({ data: row, target_user_id: targetUserId });
    } catch (err) {
      return next(err);
    }
  }

  /**
   * SSE endpoint. Keeps the response open and streams events written by
   * notificationHub.publish(userId, ...).
   */
  stream = (req, res) => {
    const userId = req.user.user_id;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    res.write(`: connected\n\n`);

    notificationHub.subscribe(userId, res);

    req.on("close", () => {
      notificationHub.unsubscribe(userId, res);
    });
  };
}

export default NotificationController;
