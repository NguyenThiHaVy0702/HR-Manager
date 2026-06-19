const ROLES = ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER", "EMPLOYEE"];

/**
 * Seeds default roles in the database
 * @param {Object} conn - Database connection
 * @returns {Promise<void>}
 */
async function seedRoles(conn) {
  for (const roleName of ROLES) {
    await conn.query(
      `INSERT INTO roles (role_name)
       SELECT ? FROM DUAL
       WHERE NOT EXISTS (
         SELECT 1 FROM roles WHERE role_name = ?
       )`,
      [roleName, roleName],
    );
  }

  console.log("[Server] Roles seeding completed!");
}

export { seedRoles };
