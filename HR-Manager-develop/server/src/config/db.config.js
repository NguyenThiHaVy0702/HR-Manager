import './env.js';
import mysql from "mysql2/promise";
import tables from "./db.tables.js";

let pool;
const REQUIRED_DB_ENV_VARS = [
  "DB_HOST",
  "DB_USER",
  "DB_DATABASE",
];

function validateDBEnv() {
  const missingVars = REQUIRED_DB_ENV_VARS.filter(
    (key) => !process.env[key] || !String(process.env[key]).trim(),
  );

  if (missingVars.length > 0) {
    throw new Error(
      `[Server] Missing required DB env vars: ${missingVars.join(", ")}`,
    );
  }
}

async function columnExists(pool, tableName, columnName) {
  const [rows] = await pool.query(
    `
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = ?
      AND TABLE_NAME = ?
      AND COLUMN_NAME = ?
    LIMIT 1
    `,
    [process.env.DB_DATABASE, tableName, columnName],
  );

  return rows.length > 0;
}

async function foreignKeyExists(pool, tableName, constraintName) {
  const [rows] = await pool.query(
    `
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = ?
      AND TABLE_NAME = ?
      AND CONSTRAINT_NAME = ?
      AND CONSTRAINT_TYPE = 'FOREIGN KEY'
    LIMIT 1
    `,
    [process.env.DB_DATABASE, tableName, constraintName],
  );

  return rows.length > 0;
}

async function tableExists(pool, tableName) {
  const [rows] = await pool.query(
    `
    SELECT 1
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = ?
      AND TABLE_NAME = ?
    LIMIT 1
    `,
    [process.env.DB_DATABASE, tableName],
  );

  return rows.length > 0;
}

async function columnDataType(pool, tableName, columnName) {
  const [rows] = await pool.query(
    `
    SELECT DATA_TYPE
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = ?
      AND TABLE_NAME = ?
      AND COLUMN_NAME = ?
    LIMIT 1
    `,
    [process.env.DB_DATABASE, tableName, columnName],
  );

  return rows[0]?.DATA_TYPE?.toLowerCase() || null;
}

async function syncLegacySchema(pool) {
  if (await tableExists(pool, "departments")) {
    if (!(await columnExists(pool, "departments", "description"))) {
      await pool.query(`
        ALTER TABLE departments
        ADD COLUMN description VARCHAR(255) DEFAULT NULL AFTER name
      `);
      console.log("[Server] Added departments.description");
    }
  }

  if (await tableExists(pool, "users")) {
    if (!(await columnExists(pool, "users", "department_id"))) {
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN department_id INT UNSIGNED NULL AFTER address
      `);
      console.log("[Server] Added users.department_id");
    }

    if (
      (await columnExists(pool, "users", "department_id")) &&
      !(await foreignKeyExists(pool, "users", "fk_users_department_id"))
    ) {
      await pool.query(`
        ALTER TABLE users
        ADD CONSTRAINT fk_users_department_id
        FOREIGN KEY (department_id)
        REFERENCES departments(department_id)
        ON DELETE SET NULL
      `);
      console.log(
        "[Server] Added FK users.department_id -> departments.department_id",
      );
    }
  }

  if (await tableExists(pool, "calendar_events")) {
    if (!(await columnExists(pool, "calendar_events", "applicant_id"))) {
      await pool.query(`
        ALTER TABLE calendar_events
        ADD COLUMN applicant_id INT UNSIGNED DEFAULT NULL AFTER assigned_to
      `);
      console.log("[Server] Added calendar_events.applicant_id");
    }

    if (
      (await columnExists(pool, "calendar_events", "applicant_id")) &&
      !(await foreignKeyExists(
        pool,
        "calendar_events",
        "fk_calendar_events_applicant_id",
      ))
    ) {
      await pool.query(`
        ALTER TABLE calendar_events
        ADD CONSTRAINT fk_calendar_events_applicant_id
        FOREIGN KEY (applicant_id)
        REFERENCES recruitment_applicants(applicant_id)
        ON DELETE SET NULL
      `);
      console.log(
        "[Server] Added FK calendar_events.applicant_id -> recruitment_applicants.applicant_id",
      );
    }

    // Migrate calendar_events.assigned_to from INT to JSON so multiple
    // assignees can be stored. Existing single-user INT values are wrapped
    // into a one-element JSON array; 0/NULL become NULL.
    const assignedToType = await columnDataType(
      pool,
      "calendar_events",
      "assigned_to",
    );
    if (assignedToType && assignedToType !== "json") {
      // Drop any foreign keys defined on assigned_to (the live DB was created
      // with an older schema that included one). MySQL won't let us drop the
      // backing index while a FK still references it.
      const [fkRows] = await pool.query(
        `
        SELECT CONSTRAINT_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = ?
          AND TABLE_NAME = 'calendar_events'
          AND COLUMN_NAME = 'assigned_to'
          AND REFERENCED_TABLE_NAME IS NOT NULL
        `,
        [process.env.DB_DATABASE],
      );
      for (const { CONSTRAINT_NAME } of fkRows) {
        await pool.query(
          `ALTER TABLE calendar_events DROP FOREIGN KEY \`${CONSTRAINT_NAME}\``,
        );
        console.log(
          `[Server] Dropped FK ${CONSTRAINT_NAME} on calendar_events.assigned_to`,
        );
      }

      // Drop the legacy index that targets the soon-to-be-replaced column
      // (a plain index on a JSON column is not allowed in MySQL).
      const [legacyIndex] = await pool.query(
        `SHOW INDEX FROM calendar_events WHERE Key_name = 'idx_calendar_events_assigned_to'`,
      );
      if (legacyIndex.length > 0) {
        await pool.query(
          `ALTER TABLE calendar_events DROP INDEX idx_calendar_events_assigned_to`,
        );
      }

      await pool.query(`
        ALTER TABLE calendar_events
        ADD COLUMN assigned_to_json JSON DEFAULT NULL AFTER assigned_to
      `);

      await pool.query(`
        UPDATE calendar_events
        SET assigned_to_json = CASE
          WHEN assigned_to IS NULL OR assigned_to = 0 THEN NULL
          ELSE JSON_ARRAY(assigned_to)
        END
      `);

      await pool.query(`
        ALTER TABLE calendar_events DROP COLUMN assigned_to
      `);

      await pool.query(`
        ALTER TABLE calendar_events
        CHANGE assigned_to_json assigned_to JSON DEFAULT NULL
      `);

      console.log(
        "[Server] Migrated calendar_events.assigned_to: INT -> JSON",
      );
    }
  }

  if (await tableExists(pool, "users")) {
    if (!(await columnExists(pool, "users", "employment_type"))) {
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN employment_type ENUM('Full-Time', 'Part-Time', 'Internship', 'Freelance') DEFAULT 'Full-Time' AFTER department_id
      `);
      console.log("[Server] Added users.employment_type");
    }

    if (!(await columnExists(pool, "users", "work_model"))) {
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN work_model ENUM('On-Site', 'Remote', 'Hybrid') DEFAULT 'On-Site' AFTER employment_type
      `);
      console.log("[Server] Added users.work_model");
    }
  }

  if (await tableExists(pool, "recruitment_applicants")) {
    if (!(await columnExists(pool, "recruitment_applicants", "cover_letter"))) {
      await pool.query(`
        ALTER TABLE recruitment_applicants
        ADD COLUMN cover_letter TEXT DEFAULT NULL AFTER notes
      `);
      console.log("[Server] Added recruitment_applicants.cover_letter");
    }

    if (!(await columnExists(pool, "recruitment_applicants", "cv_url"))) {
      await pool.query(`
        ALTER TABLE recruitment_applicants
        ADD COLUMN cv_url VARCHAR(500) DEFAULT NULL AFTER cover_letter
      `);
      console.log("[Server] Added recruitment_applicants.cv_url");
    }
  }
}

/**
 * Sets up database tables by executing SQL queries from the tables array
 * @param {import('mysql2/promise').Pool} pool - MySQL connection pool
 * @returns {Promise<void>}
 */
async function setDB(pool) {
  for (const table of tables) {
    try {
      await pool.query(table.sql);
      console.log(`[Server] Table '${table.name}' built`);
    } catch (err) {
      console.error(
        `[Server] Failed to build table '${table.name}':`,
        err.message,
      );
    } finally {
      }
  }

  await syncLegacySchema(pool);
}

/**
 * Gets the existing database connection pool
 * @returns {import('mysql2/promise').Pool} MySQL connection pool
 * @throws {Error} If database is not initialized
 */
function getPool() {
  if (!pool) {
    throw new Error("[Server] DB not initialized. Call initDB() first.");
  }
  return pool;
}

/**
 * Initializes the database connection and creates the database if it doesn't exist
 * @returns {Promise<import('mysql2/promise').Pool>} MySQL connection pool
 */
async function initDB() {
  try {
    if (pool) return pool;
    validateDBEnv();

    // create database
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_DATABASE}\``,
    );
    await connection.end();

    // create pool
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
    });

    console.log("[Server] Database connected!");
    return pool;
  } catch (err) {
    console.error("[Server] db init fail", {
      message: err?.message,
      code: err?.code,
      errno: err?.errno,
      sqlState: err?.sqlState,
      sqlMessage: err?.sqlMessage,
    });
    process.exit(1);
  }
}

export { initDB, getPool, setDB };
