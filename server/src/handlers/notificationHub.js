const HEARTBEAT_INTERVAL_MS = 25_000;

/**
 * Handler to act as pub-sub
 */
class NotificationHub {
  constructor() {
    this.connections = new Map();
    this.heartbeatTimer = null;
  }

  subscribe(userId, res) {
    if (!this.connections.has(userId)) {
      this.connections.set(userId, new Set());
    }
    this.connections.get(userId).add(res);
  }

  unsubscribe(userId, res) {
    const set = this.connections.get(userId);
    if (!set) return;
    set.delete(res);
    if (set.size === 0) {
      this.connections.delete(userId);
    }
  }

  /**
   * Push a notification payload to every open connection for userId.
   * Failures (broken socket, etc) are caught and the offending res is removed.
   */
  publish(userId, payload) {
    const set = this.connections.get(userId);
    if (!set || set.size === 0) return;

    const frame = `event: notification\ndata: ${JSON.stringify(payload)}\n\n`;

    for (const res of [...set]) {
      try {
        res.write(frame);
      } catch (err) {
        this.unsubscribe(userId, res);
      }
    }
  }

  startHeartbeat() {
    if (this.heartbeatTimer) return;
    this.heartbeatTimer = setInterval(() => {
      for (const set of this.connections.values()) {
        for (const res of [...set]) {
          try {
            res.write(`: ping\n\n`);
          } catch {
            // Connection died; the controller's req.on('close') will clean up.
          }
        }
      }
    }, HEARTBEAT_INTERVAL_MS);
    if (typeof this.heartbeatTimer.unref === "function") {
      this.heartbeatTimer.unref();
    }
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
}

const notificationHub = new NotificationHub();

export default notificationHub;
