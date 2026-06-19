/**
 * Seeds sample tasks in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedTasks(conn) {
  // Sample tasks: {assigned_by_email, assigned_to_email, title, description, status, priority}
  const tasks = [
    {
      by: "hr.manager@test.com",
      to: "it.lead@test.com",
      title: "Q1 Project Review",
      desc: "Review IT projects for Q1",
      status: "COMPLETED",
      priority: "HIGH",
    },
    {
      by: "it.lead@test.com",
      to: "dev.employee@test.com",
      title: "Fix Server Issue",
      desc: "Resolve production server downtime",
      status: "IN_PROGRESS",
      priority: "URGENT",
    },
    {
      by: "hr.manager@test.com",
      to: "sales.rep@test.com",
      title: "Training Session",
      desc: "Attend sales training on new CRM",
      status: "PENDING",
      priority: "MEDIUM",
    },
    {
      by: "finance.test@test.com",
      to: "accountant@test.com",
      title: "Budget Report",
      desc: "Prepare monthly finance report",
      status: "COMPLETED",
      priority: "HIGH",
    },
    {
      by: "sales.rep@test.com",
      to: "marketing.exec@test.com",
      title: "Campaign Review",
      desc: "Review upcoming marketing campaign",
      status: "PENDING",
      priority: "MEDIUM",
    },
  ];

  for (const task of tasks) {
    const [[byUser]] = await conn.query(
      "SELECT u.user_id FROM users u JOIN accounts a ON u.account_id = a.account_id WHERE a.email = ?",
      [task.by],
    );
    const [[toUser]] = await conn.query(
      "SELECT u.user_id FROM users u JOIN accounts a ON u.account_id = a.account_id WHERE a.email = ?",
      [task.to],
    );

    if (!byUser || !toUser) {
      console.log(`Skipping task ${task.title}: missing users`);
      continue;
    }

    // Check if exists
    const [[existing]] = await conn.query(
      "SELECT task_id FROM tasks WHERE title = ? AND assigned_by = ? AND assigned_to = ?",
      [task.title, byUser.user_id, toUser.user_id],
    );

    if (existing) {
      console.log(`Task ${task.title} already exists`);
      continue;
    }

    await conn.query(
      `INSERT INTO tasks (assigned_by, assigned_to, title, description, status, priority)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        byUser.user_id,
        toUser.user_id,
        task.title,
        task.desc,
        task.status,
        task.priority,
      ],
    );

    // console.log(`Seeded task: ${task.title}`);
  }

  console.log("[Server] Tasks seeding completed!");
}

export { seedTasks };
