import express from "express";
import { PublicApiController } from "../controllers/publicApi.controller.js";
import { cvUpload } from "../middlewares/cv.upload.middleware.js";

const publicApiController = new PublicApiController();

const router = express.Router();


function handleMulterErrors(handler) {
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (!err) return next();
      if (err.message === "UNSUPPORTED_FILE_TYPE") {
        return res
          .status(415)
          .json({ message: "Only PDF or DOCX files are accepted" });
      }
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ message: "CV must be 10 MB or smaller" });
      }
      return res.status(400).json({ message: err.message || "Upload failed" });
    });
  };
}

router.post("/attendance/check-in", publicApiController.checkIn);

router.post(
  "/applicants/submit",
  handleMulterErrors(cvUpload.single("cv")),
  publicApiController.submitApplication,
);

router.post(
  "/applicants/submit/file",
  handleMulterErrors(cvUpload.single("cv")),
  publicApiController.submitCv,
);

router.get("/jobs/:id", publicApiController.getJobById);
router.get("/jobs", publicApiController.getJobs);

export default router;
