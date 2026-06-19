import { body, validationResult } from "express-validator";

/** Validation for submitting a leave request */
const createLeaveDTO = [
  body("reason")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Reason cannot exceed 500 characters"),

  body("start_date")
    .notEmpty()
    .withMessage("Start date is required")
    .isISO8601()
    .withMessage("Invalid start date format (YYYY-MM-DD expected)"),

  body("end_date")
    .notEmpty()
    .withMessage("End date is required")
    .isISO8601()
    .withMessage("Invalid end date format (YYYY-MM-DD expected)")
    .custom((value, { req }) => {
      if (req.body.start_date && value) {
        if (new Date(value) < new Date(req.body.start_date)) {
          throw new Error("End date must be on or after start date");
        }
      }
      return true;
    }),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    next();
  },
];

/** Validation for updating a leave's content (not status) */
const updateLeaveDTO = [
  body("reason")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Reason cannot exceed 500 characters"),

  body("start_date")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Invalid start date format"),

  body("end_date")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Invalid end date format")
    .custom((value, { req }) => {
      if (req.body.start_date && value) {
        if (new Date(value) < new Date(req.body.start_date)) {
          throw new Error("End date must be on or after start date");
        }
      }
      return true;
    }),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    next();
  },
];

/** Validation for admin review (approve / reject) */
const reviewLeaveDTO = [
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(["APPROVED", "REJECTED"])
    .withMessage("Status must be APPROVED or REJECTED"),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    next();
  },
];

export { createLeaveDTO, updateLeaveDTO, reviewLeaveDTO };
