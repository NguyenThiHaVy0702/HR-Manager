import RecruitmentService from "../services/recruitment.service.js";

const recruitmentService = new RecruitmentService();

class JobsController {
  async getDepartments(req, res) {
    try {
      const data = await recruitmentService.getDepartments();
      return res.status(200).json({
        message: "Departments retrieved successfully",
        data,
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message || "Failed to retrieve departments",
      });
    }
  }

  async getDashboard(req, res) {
    try {
      const data = await recruitmentService.getDashboardData(req.user);

      return res.status(200).json({
        message: "Recruitment dashboard retrieved successfully",
        data,
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message || "Failed to retrieve recruitment dashboard",
      });
    }
  }

  async getVacancies(req, res) {
    try {
      const result = await recruitmentService.getVacancies(req.query);

      return res.status(200).json({
        message: "Vacancies retrieved successfully",
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message || "Failed to retrieve vacancies",
      });
    }
  }

  async getApplicants(req, res) {
    try {
      const result = await recruitmentService.getApplicants(req.query);

      return res.status(200).json({
        message: "Applicants retrieved successfully",
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message || "Failed to retrieve applicants",
      });
    }
  }

  async getJobById(req, res) {
    try {
      const data = await recruitmentService.getJobById(req.params.id);
      return res.status(200).json({
        message: "Job retrieved successfully",
        data,
      });
    } catch (error) {
      const statusCode = error.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({
        message: error.message || "Failed to retrieve job",
      });
    }
  }

  async createJob(req, res) {
    try {
      const data = await recruitmentService.createJob(req.body);
      return res.status(201).json({
        message: "Job created successfully",
        data,
      });
    } catch (error) {
      return res.status(400).json({
        message: error.message || "Failed to create job",
      });
    }
  }

  async updateJob(req, res) {
    try {
      const data = await recruitmentService.updateJob(req.params.id, req.body);
      return res.status(200).json({
        message: "Job updated successfully",
        data,
      });
    } catch (error) {
      const statusCode = error.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({
        message: error.message || "Failed to update job",
      });
    }
  }

  async deleteJob(req, res) {
    try {
      await recruitmentService.deleteJob(req.params.id);
      return res.status(200).json({
        message: "Job deleted successfully",
      });
    } catch (error) {
      const statusCode = error.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({
        message: error.message || "Failed to delete job",
      });
    }
  }
  async updateApplicantStage(req, res) {
    try {
      const { stage } = req.body;
      await recruitmentService.updateApplicantStage(req.params.id, stage);
      return res.status(200).json({
        message: "Applicant stage updated successfully",
      });
    } catch (error) {
      const statusCode = error.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({
        message: error.message || "Failed to update applicant stage",
      });
    }
  }

  async getApplicantById(req, res) {
    try {
      const data = await recruitmentService.getApplicantById(req.params.id);
      return res.status(200).json({
        message: "Applicant retrieved successfully",
        data,
      });
    } catch (error) {
      const statusCode = error.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({
        message: error.message || "Failed to retrieve applicant",
      });
    }
  }

  async updateApplicantContent(req, res) {
    try {
      const data = await recruitmentService.updateApplicantContent(
        req.params.id,
        req.body,
      );
      return res.status(200).json({
        message: "Applicant updated successfully",
        data,
      });
    } catch (error) {
      const statusCode = error.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({
        message: error.message || "Failed to update applicant",
      });
    }
  }

  async uploadApplicantCv(req, res) {
    try {
      const data = await recruitmentService.uploadApplicantCv(
        req.params.id,
        req.file,
      );
      return res.status(200).json({
        message: "CV uploaded successfully",
        data,
      });
    } catch (error) {
      const message = error.message || "Failed to upload CV";
      const statusCode = message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({ message });
    }
  }

  async deleteApplicantCv(req, res) {
    try {
      const data = await recruitmentService.deleteApplicantCv(req.params.id);
      return res.status(200).json({
        message: "CV removed successfully",
        data,
      });
    } catch (error) {
      const message = error.message || "Failed to remove CV";
      const statusCode = message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({ message });
    }
  }
}

export default JobsController;
