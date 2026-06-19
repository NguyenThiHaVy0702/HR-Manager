/**
 * Seeds sample projects in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedProjects(conn) {
  // Sample projects: {creator_email, name, description, status}
  const projects = [
    {
      creator: "hr.manager@test.com",
      name: "HR System Upgrade",
      description: "Upgrade HR management system with new features",
      status: "IN_PROGRESS",
    },
    {
      creator: "it.lead@test.com",
      name: "Network Infrastructure",
      description: "Improve company network security and performance",
      status: "ACTIVE",
    },
    {
      creator: "finance.test@test.com",
      name: "Annual Budget Planning",
      description: "Plan budget allocation for next fiscal year",
      status: "COMPLETED",
    },
    {
      creator: "sales.rep@test.com",
      name: "Q1 Sales Campaign",
      description: "Launch new sales campaign targeting enterprise clients",
      status: "ACTIVE",
    },
  ];

  for (const proj of projects) {
    const [[creator]] = await conn.query(
      "SELECT user_id FROM users u JOIN accounts a ON u.account_id = a.account_id WHERE a.email = ?",
      [proj.creator],
    );

    if (!creator) {
      console.log(`Creator not found for ${proj.creator}`);
      continue;
    }

    // Check if exists (unique name)
    const [[existing]] = await conn.query(
      "SELECT project_id FROM projects WHERE name = ?",
      [proj.name],
    );

    if (existing) {
      console.log(`Project ${proj.name} already exists`);
      continue;
    }

    await conn.query(
      `INSERT INTO projects (name, description, status, created_by)
       VALUES (?, ?, ?, ?)`,
      [proj.name, proj.description, proj.status, creator.user_id],
    );

    // console.log(`Seeded project: ${proj.name}`);
  }

  console.log("[Server] Projects seeding completed!");
}

export { seedProjects };
