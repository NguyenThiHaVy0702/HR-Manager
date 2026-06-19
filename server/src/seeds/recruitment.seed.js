async function seedRecruitment(conn) {
  // Look up an actual creator user_id (any ADMIN, falling back to HR or any
  // user) so we don't assume user_id 1 exists.
  const [[creator]] = await conn.query(
    `
    SELECT u.user_id
      FROM users u
      LEFT JOIN users_roles ur ON u.user_id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.role_id
     ORDER BY (r.role_name = 'ADMIN') DESC,
              (r.role_name = 'HR') DESC,
              u.user_id ASC
     LIMIT 1
    `,
  );
  const creatorUserId = creator?.user_id || null;

  const [[hrDepartment]] = await conn.query(
    `SELECT department_id FROM departments WHERE name = ? LIMIT 1`,
    ["Human Resources"],
  );
  const [[salesDepartment]] = await conn.query(
    `SELECT department_id FROM departments WHERE name = ? LIMIT 1`,
    ["Sales"],
  );
  const [[marketingDepartment]] = await conn.query(
    `SELECT department_id FROM departments WHERE name = ? LIMIT 1`,
    ["Marketing"],
  );
  const [[itDepartment]] = await conn.query(
    `SELECT department_id FROM departments WHERE name = ? LIMIT 1`,
    ["Information Technology"],
  );

  const jobs = [
    {
      jobCode: "JD-UI-001",
      title: "UI Designer",
      departmentId: marketingDepartment?.department_id || null,
      employmentType: "Full-Time",
      workplaceType: "Remote",
      vacancies: 18,
      experienceLevel: "Mid-Level",
      location: "Ho Chi Minh City",
      description: "Craft user-first interfaces for internal HR products.",
      publishedAt: "2026-01-05",
      closingAt: "2026-05-30",
    },
    {
      jobCode: "JD-SALES-002",
      title: "Sales Manager",
      departmentId: salesDepartment?.department_id || null,
      employmentType: "Full-Time",
      workplaceType: "On-site",
      vacancies: 15,
      experienceLevel: "Senior",
      location: "Da Nang",
      description: "Lead outbound sales execution for enterprise HR tools.",
      publishedAt: "2026-01-08",
      closingAt: "2026-05-15",
    },
    {
      jobCode: "JD-HR-003",
      title: "HR Assistant",
      departmentId: hrDepartment?.department_id || null,
      employmentType: "Internship",
      workplaceType: "On-site",
      vacancies: 10,
      experienceLevel: "Entry-Level",
      location: "Ho Chi Minh City",
      description: "Support recruiting coordination and employee onboarding.",
      publishedAt: "2026-02-01",
      closingAt: "2026-06-01",
    },
    {
      jobCode: "JD-DATA-004",
      title: "Data Analyst",
      departmentId: itDepartment?.department_id || null,
      employmentType: "Full-Time",
      workplaceType: "Hybrid",
      vacancies: 22,
      experienceLevel: "Mid-Level",
      location: "Hanoi",
      description: "Analyze recruitment funnel metrics and build reports.",
      publishedAt: "2026-02-10",
      closingAt: "2026-06-10",
    },
  ];

  for (const job of jobs) {
    await conn.query(
      `
        INSERT INTO recruitment_jobs (
          job_code,
          title,
          department_id,
          employment_type,
          workplace_type,
          vacancies,
          experience_level,
          location,
          description,
          published_at,
          closing_at
        )
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        FROM DUAL
        WHERE NOT EXISTS (
          SELECT 1 FROM recruitment_jobs WHERE job_code = ?
        )
      `,
      [
        job.jobCode,
        job.title,
        job.departmentId,
        job.employmentType,
        job.workplaceType,
        job.vacancies,
        job.experienceLevel,
        job.location,
        job.description,
        job.publishedAt,
        job.closingAt,
        job.jobCode,
      ],
    );
  }

  const [jobRows] = await conn.query(
    `SELECT job_id, job_code FROM recruitment_jobs WHERE job_code IN (?, ?, ?, ?)`,
    ["JD-UI-001", "JD-SALES-002", "JD-HR-003", "JD-DATA-004"],
  );
  const jobMap = Object.fromEntries(
    jobRows.map((row) => [row.job_code, row.job_id]),
  );

  const applicants = [
    ["William Hartono", "william.hartono@email.com", "0910000001", "INTERVIEW_SCHEDULED", "Job Portal", "2025-11-15", "JD-UI-001"],
    ["Fanny Rizal", "fanny.rizal@email.com", "0910000002", "FINAL_INTERVIEW", "Company Website", "2025-12-12", "JD-SALES-002"],
    ["Lala Wijaya", "lala.wijaya@email.com", "0910000003", "TEST_COMPLETED", "Social Media (LinkedIn)", "2026-01-14", "JD-DATA-004"],
    ["Arifin Maulana", "arifin.maulana@email.com", "0910000004", "INTERVIEW_SCHEDULED", "Employee Referral", "2026-02-13", "JD-HR-003"],
    ["Clara Mentari", "clara.mentari@email.com", "0910000005", "APPLICATION_RECEIVED", "Company Website", "2026-02-10", "JD-HR-003"],
    ["Dina Putri", "dina.putri@email.com", "0910000006", "HIRED", "Job Portal", "2026-03-03", "JD-UI-001"],
    ["Rangga Mahesa", "rangga.mahesa@email.com", "0910000007", "OFFER_SENT", "Employee Referral", "2026-03-09", "JD-SALES-002"],
    ["Nadia Azzahra", "nadia.azzahra@email.com", "0910000008", "FINAL_INTERVIEW", "Job Portal", "2026-03-11", "JD-DATA-004"],
    ["Kevin Pratama", "kevin.pratama@email.com", "0910000009", "APPLICATION_RECEIVED", "Social Media (LinkedIn)", "2026-03-18", "JD-UI-001"],
    ["Maya Salsabila", "maya.salsabila@email.com", "0910000010", "INTERVIEW_SCHEDULED", "Company Website", "2026-03-25", "JD-SALES-002"],
    ["Hendra Saputra", "hendra.saputra@email.com", "0910000011", "APPLICATION_RECEIVED", "Agency", "2026-04-01", "JD-DATA-004"],
    ["Tasya Kamil", "tasya.kamil@email.com", "0910000012", "TEST_COMPLETED", "Job Portal", "2026-04-05", "JD-HR-003"],
    ["Minh Chau", "minh.chau@email.com", "0910000013", "APPLICATION_RECEIVED", "Employee Referral", "2026-04-08", "JD-UI-001"],
    ["Quang Vinh", "quang.vinh@email.com", "0910000014", "FINAL_INTERVIEW", "Company Website", "2026-04-10", "JD-DATA-004"],
    ["Thu Trang", "thu.trang@email.com", "0910000015", "INTERVIEW_SCHEDULED", "Social Media (LinkedIn)", "2026-04-12", "JD-SALES-002"],
  ];

  for (const applicant of applicants) {
    await conn.query(
      `
        INSERT INTO recruitment_applicants (
          job_id,
          full_name,
          email,
          phone_num,
          stage,
          source,
          applied_date
        )
        SELECT ?, ?, ?, ?, ?, ?, ?
        FROM DUAL
        WHERE NOT EXISTS (
          SELECT 1 FROM recruitment_applicants WHERE email = ?
        )
      `,
      [
        jobMap[applicant[6]],
        applicant[0],
        applicant[1],
        applicant[2],
        applicant[3],
        applicant[4],
        applicant[5],
        applicant[1],
      ],
    );
  }

  const [applicantRows] = await conn.query(
    `
      SELECT applicant_id, email
      FROM recruitment_applicants
      WHERE email IN (?, ?, ?, ?)
    `,
    [
      "lala.wijaya@email.com",
      "william.hartono@email.com",
      "arifin.maulana@email.com",
      "fanny.rizal@email.com",
    ],
  );
  const applicantMap = Object.fromEntries(
    applicantRows.map((row) => [row.email, row.applicant_id]),
  );

  const interviews = [
    [
      applicantMap["lala.wijaya@email.com"],
      "Online Test Review",
      "Online Test",
      "2026-04-20",
      "09:45:00",
      "10:15:00",
      "Data Panel",
    ],
    [
      applicantMap["william.hartono@email.com"],
      "First Interview",
      "Screening",
      "2026-04-20",
      "11:00:00",
      "11:30:00",
      "Design Team",
    ],
    [
      applicantMap["arifin.maulana@email.com"],
      "HR Interview",
      "HR Interview",
      "2026-04-20",
      "14:30:00",
      "15:00:00",
      "HRBP Team",
    ],
    [
      applicantMap["fanny.rizal@email.com"],
      "Final Interview",
      "Final Interview",
      "2026-04-20",
      "15:30:00",
      "16:00:00",
      "Sales Director",
    ],
  ];

  for (const interview of interviews) {
    if (!interview[0]) continue;

    // 1. Insert into recruitment_interviews
    await conn.query(
      `
        INSERT INTO recruitment_interviews (
          applicant_id,
          interview_title,
          interview_type,
          interview_date,
          start_time,
          end_time,
          interviewer_name
        )
        SELECT ?, ?, ?, ?, ?, ?, ?
        FROM DUAL
        WHERE NOT EXISTS (
          SELECT 1
          FROM recruitment_interviews
          WHERE applicant_id = ?
            AND interview_date = ?
            AND start_time = ?
        )
      `,
      [
        interview[0],
        interview[1],
        interview[2],
        interview[3],
        interview[4],
        interview[5],
        interview[6],
        interview[0],
        interview[3],
        interview[4],
      ],
    );

    // 2. Sync with calendar_events so it shows up in dashboard schedule
    if (!creatorUserId) {
      console.warn(
        "[Server] Skipping calendar_events sync for interview — no users seeded yet",
      );
      continue;
    }
    await conn.query(
      `
        INSERT INTO calendar_events (
          title,
          description,
          category,
          color,
          start_time,
          end_time,
          type,
          target_role,
          created_by,
          applicant_id
        )
        SELECT ?, ?, ?, ?, ?, ?, 'company', 'HR', ?, ?
        FROM DUAL
        WHERE NOT EXISTS (
          SELECT 1 FROM calendar_events 
          WHERE applicant_id = ? AND start_time = ?
        )
      `,
      [
        interview[1],
        `Interview with ${interview[6]}`,
        interview[2],
        "#47c7b1",
        `${interview[3]} ${interview[4]}`,
        `${interview[3]} ${interview[5]}`,
        creatorUserId,
        interview[0],
        interview[0],
        `${interview[3]} ${interview[4]}`,
      ]
    );
  }

  console.log("[Server] Recruitment seeding completed!");
}

export { seedRecruitment };
