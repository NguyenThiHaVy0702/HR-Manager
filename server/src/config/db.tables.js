const basicColumns = `
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP
    DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
`;

const tables = [
  {
    name: "departments",
    sql: `
      CREATE TABLE IF NOT EXISTS departments (
        department_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        description VARCHAR(255) DEFAULT NULL,
        ${basicColumns}
      );
    `,
  },
  {
    name: "roles",
    sql: `
      CREATE TABLE IF NOT EXISTS roles (
        role_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        role_name VARCHAR(50) NOT NULL UNIQUE,
        ${basicColumns}
      );
    `,
  },
  {
    name: "accounts",
    sql: `
      CREATE TABLE IF NOT EXISTS accounts (
        account_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT FALSE,
        is_deleted BOOLEAN DEFAULT FALSE,
        verification_token VARCHAR(255) DEFAULT NULL,
        verification_expire TIMESTAMP NULL DEFAULT NULL,
        reset_password_token VARCHAR(255) DEFAULT NULL,
        reset_password_expired_at VARCHAR(255) DEFAULT NULL,
        ${basicColumns}
      );
    `,
  },
  {
    name: "users",
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        user_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        account_id INT UNSIGNED UNIQUE,
        name VARCHAR(50) NOT NULL,
        avatar TEXT DEFAULT NULL,
        phone_num VARCHAR(50) DEFAULT NULL,
        private_mail VARCHAR(100) DEFAULT NULL,
        address VARCHAR(255) DEFAULT NULL,
        marital_status ENUM('SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED') DEFAULT NULL,
        department_id INT UNSIGNED DEFAULT NULL,
        employment_type ENUM('Full-Time', 'Part-Time', 'Internship', 'Freelance') DEFAULT 'Full-Time',
        work_model ENUM('On-Site', 'Remote', 'Hybrid') DEFAULT 'On-Site',
        ${basicColumns},

        FOREIGN KEY (account_id)
          REFERENCES accounts(account_id)
          ON DELETE SET NULL,

        FOREIGN KEY (department_id)
          REFERENCES departments(department_id)
          ON DELETE SET NULL
      );
    `,
  },
  {
    name: "users_roles",
    sql: `
      CREATE TABLE IF NOT EXISTS users_roles (
        user_id INT UNSIGNED NOT NULL,
        role_id INT UNSIGNED NOT NULL,

        PRIMARY KEY (user_id, role_id),

        FOREIGN KEY (user_id)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        FOREIGN KEY (role_id)
          REFERENCES roles(role_id)
          ON DELETE CASCADE
      );
    `,
  },
  {
    name: "tasks",
    sql: `
      CREATE TABLE IF NOT EXISTS tasks (
        task_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        assigned_by INT UNSIGNED NOT NULL,
        assigned_to INT UNSIGNED NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
        priority ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') DEFAULT 'MEDIUM',
        ${basicColumns},

        FOREIGN KEY (assigned_by)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        FOREIGN KEY (assigned_to)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        INDEX idx_tasks_assigned_by (assigned_by),
        INDEX idx_tasks_assigned_to (assigned_to),
        INDEX idx_tasks_status (status)
      );
    `,
  },
  {
    name: "task_progress",
    sql: `
      CREATE TABLE IF NOT EXISTS task_progress (
        progress_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        task_id INT UNSIGNED UNIQUE NOT NULL,
        start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        due_date TIMESTAMP NULL DEFAULT NULL,
        estimate_hr DECIMAL(10,2) DEFAULT NULL,
        actual_hr DECIMAL(10,2) DEFAULT NULL,
        quality DECIMAL(5,2) DEFAULT NULL,
        ${basicColumns},

        FOREIGN KEY (task_id)
          REFERENCES tasks(task_id)
          ON DELETE CASCADE
      );
    `,
  },
  {
    name: "leaves",
    sql: `
      CREATE TABLE IF NOT EXISTS leaves (
        leave_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        worker_id INT UNSIGNED NOT NULL,
        leave_type ENUM('ANNUAL', 'SICK', 'CASUAL', 'OTHER') NOT NULL DEFAULT 'ANNUAL',
        reason VARCHAR(255) DEFAULT NULL,
        start_date DATE NULL DEFAULT NULL,
        end_date DATE NULL DEFAULT NULL,
        status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
        approve_by INT UNSIGNED DEFAULT NULL,
        ${basicColumns},

        FOREIGN KEY (worker_id)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        FOREIGN KEY (approve_by)
          REFERENCES users(user_id)
          ON DELETE SET NULL,

        INDEX idx_leaves_worker (worker_id),
        INDEX idx_leaves_status (status)
      );
    `,
  },
  {
    name: "attendance",
    sql: `
    CREATE TABLE IF NOT EXISTS attendance (
      attendance_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

      user_id INT UNSIGNED NOT NULL,
      date DATE NOT NULL,

      check_in TIME DEFAULT NULL,
      check_out TIME DEFAULT NULL,

      work_hours DECIMAL(5,2) DEFAULT NULL,
      late_minutes INT DEFAULT 0,
      early_minutes INT DEFAULT 0,

      status ENUM('PRESENT', 'LATE', 'ABSENT') DEFAULT 'ABSENT',

      note VARCHAR(255) DEFAULT NULL,

      ${basicColumns},

      FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

      UNIQUE KEY unique_user_date (user_id, date),

      INDEX idx_attendance_user (user_id),
      INDEX idx_attendance_date (date)
    );
  `,
  },
  {
    name: "recruitment_jobs",
    sql: `
      CREATE TABLE IF NOT EXISTS recruitment_jobs (
        job_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        job_code VARCHAR(30) NOT NULL UNIQUE,
        title VARCHAR(100) NOT NULL,
        department_id INT UNSIGNED DEFAULT NULL,
        employment_type ENUM('Full-Time', 'Part-Time', 'Internship', 'Contract') DEFAULT 'Full-Time',
        workplace_type ENUM('On-site', 'Remote', 'Hybrid') DEFAULT 'On-site',
        vacancies INT UNSIGNED NOT NULL DEFAULT 1,
        status ENUM('OPEN', 'CLOSED', 'DRAFT') DEFAULT 'OPEN',
        experience_level VARCHAR(50) DEFAULT NULL,
        location VARCHAR(100) DEFAULT NULL,
        description TEXT DEFAULT NULL,
        published_at DATE DEFAULT NULL,
        closing_at DATE DEFAULT NULL,
        ${basicColumns},

        FOREIGN KEY (department_id)
          REFERENCES departments(department_id)
          ON DELETE SET NULL,

        INDEX idx_recruitment_jobs_department (department_id),
        INDEX idx_recruitment_jobs_status (status)
      );
    `,
  },
  {
    name: "recruitment_applicants",
    sql: `
      CREATE TABLE IF NOT EXISTS recruitment_applicants (
        applicant_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        job_id INT UNSIGNED NOT NULL,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL,
        phone_num VARCHAR(30) DEFAULT NULL,
        stage ENUM(
          'APPLICATION_RECEIVED',
          'INTERVIEW_SCHEDULED',
          'FINAL_INTERVIEW',
          'TEST_COMPLETED',
          'OFFER_SENT',
          'HIRED',
          'REJECTED'
        ) DEFAULT 'APPLICATION_RECEIVED',
        source ENUM(
          'Job Portal',
          'Company Website',
          'Employee Referral',
          'Social Media (LinkedIn)',
          'Agency'
        ) DEFAULT 'Job Portal',
        applied_date DATE NOT NULL,
        resume_score DECIMAL(5,2) DEFAULT NULL,
        notes VARCHAR(255) DEFAULT NULL,
        cover_letter TEXT DEFAULT NULL,
        cv_url       VARCHAR(500) DEFAULT NULL,
        ${basicColumns},

        FOREIGN KEY (job_id)
          REFERENCES recruitment_jobs(job_id)
          ON DELETE CASCADE,

        INDEX idx_recruitment_applicants_job (job_id),
        INDEX idx_recruitment_applicants_stage (stage),
        INDEX idx_recruitment_applicants_applied_date (applied_date)
      );
    `,
  },
  {
    name: "recruitment_interviews",
    sql: `
      CREATE TABLE IF NOT EXISTS recruitment_interviews (
        interview_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        applicant_id INT UNSIGNED NOT NULL,
        interview_title VARCHAR(100) NOT NULL,
        interview_type ENUM('Screening', 'Online Test', 'HR Interview', 'Final Interview') DEFAULT 'Screening',
        interview_date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        interviewer_name VARCHAR(100) DEFAULT NULL,
        status ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED') DEFAULT 'SCHEDULED',
        ${basicColumns},

        FOREIGN KEY (applicant_id)
          REFERENCES recruitment_applicants(applicant_id)
          ON DELETE CASCADE,

        INDEX idx_recruitment_interviews_applicant (applicant_id),
        INDEX idx_recruitment_interviews_date (interview_date),
        INDEX idx_recruitment_interviews_status (status)
      );
    `,
  },
  {
    name: "calendar_events",
    sql: `
      CREATE TABLE IF NOT EXISTS calendar_events (
        event_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT DEFAULT NULL,
        category VARCHAR(50) DEFAULT 'Meeting',
        color VARCHAR(20) DEFAULT NULL,
        start_time DATETIME NOT NULL,
        end_time DATETIME NOT NULL,
        type ENUM('company', 'department', 'task', 'personal') NOT NULL,
        target_role ENUM('ALL', 'ADMIN', 'HR', 'MANAGER', 'EMPLOYEE') DEFAULT 'ALL',
        department_id INT UNSIGNED DEFAULT NULL,
        created_by INT UNSIGNED NOT NULL,
        assigned_to JSON DEFAULT NULL,
        applicant_id INT UNSIGNED DEFAULT NULL,
        is_completed BOOLEAN DEFAULT FALSE,
        ${basicColumns},

        FOREIGN KEY (department_id)
          REFERENCES departments(department_id)
          ON DELETE SET NULL,

        FOREIGN KEY (created_by)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        FOREIGN KEY (applicant_id)
          REFERENCES recruitment_applicants(applicant_id)
          ON DELETE SET NULL,

        INDEX idx_calendar_events_type (type),
        INDEX idx_calendar_events_start_time (start_time),
        INDEX idx_calendar_events_department (department_id),
        INDEX idx_calendar_events_created_by (created_by),
        INDEX idx_calendar_events_applicant (applicant_id)
      );
    `,
  },
  {
    name: "projects",
    sql: `
      CREATE TABLE IF NOT EXISTS projects (
        project_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        status ENUM('ACTIVE', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED') DEFAULT 'ACTIVE',
        created_by INT UNSIGNED NOT NULL,
        ${basicColumns},

        FOREIGN KEY (created_by)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        INDEX idx_projects_status (status),
        INDEX idx_projects_created_by (created_by)
      );
    `,
  },
  {
    name: "projects_users",
    sql: `
      CREATE TABLE IF NOT EXISTS projects_users (
        project_id INT UNSIGNED NOT NULL,
        user_id INT UNSIGNED NOT NULL,
        project_role ENUM('MANAGER', 'MEMBER', 'VIEWER') DEFAULT 'MEMBER',

        PRIMARY KEY (project_id, user_id),

        FOREIGN KEY (project_id)
          REFERENCES projects(project_id)
          ON DELETE CASCADE,

        FOREIGN KEY (user_id)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        INDEX idx_projects_users_user (user_id)
      );
    `,
  },

  {
    name: "leave_balance",
    sql: `
      CREATE TABLE IF NOT EXISTS leave_balance (
        leave_balance_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        year INT NOT NULL DEFAULT ${new Date().getFullYear()},
        total_days DECIMAL(5,2) NOT NULL DEFAULT 21.00,
        used_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
        available_days DECIMAL(5,2) GENERATED ALWAYS AS (total_days - used_days) STORED,
        note VARCHAR(255) DEFAULT NULL,
        ${basicColumns},

        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_year (user_id, year),
        INDEX idx_leave_balance_user_year (user_id, year)
      );
    `,
  },
  {
    name: "user_settings",
    sql: `
      CREATE TABLE IF NOT EXISTS user_settings (
        user_id INT UNSIGNED NOT NULL PRIMARY KEY,
        dark_mode TINYINT(1) NOT NULL DEFAULT 0,
        language VARCHAR(8) NOT NULL DEFAULT 'en-US',
        notify_email TINYINT(1) NOT NULL DEFAULT 1,
        notify_push TINYINT(1) NOT NULL DEFAULT 1,
        notify_weekly TINYINT(1) NOT NULL DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        CONSTRAINT fk_user_settings_user
          FOREIGN KEY (user_id)
          REFERENCES users(user_id)
          ON DELETE CASCADE
      );
    `,
  },
  {
    name: "notifications",
    sql: `
      CREATE TABLE IF NOT EXISTS notifications (
        notification_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id         INT UNSIGNED NOT NULL,
        title           VARCHAR(150) NOT NULL,
        message         VARCHAR(500) NOT NULL,
        type            VARCHAR(40) NOT NULL DEFAULT 'system',
        link            VARCHAR(255) DEFAULT NULL,
        is_read         BOOLEAN NOT NULL DEFAULT FALSE,
        ${basicColumns},

        FOREIGN KEY (user_id)
          REFERENCES users(user_id)
          ON DELETE CASCADE,

        INDEX idx_notifications_user_unread (user_id, is_read, created_at)
      );
    `,
  },
];

export default tables;
