/**
 * Seeds user-role assignments in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedUsersRoles(conn) {
  // Role names to IDs mapping (assumes roles exist)
  const roleMap = {
    ADMIN: null, // Admin already seeded
    HR: null,
    MANAGER: null,
    EMPLOYEE: null,
  };

  // Get role IDs
  const [roles] = await conn.query("SELECT role_id, role_name FROM roles");
  for (const role of roles) {
    if (role.role_name in roleMap) {
      roleMap[role.role_name] = role.role_id;
    }
  }

  // User assignments: email -> role_name
  const assignments = [
    { account_email: "hr.manager@test.com", role: "HR" },
    { account_email: "it.lead@test.com", role: "MANAGER" },
    { account_email: "finance.test@test.com", role: "MANAGER" },
    { account_email: "sales.rep@test.com", role: "EMPLOYEE" },
    { account_email: "marketing.exec@test.com", role: "EMPLOYEE" },
    { account_email: "dev.employee@test.com", role: "EMPLOYEE" },
    { account_email: "accountant@test.com", role: "EMPLOYEE" },
    { account_email: "sales.assist@test.com", role: "EMPLOYEE" },
    { account_email: "design.lead@test.com", role: "MANAGER" },
    { account_email: "designer.one@test.com", role: "EMPLOYEE" },
    { account_email: "designer.two@test.com", role: "EMPLOYEE" },
  ];

  for (const ass of assignments) {
    const roleId = roleMap[ass.role];
    if (!roleId) continue;

    // Get account_id -> user_id
    const [[account]] = await conn.query(
      "SELECT account_id FROM accounts WHERE email = ?",
      [ass.account_email],
    );
    if (!account) continue;

    const [[user]] = await conn.query(
      "SELECT user_id FROM users WHERE account_id = ?",
      [account.account_id],
    );
    if (!user) continue;

    // Check if assignment exists
    const [[existing]] = await conn.query(
      "SELECT 1 FROM users_roles WHERE user_id = ? AND role_id = ?",
      [user.user_id, roleId],
    );

    if (existing) {
      console.log(`Role ${ass.role} already assigned to ${ass.account_email}`);
      continue;
    }

    await conn.query(
      "INSERT INTO users_roles (user_id, role_id) VALUES (?, ?)",
      [user.user_id, roleId],
    );

    // console.log(`Assigned ${ass.role} to ${ass.account_email}`);
  }

  console.log("[Server] Users-Roles seeding completed!");
}

export { seedUsersRoles };
