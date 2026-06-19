/**
 * Seeds test users linked to accounts in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedUsers(conn) {
  const users = [
    {
      account_email: "hr.manager@test.com",
      name: "Nguyen Van HR",
      phone: "0912345678",
      dept_name: "Human Resources",
      marital: "MARRIED",
      emp_type: "Full-Time",
      work_model: "On-Site",
    },
    {
      account_email: "it.lead@test.com",
      name: "Tran Thi IT",
      phone: "0923456789",
      dept_name: "Information Technology",
      marital: "SINGLE",
      emp_type: "Full-Time",
      work_model: "Hybrid",
    },
    {
      account_email: "finance.test@test.com",
      name: "Le Van Finance",
      phone: "0934567890",
      dept_name: "Finance",
      marital: "MARRIED",
      emp_type: "Full-Time",
      work_model: "Remote",
    },
    {
      account_email: "sales.rep@test.com",
      name: "Pham Thi Sales",
      phone: "0945678901",
      dept_name: "Sales",
      marital: "SINGLE",
      emp_type: "Part-Time",
      work_model: "On-Site",
    },
    {
      account_email: "marketing.exec@test.com",
      name: "Hoang Van Marketing",
      phone: "0956789012",
      dept_name: "Marketing",
      marital: "DIVORCED",
      emp_type: "Full-Time",
      work_model: "Remote",
    },
    {
      account_email: "dev.employee@test.com",
      name: "Vu Thi Developer",
      phone: "0967890123",
      dept_name: "Information Technology",
      marital: "SINGLE",
      emp_type: "Internship",
      work_model: "Hybrid",
    },
    {
      account_email: "accountant@test.com",
      name: "Do Van Accountant",
      phone: "0978901234",
      dept_name: "Finance",
      marital: "MARRIED",
      emp_type: "Full-Time",
      work_model: "On-Site",
    },
    {
      account_email: "sales.assist@test.com",
      name: "Bui Thi Assistant",
      phone: "0989012345",
      dept_name: "Sales",
      marital: "SINGLE",
      emp_type: "Freelance",
      work_model: "Remote",
    },
    {
      account_email: "design.lead@test.com",
      name: "Nguyen Design Lead",
      phone: "0990001111",
      dept_name: "Product Design",
      marital: "MARRIED",
      emp_type: "Full-Time",
      work_model: "Remote",
    },
    {
      account_email: "designer.one@test.com",
      name: "Tran Designer One",
      phone: "0990002222",
      dept_name: "Product Design",
      marital: "SINGLE",
      emp_type: "Internship",
      work_model: "On-Site",
    },
    {
      account_email: "designer.two@test.com",
      name: "Le Designer Two",
      phone: "0990003333",
      dept_name: "Product Design",
      marital: "SINGLE",
      emp_type: "Freelance",
      work_model: "Hybrid",
    },
  ];

  for (const user of users) {
    // Get account_id
    const [[account]] = await conn.query(
      "SELECT account_id FROM accounts WHERE email = ?",
      [user.account_email],
    );

    if (!account) {
      console.log(
        `Account ${user.account_email} not found for user ${user.name}`,
      );
      continue;
    }

    // Get department_id
    const [[dept]] = await conn.query(
      "SELECT department_id FROM departments WHERE name = ?",
      [user.dept_name],
    );

    // Check if user exists
    const [[existing]] = await conn.query(
      "SELECT user_id FROM users WHERE account_id = ?",
      [account.account_id],
    );

    if (existing) {
      await conn.query(
        `UPDATE users 
         SET employment_type = ?, work_model = ? 
         WHERE user_id = ?`,
        [user.emp_type, user.work_model, existing.user_id],
      );
      continue;
    }

    await conn.query(
      `INSERT INTO users (account_id, name, phone_num, department_id, marital_status, employment_type, work_model)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        account.account_id,
        user.name,
        user.phone,
        dept ? dept.department_id : null,
        user.marital,
        user.emp_type,
        user.work_model,
      ],
    );
  }

  console.log("[Server] Users seeding completed with diverse data!");
}

export { seedUsers };
