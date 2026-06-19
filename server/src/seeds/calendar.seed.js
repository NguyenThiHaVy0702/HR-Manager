/**
 * Seeds calendar events with role-based logic
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedCalendarEvents(conn) {
  try {
    // Clear existing events to avoid duplicates
    await conn.query("DELETE FROM calendar_events");

    // Helper to get users by role
    const getUsersByRole = async (roleName) => {
      const [rows] = await conn.query(
        `SELECT u.user_id, u.department_id 
         FROM users u 
         JOIN users_roles ur ON u.user_id = ur.user_id 
         JOIN roles r ON ur.role_id = r.role_id 
         WHERE r.role_name = ?`,
        [roleName]
      );
      return rows;
    };

    const admins = await getUsersByRole("ADMIN");
    const hrUsers = await getUsersByRole("HR");
    const managers = await getUsersByRole("MANAGER");
    const employees = await getUsersByRole("EMPLOYEE");

    // Fallback if roles don't have users
    const adminUser = admins[0] || hrUsers[0] || { user_id: 1, department_id: 1 };
    const managerUser = managers[0] || adminUser;
    const employeeUser = employees[0] || managerUser;
    const itLead = managers.find(m => m.department_id === 2) || managers[0] || adminUser; // Assuming Dept 2 is IT

    const now = new Date();
    const createDateAtTime = (monthOffset, dayOffset, hour, minute = 0) => {
      const date = new Date(now);
      date.setMonth(date.getMonth() + monthOffset, now.getDate() + dayOffset);
      date.setHours(hour, minute, 0, 0);
      return date;
    };

    const events = [
      {
        title: "Monthly Town Hall",
        description: "Company-wide updates and Q&A session with the CEO.",
        category: "Meeting",
        color: "#3b82f6",
        start_time: createDateAtTime(0, 6, 9, 0),
        end_time: createDateAtTime(0, 6, 11, 0),
        type: "company",
        target_role: "ALL",
        department_id: null,
        created_by: adminUser.user_id,
      },
      {
        title: "Independence Day Holiday",
        description: "National holiday - Office closed.",
        category: "Holiday",
        color: "#f43f5e",
        start_time: createDateAtTime(1, 2, 0, 0),
        end_time: createDateAtTime(1, 2, 23, 59),
        type: "company",
        target_role: "ALL",
        department_id: null,
        created_by: adminUser.user_id,
      },
      {
        title: "IT Team Weekly Sync",
        description: "Progress updates and blocker removals for the IT team.",
        category: "Meeting",
        color: "#3b82f6",
        start_time: createDateAtTime(0, 0, 10, 0),
        end_time: createDateAtTime(0, 0, 11, 0),
        type: "department",
        target_role: "ALL",
        department_id: itLead.department_id,
        created_by: itLead.user_id,
      },
      {
        title: "Annual HR Compliance Review",
        description: "Review and update employee handbooks.",
        category: "Meeting",
        color: "#10b981",
        start_time: createDateAtTime(0, 0, 14, 0),
        end_time: createDateAtTime(0, 0, 16, 0),
        type: "task",
        target_role: "EMPLOYEE",
        department_id: null,
        created_by: adminUser.user_id,
        assigned_to: (employees[0] || adminUser).user_id,
        is_completed: false,
      },
      // === Next-week schedule ===
      {
        title: "Sprint Planning",
        description: "Kick off the new sprint, review backlog and assign tasks.",
        category: "Meeting",
        color: "#3b82f6",
        start_time: createDateAtTime(0, 1, 9, 30),
        end_time: createDateAtTime(0, 1, 11, 0),
        type: "department",
        target_role: "ALL",
        department_id: itLead.department_id,
        created_by: itLead.user_id,
      },
      {
        title: "Q2 Budget Review",
        description: "Finance walkthrough of Q2 budget vs. actuals.",
        category: "Meeting",
        color: "#10b981",
        start_time: createDateAtTime(0, 2, 14, 0),
        end_time: createDateAtTime(0, 2, 15, 30),
        type: "company",
        target_role: "MANAGER",
        department_id: null,
        created_by: adminUser.user_id,
      },
      {
        title: "Submit Timesheets",
        description: "Submit your weekly timesheet before EOD.",
        category: "Reminder",
        color: "#f59e0b",
        start_time: createDateAtTime(0, 3, 16, 0),
        end_time: createDateAtTime(0, 3, 17, 0),
        type: "task",
        target_role: "EMPLOYEE",
        department_id: null,
        created_by: managerUser.user_id,
        assigned_to: (employees[0] || adminUser).user_id,
        is_completed: false,
      },
      {
        title: "1:1 Career Check-in",
        description: "Quarterly career conversation with your manager.",
        category: "Meeting",
        color: "#8b5cf6",
        start_time: createDateAtTime(0, 4, 10, 0),
        end_time: createDateAtTime(0, 4, 10, 45),
        type: "task",
        target_role: "EMPLOYEE",
        department_id: null,
        created_by: managerUser.user_id,
        assigned_to: (employees[0] || adminUser).user_id,
        is_completed: false,
      },
      {
        title: "Lunch & Learn: AI in HR",
        description: "Brown-bag session with the data team on practical AI use cases.",
        category: "Training",
        color: "#06b6d4",
        start_time: createDateAtTime(0, 4, 12, 0),
        end_time: createDateAtTime(0, 4, 13, 0),
        type: "company",
        target_role: "ALL",
        department_id: null,
        created_by: adminUser.user_id,
      },
      {
        title: "All-Hands Demo Day",
        description: "Engineering teams demo what shipped this sprint.",
        category: "Meeting",
        color: "#3b82f6",
        start_time: createDateAtTime(0, 5, 15, 0),
        end_time: createDateAtTime(0, 5, 16, 30),
        type: "company",
        target_role: "ALL",
        department_id: null,
        created_by: adminUser.user_id,
      },
      {
        title: "Office Cleanup Day",
        description: "Volunteer cleanup of shared workspaces.",
        category: "Other",
        color: "#84cc16",
        start_time: createDateAtTime(0, 6, 13, 0),
        end_time: createDateAtTime(0, 6, 16, 0),
        type: "company",
        target_role: "ALL",
        department_id: null,
        created_by: adminUser.user_id,
      },
      {
        title: "Hiring Sync — Engineering",
        description: "Review pipeline and upcoming interview slots.",
        category: "Meeting",
        color: "#ec4899",
        start_time: createDateAtTime(0, 7, 11, 0),
        end_time: createDateAtTime(0, 7, 12, 0),
        type: "department",
        target_role: "MANAGER",
        department_id: itLead.department_id,
        created_by: itLead.user_id,
      },
      {
        title: "New Employee Orientation",
        description: "Welcoming new members to the team.",
        category: "Orientation",
        color: "#f59e0b",
        start_time: createDateAtTime(0, 2, 8, 30),
        end_time: createDateAtTime(0, 2, 12, 0),
        type: "company",
        target_role: "ALL",
        department_id: null,
        created_by: adminUser.user_id,
      },
      {
        title: "Manager Coaching Session",
        description: "One-on-one coaching session for team leads.",
        category: "Training",
        color: "#8b5cf6",
        start_time: createDateAtTime(0, 12, 15, 0),
        end_time: createDateAtTime(0, 12, 16, 30),
        type: "department",
        target_role: "MANAGER",
        department_id: managerUser.department_id,
        created_by: managerUser.user_id,
      },
      {
        title: "Performance Planning Kickoff",
        description: "Planning session for next month's employee performance review cycle.",
        category: "Meeting",
        color: "#3b82f6",
        start_time: createDateAtTime(1, 4, 9, 30),
        end_time: createDateAtTime(1, 4, 11, 0),
        type: "company",
        target_role: "ALL",
        department_id: null,
        created_by: adminUser.user_id,
      },
    ];

    for (const event of events) {
      if (!event.created_by) continue;

      let assignedToJson = null;
      if (event.assigned_to !== undefined && event.assigned_to !== null) {
        const ids = Array.isArray(event.assigned_to)
          ? event.assigned_to
          : [event.assigned_to];
        assignedToJson = ids.length > 0 ? JSON.stringify(ids) : null;
      }

      await conn.query(
        `INSERT INTO calendar_events
         (title, description, category, color, start_time, end_time, type, target_role, department_id, created_by, assigned_to, is_completed)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          event.title,
          event.description,
          event.category,
          event.color,
          event.start_time,
          event.end_time,
          event.type,
          event.target_role,
          event.department_id,
          event.created_by,
          assignedToJson,
          event.is_completed || false,
        ]
      );
    }

    console.log("[Server] Calendar events seeding completed!");
  } catch (err) {
    console.error("[Server] Calendar events seeding failed:", err.message);
    throw err;
  }
}

export { seedCalendarEvents };
