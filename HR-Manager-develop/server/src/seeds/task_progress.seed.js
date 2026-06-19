/**
 * Seeds task progress records in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedTaskProgress(conn) {
  const progresses = [
    {
      title_prefix: "Q1 Project Review",
      start: "2026-01-15",
      due: "2026-01-20",
      est: 8.5,
      actual: 7.2,
      quality: 9.5,
    },
    {
      title_prefix: "Fix Server Issue",
      start: "2026-02-10",
      due: "2026-02-12",
      est: 4.0,
      actual: null,
      quality: null,
    },
    {
      title_prefix: "Training Session",
      start: "2026-02-20",
      due: "2026-02-25",
      est: 2.0,
      actual: null,
      quality: null,
    },
    {
      title_prefix: "Budget Report",
      start: "2026-01-28",
      due: "2026-01-30",
      est: 12.0,
      actual: 11.5,
      quality: 9.0,
    },
    {
      title_prefix: "Campaign Review",
      start: "2026-02-05",
      due: "2026-02-15",
      est: 6.5,
      actual: null,
      quality: null,
    },
  ];

  for (const prog of progresses) {
    const [[task]] = await conn.query(
      "SELECT task_id FROM tasks WHERE title LIKE ?",
      [`${prog.title_prefix}%`],
    );

    if (!task) {
      console.log(`No task found for ${prog.title_prefix}`);
      continue;
    }

    // Check if exists
    const [[existing]] = await conn.query(
      "SELECT progress_id FROM task_progress WHERE task_id = ?",
      [task.task_id],
    );

    if (existing) {
      console.log(`Progress for task ${prog.title_prefix} already exists`);
      continue;
    }

    await conn.query(
      `INSERT INTO task_progress (task_id, start_date, due_date, estimate_hr, actual_hr, quality)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [task.task_id, prog.start, prog.due, prog.est, prog.actual, prog.quality],
    );

    // console.log(`Seeded progress for: ${prog.title_prefix}`);
  }

  console.log("[Server] Task Progress seeding completed!");
}

export { seedTaskProgress };
