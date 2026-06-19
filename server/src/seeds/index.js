import { getPool, initDB, setDB } from "../config/db.config.js";
import { seedRoles } from "./roles.seed.js";
import { seedAdmin } from "./admin.seed.js";
import { seedAccounts } from "./accounts.seed.js";
import { seedDepartments } from "./departments.seed.js";
import { seedUsers } from "./users.seed.js";
import { seedUsersRoles } from "./users_roles.seed.js";
import { seedTasks } from "./tasks.seed.js";
import { seedTaskProgress } from "./task_progress.seed.js";
import { seedLeaves } from "./leaves.seed.js";
import { seedAttendance } from "./attendance.seed.js";
import { seedProjects } from "./projects.seed.js";
import { seedProjectsUsers } from "./projects_users.seed.js";
import { seedLeaveBalance } from "./leave_balance.seed.js";
import { seedRecruitment } from "./recruitment.seed.js";
import { seedCalendarEvents } from "./calendar.seed.js";

async function runSeeds() {
  try {
    await initDB();
    const pool = getPool();
    await setDB(pool);
    const conn = await pool.getConnection();

    await conn.beginTransaction();

    await seedRoles(conn);
    await seedAdmin(conn);
    await seedAccounts(conn);
    await seedDepartments(conn);
    await seedUsers(conn);
    await seedUsersRoles(conn);
    await seedTasks(conn);
    await seedTaskProgress(conn);
    await seedLeaves(conn);
    await seedAttendance(conn);
    await seedProjects(conn);
    await seedProjectsUsers(conn);
    await seedLeaveBalance(conn);
    await seedRecruitment(conn);
    await seedCalendarEvents(conn);

    await conn.commit();
    console.log("[Server] All seeds completed successfully");
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

runSeeds();
