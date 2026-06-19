import bcrypt from "bcrypt";

/**
 * Seeds test accounts in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedAccounts(conn) {
  const testAccounts = [
    { email: "hr.manager@test.com", password: "hrpass123" },
    { email: "it.lead@test.com", password: "itpass123" },
    { email: "finance.test@test.com", password: "finance123" },
    { email: "sales.rep@test.com", password: "sales123" },
    { email: "marketing.exec@test.com", password: "market123" },
    { email: "dev.employee@test.com", password: "dev123" },
    { email: "accountant@test.com", password: "acct123" },
    { email: "sales.assist@test.com", password: "assist123" },
    { email: "design.lead@test.com", password: "design123" },
    { email: "designer.one@test.com", password: "design123" },
    { email: "designer.two@test.com", password: "design123" },
  ];

  for (const acc of testAccounts) {
    // Check if exists
    const [[existing]] = await conn.query(
      "SELECT account_id FROM accounts WHERE email = ?",
      [acc.email],
    );

    if (existing) {
      console.log(`Account ${acc.email} already exists, skipping`);
      continue;
    }

    const passwordHash = await bcrypt.hash(acc.password, 10);

    await conn.query(
      `INSERT INTO accounts (email, password, is_active)
       VALUES (?, ?, true)`,
      [acc.email, passwordHash],
    );

    // console.log(`Seeded account: ${acc.email}`);
  }

  console.log("[Server] AccountsPage seeding completed!");
}

export { seedAccounts };
