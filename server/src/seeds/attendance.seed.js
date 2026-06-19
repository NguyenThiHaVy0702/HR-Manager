/**
 * Seeds sample attendance records in the database
 * Generates dynamic records based on the current week for all employees
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedAttendance(conn) {
  // Get all users from the database
  const [users] = await conn.query(`
    SELECT u.user_id, a.email 
    FROM users u 
    JOIN accounts a ON u.account_id = a.account_id
  `);

  if (!users || users.length === 0) {
    console.log("[Server] No users found for attendance seeding");
    return;
  }

  // Calculate current week's Monday-Friday dates
  const now = new Date();
  let day = now.getDay();
  if (day === 0) day = 7; // Convert Sunday to 7
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day - 1));
  monday.setHours(0, 0, 0, 0);

  const weekDates = [];
  for (let i = 0; i < 5; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    weekDates.push(d.toISOString().split("T")[0]);
  }

  console.log("[Server] Seeding attendance for dates:", weekDates);

// Seed configuration
  const statusOptions = [
    { status: "PRESENT", checkInSpread: 15, checkOutSpread: 30, workHours: 8, probability: 0.75 },
    { status: "LATE", checkInSpread: 30, checkOutSpread: 30, workHours: 7.5, probability: 0.15 },
    { status: "ABSENT", checkIn: null, checkOut: null, workHours: 0, probability: 0.10 },
  ];

  // Helper function to generate random time with spread
  function generateTime(baseHour, spread) {
    const spreadMinutes = Math.floor(Math.random() * spread) - Math.floor(spread / 2);
    const totalMinutes = baseHour * 60 + spreadMinutes;
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:00`;
  }

  // Helper function to determine status based on probability
  function getRandomStatus() {
    const rand = Math.random();
    let cumulative = 0;
    for (const option of statusOptions) {
      cumulative += option.probability;
      if (rand <= cumulative) return option;
    }
    return statusOptions[0];
  }

  let seededCount = 0;

  for (const user of users) {
    for (const dateStr of weekDates) {
      // Skip weekends (already only Mon-Fri in weekDates)
      
      // Check if attendance already exists
      const [[existing]] = await conn.query(
        "SELECT attendance_id FROM attendance WHERE user_id = ? AND date = ?",
        [user.user_id, dateStr]
      );

      if (existing) {
        // console.log(`Attendance for user ${user.user_id} on ${dateStr} already exists, skipping`);
        continue;
      }

      // Generate random status
      const statusConfig = getRandomStatus();
      let checkIn, checkOut, workHours, lateMinutes, earlyMinutes;

if (statusConfig.status === "PRESENT" || statusConfig.status === "LATE") {
        checkIn = generateTime(9, statusConfig.checkInSpread); // 9:00 base
        checkOut = generateTime(17, statusConfig.checkOutSpread); // 17:00 base
        workHours = statusConfig.workHours + Math.random() * 1 - 0.5;
        
        // Calculate late/early minutes
        const checkInTime = new Date(`${dateStr}T${checkIn}`);
        const expectedIn = new Date(`${dateStr}T09:00:00`);
        lateMinutes = checkInTime > expectedIn ? Math.round((checkInTime - expectedIn) / 60000) : 0;
        
        const checkOutTime = new Date(`${dateStr}T${checkOut}`);
        const expectedOut = new Date(`${dateStr}T17:30:00`);
        earlyMinutes = checkOutTime < expectedOut ? Math.round((expectedOut - checkOutTime) / 60000) : 0;
      }

      await conn.query(
        `INSERT INTO attendance (
          user_id, date, check_in, check_out, work_hours, late_minutes, early_minutes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.user_id,
          dateStr,
          checkIn,
          checkOut,
          workHours || 0,
          lateMinutes || 0,
          earlyMinutes || 0,
          statusConfig.status,
        ]
      );

      seededCount++;
    }
  }

  console.log(`[Server] Attendance seeding completed! Seeded ${seededCount} records for ${users.length} users across ${weekDates.length} days`);
}

export { seedAttendance };
