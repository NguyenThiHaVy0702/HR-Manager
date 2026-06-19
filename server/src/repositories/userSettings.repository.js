import BaseRepository from "./base.repository.js";

const ALLOWED_KEYS = new Set([
  "dark_mode",
  "language",
  "notify_email",
  "notify_push",
  "notify_weekly",
]);

const BOOL_KEYS = new Set([
  "dark_mode",
  "notify_email",
  "notify_push",
  "notify_weekly",
]);

class UserSettingsRepository extends BaseRepository {
  constructor() {
    super("user_settings");
  }

  /**
   * Fetch the row for a user.
   * @param {number} userId
   * @returns {Promise<Object|null>} row with bool columns coerced to booleans, or null.
   */
  async getByUserId(userId) {
    const [rows] = await this.pool.query(
      `SELECT user_id, dark_mode, language, notify_email, notify_push, notify_weekly
         FROM ${this.tableName}
        WHERE user_id = ?`,
      [userId],
    );
    if (!rows.length) return null;
    return this._coerce(rows[0]);
  }

  /**
   * Upsert a partial settings object for a user. Only keys present in `partial`
   * are written. Returns the resulting row.
   *
   * @param {number} userId
   * @param {Object} partial - any subset of {dark_mode, language, notify_email, notify_push, notify_weekly}
   */
  async upsert(userId, partial) {
    const keys = Object.keys(partial);
    for (const k of keys) {
      if (!ALLOWED_KEYS.has(k)) {
        const err = new Error(`Unknown setting key: ${k}`);
        err.code = "INVALID_SETTINGS";
        throw err;
      }
    }

    const row = { user_id: userId };
    for (const k of keys) {
      row[k] = BOOL_KEYS.has(k) ? (partial[k] ? 1 : 0) : partial[k];
    }

    const cols = Object.keys(row);
    const placeholders = cols.map(() => "?").join(", ");
    const updates = cols
      .filter((c) => c !== "user_id")
      .map((c) => `${c} = VALUES(${c})`)
      .join(", ");

    if (!updates) {
      // Caller passed an empty object; just ensure a row exists with defaults.
      await this.pool.query(
        `INSERT IGNORE INTO ${this.tableName} (user_id) VALUES (?)`,
        [userId],
      );
    } else {
      await this.pool.query(
        `INSERT INTO ${this.tableName} (${cols.join(", ")}) VALUES (${placeholders})
           ON DUPLICATE KEY UPDATE ${updates}`,
        Object.values(row),
      );
    }

    return this.getByUserId(userId);
  }

  _coerce(row) {
    return {
      user_id: row.user_id,
      dark_mode: Boolean(row.dark_mode),
      language: row.language,
      notify_email: Boolean(row.notify_email),
      notify_push: Boolean(row.notify_push),
      notify_weekly: Boolean(row.notify_weekly),
    };
  }
}

export default UserSettingsRepository;
