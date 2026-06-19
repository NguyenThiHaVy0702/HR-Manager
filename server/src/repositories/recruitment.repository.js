import { getPool } from "../config/db.config.js";
import { getPagingMeta } from "../utils/pagination.utils.js";

class RecruitmentRepository {
  constructor() {
    this.pool = getPool();
  }

  async createJob(jobData) {
    const fields = [
      "job_code",
      "title",
      "department_id",
      "employment_type",
      "workplace_type",
      "vacancies",
      "status",
      "experience_level",
      "location",
      "description",
      "published_at",
      "closing_at",
    ];

    const values = fields.map((field) => jobData[field] ?? null);
    const placeholders = fields.map(() => "?").join(", ");

    const [result] = await this.pool.query(
      `
        INSERT INTO recruitment_jobs (${fields.join(", ")})
        VALUES (${placeholders})
      `,
      values,
    );

    return this.getJobById(result.insertId);
  }

  /**
   * Insert a new applicant row.
   * @param {Object} data
   * @param {number} data.job_id
   * @param {string} data.full_name
   * @param {string} data.email
   * @param {string|null} [data.phone_num]
   * @param {string} data.applied_date - YYYY-MM-DD
   * @param {string|null} [data.cover_letter]
   * @param {string|null} [data.cv_url]
   * @param {string} [data.source]
   * @returns {Promise<number>} new applicant_id
   */
  async createApplicant(data) {
    const [result] = await this.pool.query(
      `
        INSERT INTO recruitment_applicants
          (job_id, full_name, email, phone_num, source, applied_date, cover_letter, cv_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        data.job_id,
        data.full_name,
        data.email,
        data.phone_num || null,
        data.source || "Company Website",
        data.applied_date,
        data.cover_letter || null,
        data.cv_url || null,
      ],
    );
    return result.insertId;
  }

  async getJobById(jobId) {
    const [rows] = await this.pool.query(
      `
        SELECT
          j.job_id AS id,
          j.job_code AS jobCode,
          j.title,
          j.department_id AS departmentId,
          j.employment_type AS employmentType,
          j.workplace_type AS workplaceType,
          j.vacancies,
          j.status,
          j.experience_level AS experienceLevel,
          j.location,
          j.description,
          j.published_at AS publishedAt,
          j.closing_at AS closingAt,
          d.name AS department,
          COUNT(a.applicant_id) AS applicantCount,
          SUM(CASE WHEN a.stage = 'HIRED' THEN 1 ELSE 0 END) AS hiredCount
        FROM recruitment_jobs j
        LEFT JOIN departments d ON d.department_id = j.department_id
        LEFT JOIN recruitment_applicants a ON a.job_id = j.job_id
        WHERE j.job_id = ?
        GROUP BY
          j.job_id,
          j.job_code,
          j.title,
          j.department_id,
          j.employment_type,
          j.workplace_type,
          j.vacancies,
          j.status,
          j.experience_level,
          j.location,
          j.description,
          j.published_at,
          j.closing_at,
          d.name
        LIMIT 1
      `,
      [jobId],
    );

    return rows[0] || null;
  }

  async updateJob(jobId, jobData) {
    const fieldMap = {
      job_code: jobData.job_code,
      title: jobData.title,
      department_id: jobData.department_id,
      employment_type: jobData.employment_type,
      workplace_type: jobData.workplace_type,
      vacancies: jobData.vacancies,
      status: jobData.status,
      experience_level: jobData.experience_level,
      location: jobData.location,
      description: jobData.description,
      published_at: jobData.published_at,
      closing_at: jobData.closing_at,
    };

    const fields = Object.entries(fieldMap).filter(([, value]) => value !== undefined);
    if (!fields.length) return false;

    const setClause = fields.map(([field]) => `${field} = ?`).join(", ");
    const values = fields.map(([, value]) => value);

    const [result] = await this.pool.query(
      `
        UPDATE recruitment_jobs
        SET ${setClause}, updated_at = NOW()
        WHERE job_id = ?
      `,
      [...values, jobId],
    );

    return result.affectedRows > 0;
  }

  async deleteJob(jobId) {
    const [result] = await this.pool.query(
      `DELETE FROM recruitment_jobs WHERE job_id = ?`,
      [jobId],
    );

    return result.affectedRows > 0;
  }

  async getDepartments() {
    const [rows] = await this.pool.query(
      `
        SELECT department_id AS id, name
        FROM departments
        ORDER BY name ASC
      `,
    );

    return rows;
  }

  async getOverviewCounts() {
    const [[row]] = await this.pool.query(
      `
        SELECT
          COUNT(*) AS totalApplicants,
          SUM(
            CASE
              WHEN stage IN (
                'INTERVIEW_SCHEDULED',
                'FINAL_INTERVIEW',
                'TEST_COMPLETED',
                'OFFER_SENT',
                'HIRED'
              ) THEN 1
              ELSE 0
            END
          ) AS interviewedApplicants,
          SUM(CASE WHEN stage = 'HIRED' THEN 1 ELSE 0 END) AS hiredApplicants
        FROM recruitment_applicants
      `,
    );

    return row;
  }

  async getOpenJobsCount() {
    const [[row]] = await this.pool.query(
      `SELECT COUNT(*) AS openJobs FROM recruitment_jobs WHERE status = 'OPEN'`,
    );
    return Number(row?.openJobs || 0);
  }

  async getDashboardJobs(limit = 50) {
    const [rows] = await this.pool.query(
      `
        SELECT
          j.job_id AS id,
          j.job_code AS jobCode,
          j.title,
          j.department_id AS departmentId,
          j.employment_type AS employmentType,
          j.workplace_type AS workplaceType,
          j.vacancies,
          j.status,
          j.experience_level AS experienceLevel,
          j.location,
          j.description,
          j.published_at AS publishedAt,
          j.closing_at AS closingAt,
          d.name AS department,
          COUNT(a.applicant_id) AS applicantCount,
          SUM(CASE WHEN a.stage = 'HIRED' THEN 1 ELSE 0 END) AS hiredCount
        FROM recruitment_jobs j
        LEFT JOIN departments d ON d.department_id = j.department_id
        LEFT JOIN recruitment_applicants a ON a.job_id = j.job_id
        GROUP BY
          j.job_id,
          j.job_code,
          j.title,
          j.department_id,
          j.employment_type,
          j.workplace_type,
          j.vacancies,
          j.status,
          j.experience_level,
          j.location,
          j.description,
          j.published_at,
          j.closing_at,
          d.name
        ORDER BY
          CASE j.status
            WHEN 'OPEN' THEN 0
            WHEN 'DRAFT' THEN 1
            ELSE 2
          END,
          j.created_at DESC,
          j.job_id DESC
        LIMIT ?
      `,
      [limit],
    );

    return rows;
  }

  async getJobs({ page, limit, offset, employmentType }) {
    const filters = [];
    const params = [];

    if (employmentType && employmentType !== "All") {
      filters.push("j.employment_type = ?");
      params.push(employmentType);
    }

    const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";

    const [[countRow]] = await this.pool.query(
      `
        SELECT COUNT(*) AS total
        FROM recruitment_jobs j
        ${whereClause}
      `,
      params,
    );

    const [rows] = await this.pool.query(
      `
        SELECT
          j.job_id AS id,
          j.job_code AS jobCode,
          j.title,
          j.department_id AS departmentId,
          j.employment_type AS employmentType,
          j.workplace_type AS workplaceType,
          j.vacancies,
          j.status,
          j.experience_level AS experienceLevel,
          j.location,
          j.description,
          j.published_at AS publishedAt,
          j.closing_at AS closingAt,
          d.name AS department,
          COUNT(a.applicant_id) AS applicantCount,
          SUM(CASE WHEN a.stage = 'HIRED' THEN 1 ELSE 0 END) AS hiredCount
        FROM recruitment_jobs j
        LEFT JOIN departments d ON d.department_id = j.department_id
        LEFT JOIN recruitment_applicants a ON a.job_id = j.job_id
        ${whereClause}
        GROUP BY
          j.job_id,
          j.job_code,
          j.title,
          j.department_id,
          j.employment_type,
          j.workplace_type,
          j.vacancies,
          j.status,
          j.experience_level,
          j.location,
          j.description,
          j.published_at,
          j.closing_at,
          d.name
        ORDER BY
          CASE j.status
            WHEN 'OPEN' THEN 0
            WHEN 'DRAFT' THEN 1
            ELSE 2
          END,
          j.created_at DESC,
          j.job_id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
    );

    return {
      rows,
      meta: getPagingMeta({
        page,
        limit,
        total: Number(countRow.total || 0),
      }),
    };
  }

  async getApplicationTrend() {
    const [rows] = await this.pool.query(
      `
        SELECT
          DATE_FORMAT(applied_date, '%Y-%m') AS monthKey,
          COUNT(*) AS total
        FROM recruitment_applicants
        WHERE applied_date >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
        GROUP BY DATE_FORMAT(applied_date, '%Y-%m')
        ORDER BY monthKey
      `,
    );

    return rows;
  }

  async getApplicantSources() {
    const [rows] = await this.pool.query(
      `
        SELECT source, COUNT(*) AS total
        FROM recruitment_applicants
        GROUP BY source
        ORDER BY total DESC, source ASC
      `,
    );

    return rows;
  }

  async getApplicationsByDepartment() {
    const [rows] = await this.pool.query(
      `
        SELECT
          COALESCE(d.name, 'Unassigned') AS department,
          COUNT(*) AS total
        FROM recruitment_applicants a
        INNER JOIN recruitment_jobs j ON j.job_id = a.job_id
        LEFT JOIN departments d ON d.department_id = j.department_id
        GROUP BY COALESCE(d.name, 'Unassigned')
        ORDER BY total DESC, department ASC
      `,
    );

    return rows;
  }

  async getRecentApplicants(limit = 6) {
    const [rows] = await this.pool.query(
      `
        SELECT
          a.applicant_id AS id,
          a.full_name AS fullName,
          a.email,
          a.stage,
          a.applied_date AS appliedDate,
          a.source,
          j.title AS jobTitle,
          j.employment_type AS employmentType,
          j.workplace_type AS workplaceType,
          d.name AS department
        FROM recruitment_applicants a
        INNER JOIN recruitment_jobs j ON j.job_id = a.job_id
        LEFT JOIN departments d ON d.department_id = j.department_id
        ORDER BY a.applied_date DESC, a.applicant_id DESC
        LIMIT ?
      `,
      [limit],
    );

    return rows;
  }

  async getApplicants({ page, limit, offset, stage, jobId }) {
    const filters = [];
    const params = [];

    if (stage && stage !== "All") {
      filters.push("a.stage = ?");
      params.push(stage);
    }

    if (jobId) {
      filters.push("a.job_id = ?");
      params.push(jobId);
    }

    const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";

    const [[countRow]] = await this.pool.query(
      `
        SELECT COUNT(*) AS total
        FROM recruitment_applicants a
        ${whereClause}
      `,
      params,
    );

    const [rows] = await this.pool.query(
      `
        SELECT
          a.applicant_id AS id,
          a.full_name AS fullName,
          a.email,
          a.phone_num AS phoneNumber,
          a.stage,
          a.source,
          a.applied_date AS appliedDate,
          a.resume_score AS resumeScore,
          a.notes,
          j.job_id AS jobId,
          j.title AS jobTitle,
          j.job_code AS jobCode,
          j.description AS jobDescription,
          j.employment_type AS employmentType,
          j.workplace_type AS workplaceType,
          d.name AS department
        FROM recruitment_applicants a
        INNER JOIN recruitment_jobs j ON j.job_id = a.job_id
        LEFT JOIN departments d ON d.department_id = j.department_id
        ${whereClause}
        ORDER BY a.applied_date DESC, a.applicant_id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
    );

    return {
      rows,
      meta: getPagingMeta({
        page,
        limit,
        total: Number(countRow.total || 0),
      }),
    };
  }

  async getUpcomingSchedules(user, limit = 10) {
    const { user_id: userId, role, department_id: departmentId } = user || {};

    const [rows] = await this.pool.query(
      `
        SELECT
          e.event_id AS id,
          e.title,
          e.category AS interviewType,
          e.start_time AS startTime,
          e.end_time AS endTime,
          e.description,
          a.full_name AS applicantName,
          j.title AS jobTitle
        FROM calendar_events e
        LEFT JOIN recruitment_applicants a ON a.applicant_id = e.applicant_id
        LEFT JOIN recruitment_jobs j ON j.job_id = a.job_id
        WHERE (
          -- Filter for visible events (same as main calendar)
             (e.type = 'company' AND (e.target_role = 'ALL' OR e.target_role = ?))
          OR (e.type = 'department' AND e.department_id = ?)
          OR (e.type = 'personal' AND e.created_by = ?)
          OR (e.type = 'task' AND (e.assigned_to = ? OR e.created_by = ?))
        )
        AND e.start_time >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
        AND e.start_time < DATE_ADD(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), INTERVAL 14 DAY)
        ORDER BY e.start_time ASC
        LIMIT ?
      `,
      [role, departmentId, userId, userId, userId, limit],
    );

    return rows;
  }
  async updateApplicantStage(applicantId, stage) {
    const [result] = await this.pool.query(
      `
        UPDATE recruitment_applicants
        SET stage = ?, updated_at = NOW()
        WHERE applicant_id = ?
      `,
      [stage, applicantId],
    );

    return result.affectedRows > 0;
  }

  async getApplicantById(id) {
    const [[row]] = await this.pool.query(
      `
        SELECT
          a.applicant_id    AS id,
          a.job_id          AS jobId,
          a.full_name       AS fullName,
          a.email,
          a.phone_num       AS phoneNumber,
          a.stage,
          a.source,
          a.applied_date    AS appliedDate,
          a.resume_score    AS resumeScore,
          a.notes,
          a.cover_letter    AS coverLetter,
          a.cv_url          AS cvUrl,
          j.title           AS jobTitle,
          j.employment_type AS employmentType,
          j.workplace_type  AS workplaceType,
          d.name            AS department
        FROM recruitment_applicants a
        INNER JOIN recruitment_jobs j ON j.job_id = a.job_id
        LEFT JOIN departments d ON d.department_id = j.department_id
        WHERE a.applicant_id = ?
        LIMIT 1
      `,
      [id],
    );
    return row || null;
  }

  async updateApplicantFields(id, fields) {
    const allowed = ["notes", "cover_letter", "cv_url"];
    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (fields[key] !== undefined) {
        sets.push(`${key} = ?`);
        params.push(fields[key]);
      }
    }
    if (!sets.length) return null;
    params.push(id);
    await this.pool.query(
      `UPDATE recruitment_applicants SET ${sets.join(", ")}, updated_at = NOW() WHERE applicant_id = ?`,
      params,
    );
    return this.getApplicantById(id);
  }
}

export default RecruitmentRepository;
