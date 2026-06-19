/**
 * Seeds sample leave requests in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedLeaves(conn) {
  const leaves = [
    // IT Lead (Manager)
    { email: "it.lead@test.com", type: "ANNUAL", reason: "Overseas trip", start: "2026-04-10", end: "2026-04-15", status: "APPROVED" }, 
    { email: "it.lead@test.com", type: "SICK", reason: "Flu and fever", start: "2026-03-02", end: "2026-03-03", status: "APPROVED" },
    { email: "it.lead@test.com", type: "CASUAL", reason: "Child's school event", start: "2026-06-12", end: "2026-06-12", status: "PENDING" },
    { email: "it.lead@test.com", type: "OTHER", reason: "Research conference", start: "2026-08-15", end: "2026-08-18", status: "APPROVED" },
    { email: "it.lead@test.com", type: "ANNUAL", reason: "Rest week", start: "2026-09-10", end: "2026-09-15", status: "REJECTED" },
    { email: "it.lead@test.com", type: "ANNUAL", reason: "Short break", start: "2026-05-01", end: "2026-05-03", status: "APPROVED" }, // Active May 02

    // Dev Employee (Employee)
    { email: "dev.employee@test.com", type: "SICK", reason: "Back pain", start: "2026-03-20", end: "2026-03-21", status: "APPROVED" },
    { email: "dev.employee@test.com", type: "ANNUAL", reason: "Camping Trip", start: "2026-05-25", end: "2026-05-30", status: "APPROVED" },
    { email: "dev.employee@test.com", type: "CASUAL", reason: "Wedding attendance", start: "2026-06-05", end: "2026-06-05", status: "PENDING" },
    { email: "dev.employee@test.com", type: "OTHER", reason: "Private matter", start: "2026-07-12", end: "2026-07-14", status: "PENDING" },
    { email: "dev.employee@test.com", type: "SICK", reason: "Recovering", start: "2026-05-04", end: "2026-05-06", status: "APPROVED" }, // Moved away from May 02

    // Sales Rep (Employee)
    { email: "sales.rep@test.com", type: "ANNUAL", reason: "Hometown visit", start: "2026-04-20", end: "2026-04-25", status: "APPROVED" },
    { email: "sales.rep@test.com", type: "SICK", reason: "Dental appointment", start: "2026-05-10", end: "2026-05-10", status: "APPROVED" },
    { email: "sales.rep@test.com", type: "CASUAL", reason: "Bank appointment", start: "2026-06-18", end: "2026-06-18", status: "PENDING" },
    { email: "sales.rep@test.com", type: "OTHER", reason: "Car repair", start: "2026-05-02", end: "2026-05-02", status: "APPROVED" }, // Only this one on May 02
    { email: "sales.rep@test.com", type: "ANNUAL", reason: "Beach vacation", start: "2026-08-10", end: "2026-08-17", status: "PENDING" },

    // Product Design Team
    { email: "designer.one@test.com", type: "ANNUAL", reason: "Personal trip", start: "2026-05-05", end: "2026-05-08", status: "PENDING" },
    { email: "designer.one@test.com", type: "SICK", reason: "Dental surgery", start: "2026-06-01", end: "2026-06-02", status: "APPROVED" },
    { email: "designer.two@test.com", type: "CASUAL", reason: "Family matter", start: "2026-05-20", end: "2026-05-20", status: "PENDING" },
    { email: "designer.two@test.com", type: "OTHER", reason: "Learning workshop", start: "2026-05-12", end: "2026-05-14", status: "PENDING" },
  ];

  for (const leave of leaves) {
    const [[worker]] = await conn.query(
      "SELECT user_id FROM users u JOIN accounts a ON u.account_id = a.account_id WHERE a.email = ?",
      [leave.email],
    );

    if (!worker) {
      console.log(`Worker not found for ${leave.email}`);
      continue;
    }

    // Check if exists
    const [[existing]] = await conn.query(
      "SELECT leave_id FROM leaves WHERE worker_id = ? AND start_date = ? AND end_date = ?",
      [worker.user_id, leave.start, leave.end],
    );

    if (existing) {
      continue;
    }

    await conn.query(
      `INSERT INTO leaves (worker_id, leave_type, reason, start_date, end_date, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        worker.user_id,
        leave.type,
        leave.reason,
        leave.start,
        leave.end,
        leave.status,
      ],
    );
  }

  console.log("[Server] Leaves seeding completed!");
}

export { seedLeaves };
