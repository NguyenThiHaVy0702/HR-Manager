import bcrypt from "bcrypt";

/**
 * Seeds an admin user account in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedAdmin(conn) {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log(" Admin env vars not set. Skipping admin seed.");
    return;
  }

  // Check existing admin account
  const [[existing]] = await conn.query(
    "SELECT account_id FROM accounts WHERE email = ?",
    [ADMIN_EMAIL],
  );

  if (existing) {
    console.log(" Admin already exists");
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

  // Create account
  const [accountResult] = await conn.query(
    `INSERT INTO accounts (email, password, is_active)
     VALUES (?, ?, true)`,
    [ADMIN_EMAIL, passwordHash],
  );

  const accountId = accountResult.insertId;

  // Create user linked to account
  const [userResult] = await conn.query(
    `INSERT INTO users (account_id, name)
     VALUES (?, ?)`,
    [accountId, ADMIN_NAME || "Admin"],
  );

  const userId = userResult.insertId;

  const [[adminRole]] = await conn.query(
    "SELECT role_id FROM roles WHERE role_name = 'ADMIN'",
  );

  if (!adminRole) {
    throw new Error("ADMIN role not found. Seed roles first.");
  }

  await conn.query(
    `INSERT INTO users_roles (user_id, role_id)
     VALUES (?, ?)`,
    [userId, adminRole.role_id],
  );

  console.log("[Server] Admin account seeding completed!");
}

export { seedAdmin };
