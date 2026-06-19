import { PUBLIC_HOLIDAYS } from "../consts/holidayConsts.js";

/**
 * Helper: Calculate number of workdays between two dates (inclusive)
 * Excludes Saturdays, Sundays, and Public Holidays.
 */
function calculateWorkdays(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (isNaN(start) || isNaN(end)) return 0;
  
  let count = 0;
  let current = new Date(start);
  current.setHours(0, 0, 0, 0);
  
  const normalizedEnd = new Date(end);
  normalizedEnd.setHours(0, 0, 0, 0);

  while (current <= normalizedEnd) {
    const dayOfWeek = current.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; 
    
    const dateStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(current.getDate()).padStart(2, "0")}`;
    const isHoliday = PUBLIC_HOLIDAYS.includes(dateStr);

    if (!isWeekend && !isHoliday) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}

/**
 * Seeds leave balance records by calculating real used days from approved leaves.
 * @param {Object} conn - Database connection
 */
async function seedLeaveBalance(conn) {
  console.log("[Server] Calculating smart leave balances...");
  
  const currentYear = new Date().getFullYear();
  const [users] = await conn.query("SELECT user_id, name FROM users");

  for (const user of users) {
    // 1. Calculate total used days from APPROVED leaves in current year
    const [approvedLeaves] = await conn.query(
      `SELECT start_date, end_date 
       FROM leaves 
       WHERE worker_id = ? AND status = 'APPROVED' AND YEAR(start_date) = ?`,
      [user.user_id, currentYear]
    );

    let totalUsed = 0;
    for (const leave of approvedLeaves) {
      totalUsed += calculateWorkdays(leave.start_date, leave.end_date);
    }

    // 2. Check if balance record exists
    const [[existing]] = await conn.query(
      "SELECT leave_balance_id FROM leave_balance WHERE user_id = ? AND year = ?",
      [user.user_id, currentYear]
    );

    if (existing) {
      // Update existing record
      await conn.query(
        "UPDATE leave_balance SET used_days = ?, note = ? WHERE leave_balance_id = ?",
        [totalUsed, "Synchronized with approved leaves", existing.leave_balance_id]
      );
    } else {
      // Insert new record
      await conn.query(
        "INSERT INTO leave_balance (user_id, year, used_days, total_days, note) VALUES (?, ?, ?, ?, ?)",
        [user.user_id, currentYear, totalUsed, 21.00, "Initial synchronized balance"]
      );
    }
  }

  console.log("[Server] Leave balance synchronization completed!");
}

export { seedLeaveBalance };
