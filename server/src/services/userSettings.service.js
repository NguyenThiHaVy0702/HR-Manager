import UserSettingsRepository from "../repositories/userSettings.repository.js";

const repo = new UserSettingsRepository();

const DEFAULTS = Object.freeze({
  dark_mode: false,
  language: "en-US",
  notify_email: true,
  notify_push: true,
  notify_weekly: false,
});

const ALLOWED_LANGUAGES = new Set(["en-US", "vi-VN"]);

const BOOL_KEYS = new Set([
  "dark_mode",
  "notify_email",
  "notify_push",
  "notify_weekly",
]);

class UserSettingsService {
  /**
   * Returns the settings for a user, or defaults if no row exists.
   * Does NOT insert; lazy.
   */
  async getMySettings(userId) {
    if (!userId) {
      const err = new Error("Missing user_id");
      err.code = "INVALID_SETTINGS";
      throw err;
    }
    const row = await repo.getByUserId(userId);
    if (!row) return { ...DEFAULTS };
    const { user_id, ...rest } = row; // drop user_id from response
    return rest;
  }

  /**
   * Validates and persists a partial settings object. Returns the updated state.
   */
  async updateMySettings(userId, partial) {
    if (!userId) {
      const err = new Error("Missing user_id");
      err.code = "INVALID_SETTINGS";
      throw err;
    }
    if (!partial || typeof partial !== "object" || Array.isArray(partial)) {
      const err = new Error("Body must be an object");
      err.code = "INVALID_SETTINGS";
      throw err;
    }
    const keys = Object.keys(partial);
    if (!keys.length) {
      const err = new Error("Body must contain at least one setting");
      err.code = "INVALID_SETTINGS";
      throw err;
    }

    for (const k of keys) {
      const v = partial[k];
      if (k === "language") {
        if (typeof v !== "string" || !ALLOWED_LANGUAGES.has(v)) {
          const err = new Error("language must be 'en-US' or 'vi-VN'");
          err.code = "INVALID_SETTINGS";
          throw err;
        }
      } else if (BOOL_KEYS.has(k)) {
        if (typeof v !== "boolean") {
          const err = new Error(`${k} must be a boolean`);
          err.code = "INVALID_SETTINGS";
          throw err;
        }
      } else {
        const err = new Error(`Unknown setting key: ${k}`);
        err.code = "INVALID_SETTINGS";
        throw err;
      }
    }

    const updated = await repo.upsert(userId, partial);
    const { user_id, ...rest } = updated;
    return rest;
  }
}

export default UserSettingsService;
