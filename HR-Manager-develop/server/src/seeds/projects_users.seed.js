/**
 * Seeds project-user assignments in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedProjectsUsers(conn) {
  // Sample assignments: {project_name, user_email, project_role}
  const assignments = [
    {
      project: "HR System Upgrade",
      email: "hr.manager@test.com",
      role: "MANAGER",
    },
    {
      project: "HR System Upgrade",
      email: "it.lead@test.com",
      role: "MEMBER",
    },
    {
      project: "HR System Upgrade",
      email: "dev.employee@test.com",
      role: "MEMBER",
    },
    {
      project: "Network Infrastructure",
      email: "it.lead@test.com",
      role: "MANAGER",
    },
    {
      project: "Network Infrastructure",
      email: "dev.employee@test.com",
      role: "MEMBER",
    },
    {
      project: "Annual Budget Planning",
      email: "finance.test@test.com",
      role: "MANAGER",
    },
    {
      project: "Annual Budget Planning",
      email: "accountant@test.com",
      role: "MEMBER",
    },
    {
      project: "Q1 Sales Campaign",
      email: "sales.rep@test.com",
      role: "MANAGER",
    },
    {
      project: "Q1 Sales Campaign",
      email: "marketing.exec@test.com",
      role: "MEMBER",
    },
    {
      project: "Q1 Sales Campaign",
      email: "sales.assist@test.com",
      role: "MEMBER",
    },
  ];

  for (const assign of assignments) {
    const [[user]] = await conn.query(
      "SELECT user_id FROM users u JOIN accounts a ON u.account_id = a.account_id WHERE a.email = ?",
      [assign.email],
    );

    const [[project]] = await conn.query(
      "SELECT project_id FROM projects WHERE name = ?",
      [assign.project],
    );

    if (!user || !project) {
      console.log(
        `Missing user/project for assignment: ${assign.email} -> ${assign.project}`,
      );
      continue;
    }

    // Check if exists (unique project_id, user_id)
    const [[existing]] = await conn.query(
      "SELECT 1 FROM projects_users WHERE project_id = ? AND user_id = ?",
      [project.project_id, user.user_id],
    );

    if (existing) {
      console.log(
        `Assignment ${assign.email} to ${assign.project} already exists`,
      );
      continue;
    }

    await conn.query(
      `INSERT INTO projects_users (project_id, user_id, project_role)
       VALUES (?, ?, ?)`,
      [project.project_id, user.user_id, assign.role],
    );

    // console.log(`Seeded assignment: ${assign.email} to ${assign.project} as ${assign.role}`);
  }

  console.log("[Server] ProjectsUsers seeding completed!");
}

export { seedProjectsUsers };
