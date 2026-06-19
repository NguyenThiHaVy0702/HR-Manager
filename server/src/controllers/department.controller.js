import DepartmentRepository from "../repositories/department.repository.js";

const departmentRepository = new DepartmentRepository();

class DepartmentController {
  /**
   * Get all departments
   */
  async getAllDepartments(req, res) {
    try {
      // BaseRepository.findAll(limit, offset)
      // We want all, so use a large limit
      const result = await departmentRepository.findAll(100, 0);
      return res.status(200).json(result.rows);
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  }
}

export default DepartmentController;
