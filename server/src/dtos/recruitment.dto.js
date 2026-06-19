import { body, validationResult } from "express-validator";

const STAGE_VALUES = [
  "APPLICATION_RECEIVED",
  "INTERVIEW_SCHEDULED",
  "FINAL_INTERVIEW",
  "TEST_COMPLETED",
  "OFFER_SENT",
  "HIRED",
  "REJECTED",
];

const EMPLOYMENT_TYPE_VALUES = [
  "Full-Time",
  "Part-Time",
  "Internship",
  "Contract",
];
const WORKPLACE_TYPE_VALUES = ["On-site", "Remote", "Hybrid"];
const STATUS_VALUES = ["DRAFT", "OPEN", "CLOSED"];

const createJobDTO = [
  // jobCode
  body("jobCode")
    .trim()
    .notEmpty()
    .withMessage("Job code is required")
    .isLength({ max: 50 })
    .withMessage("Job code must be at most 50 characters"),

  // title
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 255 })
    .withMessage("Title must be at most 255 characters"),

  // departmentId
  body("departmentId")
    .notEmpty()
    .withMessage("Department ID is required")
    .isInt({ min: 1 })
    .withMessage("Department ID must be a positive integer"),

  // employmentType
  body("employmentType")
    .notEmpty()
    .withMessage("Employment type is required")
    .isIn(EMPLOYMENT_TYPE_VALUES)
    .withMessage(
      `Employment type must be one of: ${EMPLOYMENT_TYPE_VALUES.join(", ")}`,
    ),

  // workplaceType
  body("workplaceType")
    .notEmpty()
    .withMessage("Workplace type is required")
    .isIn(WORKPLACE_TYPE_VALUES)
    .withMessage(
      `Workplace type must be one of: ${WORKPLACE_TYPE_VALUES.join(", ")}`,
    ),

  // vacancies
  body("vacancies")
    .optional({ nullable: true })
    .isInt({ min: 0 })
    .withMessage("Vacancies must be a non-negative integer"),

  // status
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(STATUS_VALUES)
    .withMessage(`Status must be one of: ${STATUS_VALUES.join(", ")}`),

  // experienceLevel (optional)
  body("experienceLevel")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage("Experience level must be at most 100 characters"),

  // location (optional)
  body("location")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 255 })
    .withMessage("Location must be at most 255 characters"),

  // description (optional)
  body("description")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage("Description must be at most 5000 characters"),

  // publishedAt (optional)
  body("publishedAt")
    // .optional({ nullable: true, checkFalsy: true })
    .notEmpty()
    .withMessage("Published date must not be blank")
    .isISO8601()
    .withMessage("Published date must be a valid ISO 8601 date"),

  // closingAt (optional)
  body("closingAt")
    // .optional({ nullable: true, checkFalsy: true })
    .notEmpty()
    .withMessage("Closing date must not be blank")
    .isISO8601()
    .withMessage("Closing date must be a valid ISO 8601 date")
    .custom((value, { req }) => {
      const publishedAt = req.body.publishedAt;
      if (publishedAt && value) {
        const published = new Date(publishedAt);
        const closing = new Date(value);
        if (closing < published) {
          throw new Error("Closing date must be on or after published date");
        }
      }
      return true;
    }),

  // handle validation result
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: errors.array()[0].msg,
      });
    }
    next();
  },
];

const updateJobDTO = [
  // jobCode (optional)
  body("jobCode")
    .optional({ checkFalsy: true })
    .trim()
    .notEmpty()
    .withMessage("Job code cannot be empty")
    .isLength({ max: 50 })
    .withMessage("Job code must be at most 50 characters"),

  // title (optional)
  body("title")
    .optional({ checkFalsy: true })
    .trim()
    .notEmpty()
    .withMessage("Title cannot be empty")
    .isLength({ max: 255 })
    .withMessage("Title must be at most 255 characters"),

  // departmentId (optional)
  body("departmentId")
    .optional({ checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage("Department ID must be a positive integer"),

  // employmentType (optional)
  body("employmentType")
    .optional({ checkFalsy: true })
    .isIn(EMPLOYMENT_TYPE_VALUES)
    .withMessage(`Employment type must be one of: ${EMPLOYMENT_TYPE_VALUES.join(", ")}`),

  // workplaceType (optional)
  body("workplaceType")
    .optional({ checkFalsy: true })
    .isIn(WORKPLACE_TYPE_VALUES)
    .withMessage(`Workplace type must be one of: ${WORKPLACE_TYPE_VALUES.join(", ")}`),

  // vacancies (optional)
  body("vacancies")
    .optional({ nullable: true })
    .isInt({ min: 0 })
    .withMessage("Vacancies must be a non-negative integer"),

  // status (optional)
  body("status")
    .optional({ checkFalsy: true })
    .isIn(STATUS_VALUES)
    .withMessage(`Status must be one of: ${STATUS_VALUES.join(", ")}`),

  // experienceLevel (optional)
  body("experienceLevel")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage("Experience level must be at most 100 characters"),

  // location (optional)
  body("location")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 255 })
    .withMessage("Location must be at most 255 characters"),

  // description (optional)
  body("description")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage("Description must be at most 5000 characters"),

  // publishedAt (optional)
  body("publishedAt")
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage("Published date must be a valid ISO 8601 date"),

  // closingAt (optional)
  body("closingAt")
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage("Closing date must be a valid ISO 8601 date")
    .custom((value, { req }) => {
      const publishedAt = req.body.publishedAt;
      if (publishedAt && value) {
        const published = new Date(publishedAt);
        const closing = new Date(value);
        if (closing < published) {
          throw new Error("Closing date must be on or after published date");
        }
      }
      return true;
    }),

  // handle validation result
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: errors.array()[0].msg,
      });
    }
    next();
  },
];

const applicantStageDTO = [
  // stage
  body("stage")
    .notEmpty()
    .withMessage("Stage is required")
    .isIn(STAGE_VALUES)
    .withMessage(`Stage must be one of: ${STAGE_VALUES.join(", ")}`),

  // handle validation result
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: errors.array()[0].msg,
      });
    }
    next();
  },
];

export { createJobDTO, updateJobDTO, applicantStageDTO };
