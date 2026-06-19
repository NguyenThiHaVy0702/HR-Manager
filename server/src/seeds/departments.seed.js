import { getPool } from "../config/db.config.js";

/**
 * Seeds default departments in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedDepartments(conn) {
  const departments = [
    {
      name: "Human Resources",
      description: "HR department handling recruitment and employee relations",
    },
    {
      name: "Information Technology",
      description: "IT department managing technical infrastructure",
    },
    {
      name: "Finance",
      description: "Finance department handling accounting and budgeting",
    },
    {
      name: "Sales",
      description: "Sales department responsible for client acquisition",
    },
    {
      name: "Marketing",
      description: "Marketing department handling promotions and branding",
    },
    {
      name: "Product Design",
      description: "Design department creating user experiences and interfaces",
    },
  ];

  for (const dept of departments) {
    await conn.query(
      `INSERT INTO departments (name, description)
       SELECT ?, ? FROM DUAL
       WHERE NOT EXISTS (
         SELECT 1 FROM departments WHERE name = ?
       )`,
      [dept.name, dept.description, dept.name],
    );
  }

  console.log("[Server] Departments seeding completed!");
}

export { seedDepartments };
