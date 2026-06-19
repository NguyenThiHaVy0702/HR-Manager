import BaseRepository from "./base.repository.js";

/**
 * Repository for task-related database operations
 * @extends BaseRepository
 */
class TaskProgressRepository extends BaseRepository {
  constructor() {
    super("task_progress");
  }

  async getProgressScore(userId, fromDate, toDate) {
    const [rows] = await this.pool.query(
      `
    SELECT 
      AVG(quality) AS avg_quality,
      AVG(
        CASE 
          WHEN actual_hr IS NULL OR estimate_hr IS NULL THEN NULL
          WHEN actual_hr <= estimate_hr THEN 100
          ELSE (estimate_hr / actual_hr) * 100
        END
      ) AS efficiency_score
    FROM ${this.tableName} tp
    JOIN tasks t ON tp.task_id = t.task_id
    WHERE t.assigned_to = ?
      AND tp.created_at BETWEEN ? AND ?
  `,
      [userId, fromDate, toDate],
    );

    const quality = rows[0]?.avg_quality || 0;
    const efficiency = rows[0]?.efficiency_score || 0;

    return quality * 0.6 + efficiency * 0.4;
  }
}

export default TaskProgressRepository;
