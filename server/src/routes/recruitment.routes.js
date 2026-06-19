import { Router } from "express";
import JobsController from "../controllers/recruitment.controller.js";
import { authenticate } from "../middlewares/authentication.middleware.js";
import { authorize } from "../middlewares/authorization.middleware.js";
import {
  LEVEL_FOUR_ROLE,
  LEVEL_THREE_ROLE,
  LEVEL_FIVE_ROLE,
} from "../consts/globalConstants.js";
import { createJobDTO, updateJobDTO, applicantStageDTO } from "../dtos/recruitment.dto.js";
import { cvUpload } from "../middlewares/cv.upload.middleware.js";

const router = Router();
const jobsController = new JobsController();

router.use(authenticate, authorize(LEVEL_FIVE_ROLE, LEVEL_FOUR_ROLE, LEVEL_THREE_ROLE));
router.get("/departments", jobsController.getDepartments);
router.get("/dashboard", jobsController.getDashboard);
router.get("/applicants", jobsController.getApplicants);
router.patch("/applicants/:id/stage", applicantStageDTO, jobsController.updateApplicantStage);

router.get("/applicants/:id", jobsController.getApplicantById);
router.patch("/applicants/:id", jobsController.updateApplicantContent);
router.post(
  "/applicants/:id/cv",
  (req, res, next) => {
    cvUpload.single("cv")(req, res, (err) => {
      if (!err) return next();
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File too large (max 10 MB)" });
      }
      if (err.message === "UNSUPPORTED_FILE_TYPE") {
        return res
          .status(415)
          .json({ message: "Only PDF or DOCX files are accepted" });
      }
      return next(err);
    });
  },
  jobsController.uploadApplicantCv,
);
router.delete("/applicants/:id/cv", jobsController.deleteApplicantCv);

router.get("/:id", jobsController.getJobById);
router.get("/", jobsController.getVacancies);
router.post("/", createJobDTO, jobsController.createJob);
router.patch("/:id", updateJobDTO, jobsController.updateJob);
router.delete("/:id", jobsController.deleteJob);

export default router;
