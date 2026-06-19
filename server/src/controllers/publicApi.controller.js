import AttendanceService from "../services/attendance.service.js";
import UserRepository from "../repositories/user.repository.js";
import RecruitmentRepository from "../repositories/recruitment.repository.js";
import { uploadRawBuffer } from "../services/upload.service.js";

const attendanceService = new AttendanceService();
const userRepository = new UserRepository();
const recruitmentRepository = new RecruitmentRepository();

const todayISO = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toTimeString().slice(0, 8);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const slugify = (str) =>
  String(str || "applicant")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "applicant";

async function uploadCvToCloudinary(file, applicantHint) {
  const safeName = slugify(applicantHint);
  const publicId = `${safeName}-${Date.now()}`;
  const { secureUrl } = await uploadRawBuffer(
    file.buffer,
    "hr-manager/cv",
    publicId,
  );
  return secureUrl;
}

export class PublicApiController {
  checkIn = async (req, res) => {
    try {
      const email = (req.body?.email || "").trim().toLowerCase();
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const found = await userRepository.findIdByEmail(email);
      if (!found) {
        return res.status(404).json({ message: "Employee not found" });
      }

      const date = req.body.date || todayISO();
      const time = req.body.check_in || nowTime();

      const result = await attendanceService.punch({
        userId: found.user_id,
        date,
        time,
        surface: "public",
      });

      const status = result.action === "CHECK_IN" ? 201 : 200;
      return res.status(status).json(result);
    } catch (e) {
      return res
        .status(500)
        .json({ message: e.message || "Failed to record attendance" });
    }
  };

  /**
   * POST /public/applicants/submit
   * Multipart body: job_id, full_name, email, phone_num?, cover_letter?, cv (file, optional)
   * Creates a new applicant row. If a CV file is included, it's uploaded to
   * Cloudinary first and the secure URL is stored on the row.
   */
  submitApplication = async (req, res) => {
    try {
      const jobId = Number(req.body?.job_id);
      const fullName = (req.body?.full_name || "").trim();
      const email = (req.body?.email || "").trim().toLowerCase();
      const phone = (req.body?.phone_num || "").trim() || null;
      const coverLetter = (req.body?.cover_letter || "").trim() || null;

      if (!Number.isInteger(jobId) || jobId <= 0) {
        return res.status(400).json({ message: "Valid job_id is required" });
      }
      if (!fullName) {
        return res.status(400).json({ message: "Full name is required" });
      }
      if (!email || !EMAIL_REGEX.test(email)) {
        return res.status(400).json({ message: "Valid email is required" });
      }

      const job = await recruitmentRepository.getJobById(jobId);
      if (!job || job.status !== "OPEN") {
        return res
          .status(404)
          .json({ message: "This job is not accepting applications" });
      }

      let cvUrl = null;
      if (req.file?.buffer?.length) {
        try {
          cvUrl = await uploadCvToCloudinary(req.file, `${fullName}-${jobId}`);
        } catch (uploadErr) {
          return res.status(502).json({
            message: `CV upload failed: ${uploadErr.message || "unknown"}`,
          });
        }
      }

      const applicantId = await recruitmentRepository.createApplicant({
        job_id: jobId,
        full_name: fullName,
        email,
        phone_num: phone,
        applied_date: todayISO(),
        cover_letter: coverLetter,
        cv_url: cvUrl,
        source: "Company Website",
      });

      return res.status(201).json({
        message: "Application received",
        data: { applicant_id: applicantId, cv_url: cvUrl },
      });
    } catch (err) {
      return res
        .status(500)
        .json({ message: err.message || "Failed to submit application" });
    }
  };

  /**
   * POST /public/applicants/submit/file
   * Multipart body: cv (file)
   * Uploads a CV to Cloudinary and returns the secure URL — for clients that
   * want a two-step "preview the CV before submitting" flow.
   */
  submitCv = async (req, res) => {
    try {
      if (!req.file?.buffer?.length) {
        return res.status(400).json({ message: "CV file is required" });
      }
      const hint = (req.body?.full_name || "applicant").trim();
      const cvUrl = await uploadCvToCloudinary(req.file, hint);
      return res.status(200).json({ data: { cv_url: cvUrl } });
    } catch (err) {
      return res
        .status(500)
        .json({ message: err.message || "Failed to upload CV" });
    }
  };

  /**
   * GET /public/jobs
   * Returns a list of OPEN jobs for the public application form.
   */
  getJobs = async (req, res) => {
    try {
      const result = await recruitmentRepository.getJobs({
        page: 1,
        limit: 200,
        offset: 0,
      });
      const items = (result?.rows || []).filter((j) => j.status === "OPEN");
      const slim = items.map((j) => ({
        id: j.id,
        jobCode: j.jobCode,
        title: j.title,
        department: j.department,
        employmentType: j.employmentType,
        workplaceType: j.workplaceType,
        location: j.location,
        experienceLevel: j.experienceLevel,
        publishedAt: j.publishedAt,
        closingAt: j.closingAt,
      }));
      return res.status(200).json({ data: slim });
    } catch (err) {
      return res
        .status(500)
        .json({ message: err.message || "Failed to load jobs" });
    }
  };

  /**
   * GET /public/jobs/:id
   * Returns a single OPEN job with its description.
   */
  getJobById = async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid job id" });
      }
      const job = await recruitmentRepository.getJobById(id);
      if (!job || job.status !== "OPEN") {
        return res.status(404).json({ message: "Job not found" });
      }
      const { applicantCount, hiredCount, ...slim } = job;
      return res.status(200).json({ data: slim });
    } catch (err) {
      return res
        .status(500)
        .json({ message: err.message || "Failed to load job" });
    }
  };
}
