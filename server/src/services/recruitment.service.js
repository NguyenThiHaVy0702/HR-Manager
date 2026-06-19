import RecruitmentRepository from "../repositories/recruitment.repository.js";
import { getPagination } from "../utils/pagination.utils.js";
import { uploadRawBuffer, destroyRawAsset } from "./upload.service.js";

const STAGE_LABELS = {
  APPLICATION_RECEIVED: "Application Received",
  INTERVIEW_SCHEDULED: "Interview Scheduled",
  FINAL_INTERVIEW: "Final Interview",
  TEST_COMPLETED: "Test Completed",
  OFFER_SENT: "Offer Sent",
  HIRED: "Hired",
  REJECTED: "Rejected",
};

class RecruitmentService {
  constructor() {
    this.recruitmentRepo = new RecruitmentRepository();
  }

  normalizeJobPayload(payload, { partial = false } = {}) {
    const normalized = {};

    if (!partial || payload.jobCode !== undefined) {
      normalized.job_code = payload.jobCode?.trim() || null;
    }
    if (!partial || payload.title !== undefined) {
      normalized.title = payload.title?.trim() || null;
    }
    if (!partial || payload.departmentId !== undefined) {
      normalized.department_id = payload.departmentId || null;
    }
    if (!partial || payload.employmentType !== undefined) {
      normalized.employment_type = payload.employmentType;
    }
    if (!partial || payload.workplaceType !== undefined) {
      normalized.workplace_type = payload.workplaceType;
    }
    if (!partial || payload.vacancies !== undefined) {
      normalized.vacancies = Number(payload.vacancies || 0);
    }
    if (!partial || payload.status !== undefined) {
      normalized.status = payload.status;
    }
    if (!partial || payload.experienceLevel !== undefined) {
      normalized.experience_level = payload.experienceLevel?.trim() || null;
    }
    if (!partial || payload.location !== undefined) {
      normalized.location = payload.location?.trim() || null;
    }
    if (!partial || payload.description !== undefined) {
      normalized.description = payload.description?.trim() || null;
    }
    if (!partial || payload.publishedAt !== undefined) {
      normalized.published_at = payload.publishedAt || null;
    }
    if (!partial || payload.closingAt !== undefined) {
      normalized.closing_at = payload.closingAt || null;
    }

    return normalized;
  }

  validateJobPayload(payload, { partial = false } = {}) {
    const requiredFields = [
      ["jobCode", payload.jobCode],
      ["title", payload.title],
      ["employmentType", payload.employmentType],
      ["workplaceType", payload.workplaceType],
      ["status", payload.status],
    ];

    if (!partial) {
      requiredFields.forEach(([field, value]) => {
        if (!value) throw new Error(`Missing required field: ${field}`);
      });
    }

    if (
      payload.vacancies !== undefined &&
      (!Number.isFinite(Number(payload.vacancies)) || Number(payload.vacancies) < 0)
    ) {
      throw new Error("Vacancies must be a non-negative number");
    }

    if (payload.publishedAt && payload.closingAt) {
      const publishedAt = new Date(payload.publishedAt);
      const closingAt = new Date(payload.closingAt);
      if (closingAt < publishedAt) {
        throw new Error("Closing date must be on or after published date");
      }
    }
  }

  formatPercent(value, total) {
    if (!total) return "0.0%";
    return `${((Number(value || 0) / Number(total)) * 100).toFixed(1)}%`;
  }

  formatMonthLabel(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      year: "numeric",
    }).format(new Date(year, month - 1, 1));
  }

  buildRecentMonthSeries(rows) {
    const monthlyMap = new Map(
      rows.map((row) => [row.monthKey, Number(row.total)]),
    );
    const series = [];
    const now = new Date();

    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1,
      ).padStart(2, "0")}`;
      series.push({
        monthKey,
        label: this.formatMonthLabel(monthKey),
        total: monthlyMap.get(monthKey) || 0,
      });
    }

    return series;
  }

  buildInitials(name) {
    return String(name || "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }

  formatDate(dateValue, options) {
    return new Intl.DateTimeFormat("en-US", options).format(new Date(dateValue));
  }

  formatTime(timeValue) {
    if (!timeValue) return "";
    let date;
    if (timeValue instanceof Date) {
      date = timeValue;
    } else {
      const [hours, minutes] = String(timeValue).split(":");
      date = new Date();
      date.setHours(Number(hours), Number(minutes), 0, 0);
    }

    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  getDaysUntil(dateValue) {
    if (!dateValue) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateValue);
    target.setHours(0, 0, 0, 0);
    return Math.round((target - today) / (24 * 60 * 60 * 1000));
  }

  enhanceJob(job) {
    const applicantCount = Number(job.applicantCount || 0);
    const hiredCount = Number(job.hiredCount || 0);
    const vacancies = Number(job.vacancies || 0);
    const daysUntilClose = this.getDaysUntil(job.closingAt);

    return {
      ...job,
      vacancies,
      applicantCount,
      hiredCount,
      applicantPerOpening: vacancies ? (applicantCount / vacancies).toFixed(1) : "0.0",
      closingAtLabel: job.closingAt
        ? this.formatDate(job.closingAt, {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : null,
      publishedAtLabel: job.publishedAt
        ? this.formatDate(job.publishedAt, {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : null,
      daysUntilClose,
      isClosingSoon:
        daysUntilClose !== null && daysUntilClose >= 0 && daysUntilClose <= 7,
    };
  }

  buildApplicantInfoStatus(applicant) {
    const requiredFields = [
      applicant.fullName,
      applicant.email,
      applicant.phoneNumber,
      applicant.jobTitle,
      applicant.source,
    ];

    const filledFields = requiredFields.filter(Boolean).length;

    return {
      isComplete: filledFields === requiredFields.length,
      filledFields,
      totalFields: requiredFields.length,
    };
  }

  async getDashboardData(user) {
    const [
      overviewCounts,
      openJobsCount,
      activeJobs,
      trendRows,
      sourceRows,
      departmentRows,
      applicantRows,
    ] = await Promise.all([
      this.recruitmentRepo.getOverviewCounts(),
      this.recruitmentRepo.getOpenJobsCount(),
      this.recruitmentRepo.getDashboardJobs(),
      this.recruitmentRepo.getApplicationTrend(),
      this.recruitmentRepo.getApplicantSources(),
      this.recruitmentRepo.getApplicationsByDepartment(),
      this.recruitmentRepo.getRecentApplicants(),
    ]);

    const schedulesRaw = await this.recruitmentRepo.getUpcomingSchedules(user);

    const totalApplicants = Number(overviewCounts.totalApplicants || 0);
    const interviewedApplicants = Number(
      overviewCounts.interviewedApplicants || 0,
    );
    const hiredApplicants = Number(overviewCounts.hiredApplicants || 0);
    const enhancedJobs = activeJobs.map((job) => this.enhanceJob(job));
    const openJobs = enhancedJobs.filter((job) => job.status === "OPEN");
    const draftJobs = enhancedJobs.filter((job) => job.status === "DRAFT");
    const closedJobs = enhancedJobs.filter((job) => job.status === "CLOSED");
    const closingSoonJobs = enhancedJobs.filter((job) => job.isClosingSoon);
    const totalOpenings = enhancedJobs.reduce(
      (sum, job) => sum + Number(job.vacancies || 0),
      0,
    );

    return {
      overview: {
        totalApplicants,
        interviewedApplicants,
        hiredApplicants,
        openJobs: openJobsCount,
        draftJobs: draftJobs.length,
        closedJobs: closedJobs.length,
        closingSoonJobs: closingSoonJobs.length,
        totalOpenings,
        interviewedRate: this.formatPercent(
          interviewedApplicants,
          totalApplicants,
        ),
        hiredRate: this.formatPercent(hiredApplicants, totalApplicants),
      },
      currentVacancies: enhancedJobs,
      applicationTrend: this.buildRecentMonthSeries(trendRows),
      applicantResources: sourceRows.map((item) => ({
        source: item.source,
        total: Number(item.total || 0),
        percent: this.formatPercent(item.total, totalApplicants),
      })),
      applicationsByDepartment: departmentRows.map((item) => ({
        department: item.department,
        total: Number(item.total || 0),
      })),
      applicants: applicantRows.map((applicant) => ({
        ...applicant,
        stageLabel: STAGE_LABELS[applicant.stage] || applicant.stage,
        appliedDateLabel: this.formatDate(applicant.appliedDate, {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        initials: this.buildInitials(applicant.fullName),
      })),
      schedules: schedulesRaw.map((s) => ({
        ...s,
        startTimeLabel: this.formatTime(s.startTime),
        endTimeLabel: this.formatTime(s.endTime),
        applicantName: s.applicantName 
          ? `${s.applicantName} • ${s.jobTitle || 'N/A'}` 
          : null
      })),
    };
  }

  async getVacancies(query) {
    const pagination = getPagination(query, { defaultLimit: 6, maxLimit: 50 });
    const result = await this.recruitmentRepo.getJobs({
      ...pagination,
      employmentType: query.type || query.employmentType,
    });

    return {
      data: result.rows.map((job) => this.enhanceJob(job)),
      meta: result.meta,
    };
  }

  async getDepartments() {
    return this.recruitmentRepo.getDepartments();
  }

  async getJobById(jobId) {
    const job = await this.recruitmentRepo.getJobById(jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    return this.enhanceJob(job);
  }

  async createJob(payload) {
    this.validateJobPayload(payload);
    return this.recruitmentRepo.createJob(
      this.normalizeJobPayload(payload),
    );
  }

  async updateJob(jobId, payload) {
    this.validateJobPayload(payload, { partial: true });
    const success = await this.recruitmentRepo.updateJob(
      jobId,
      this.normalizeJobPayload(payload, { partial: true }),
    );

    if (!success) {
      throw new Error("Job not found or no changes made");
    }

    return this.recruitmentRepo.getJobById(jobId);
  }

  async deleteJob(jobId) {
    const success = await this.recruitmentRepo.deleteJob(jobId);
    if (!success) {
      throw new Error("Job not found");
    }

    return true;
  }

  async getApplicants(query) {
    const pagination = getPagination(query, { defaultLimit: 6, maxLimit: 50 });
    const result = await this.recruitmentRepo.getApplicants({
      ...pagination,
      stage: query.stage,
      jobId: query.jobId,
    });

    return {
      data: result.rows.map((applicant) => {
        const infoStatus = this.buildApplicantInfoStatus(applicant);

        return {
          ...applicant,
          infoStatus,
          stageLabel: STAGE_LABELS[applicant.stage] || applicant.stage,
          appliedDateLabel: this.formatDate(applicant.appliedDate, {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          initials: this.buildInitials(applicant.fullName),
        };
      }),
      meta: result.meta,
    };
  }
  async updateApplicantStage(applicantId, stage) {
    if (!STAGE_LABELS[stage]) {
      throw new Error(`Invalid stage: ${stage}`);
    }

    const success = await this.recruitmentRepo.updateApplicantStage(applicantId, stage);
    if (!success) {
      throw new Error("Applicant not found or no changes made");
    }

    return true;
  }

  async getApplicantById(id) {
    const row = await this.recruitmentRepo.getApplicantById(id);
    if (!row) throw new Error("Applicant not found");
    return {
      ...row,
      stageLabel: STAGE_LABELS[row.stage] || row.stage,
    };
  }

  // cvUrl is intentionally excluded; uploadApplicantCv / deleteApplicantCv own that field.
  async updateApplicantContent(id, { notes, coverLetter }) {
    if (notes === undefined && coverLetter === undefined) {
      throw new Error("No updatable fields provided");
    }
    const fields = {};
    if (notes !== undefined) fields.notes = notes;
    if (coverLetter !== undefined) fields.cover_letter = coverLetter;
    const updated = await this.recruitmentRepo.updateApplicantFields(id, fields);
    if (!updated) throw new Error("Applicant not found");
    return {
      ...updated,
      stageLabel: STAGE_LABELS[updated.stage] || updated.stage,
    };
  }

  extractCloudinaryPublicId(secureUrl) {
    if (!secureUrl) return null;
    const match = secureUrl.match(/\/upload\/(?:v\d+\/)?(.+)$/);
    return match ? match[1].replace(/\.[a-zA-Z0-9]+$/, "") : null;
  }

  async uploadApplicantCv(id, file) {
    if (!file?.buffer?.length) throw new Error("CV file is required");

    const existing = await this.recruitmentRepo.getApplicantById(id);
    if (!existing) throw new Error("Applicant not found");

    const folder = "hr-manager/cv";
    const publicId = `${id}-${Date.now()}`;
    const { secureUrl } = await uploadRawBuffer(file.buffer, folder, publicId);

    try {
      await this.recruitmentRepo.updateApplicantFields(id, { cv_url: secureUrl });
    } catch (err) {
      // best-effort cleanup of the newly uploaded asset before re-throwing
      await destroyRawAsset(`${folder}/${publicId}`);
      throw err;
    }

    if (existing.cvUrl) {
      const oldPublicId = this.extractCloudinaryPublicId(existing.cvUrl);
      if (oldPublicId) await destroyRawAsset(oldPublicId);
    }

    return this.getApplicantById(id);
  }

  async deleteApplicantCv(id) {
    const existing = await this.recruitmentRepo.getApplicantById(id);
    if (!existing) throw new Error("Applicant not found");
    if (!existing.cvUrl) return this.getApplicantById(id);

    const publicId = this.extractCloudinaryPublicId(existing.cvUrl);
    await this.recruitmentRepo.updateApplicantFields(id, { cv_url: null });
    if (publicId) await destroyRawAsset(publicId);

    return this.getApplicantById(id);
  }
}

export default RecruitmentService;
