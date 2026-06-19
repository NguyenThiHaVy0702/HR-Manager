import BaseRepository from "./base.repository.js";

class RolesRepository extends BaseRepository {
  constructor() {
    super("roles");
  }

  async getRoleByName(roleName) {
    const [row] = await this.pool.query(
      "SELECT * FROM roles WHERE role_name= ?",
      [roleName],
    );
    return row[0];
  }
  async getRoleById(id) {
    const [row] = await this.pool.query("SELECT * FROM roles WHERE role_id = ?", [id]);
    return row[0];
  }
}

export default RolesRepository;
