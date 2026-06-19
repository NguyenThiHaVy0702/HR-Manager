import { body, validationResult } from "express-validator";

/** Validation for creating a calendar event */
const createCalendarDTO = [
  body("title")
    .notEmpty()
    .withMessage("Title is required")
    .trim()
    .isLength({ max: 200 })
    .withMessage("Title cannot exceed 200 characters"),

  body("type")
    .notEmpty()
    .withMessage("Agenda type is required")
    .isIn(["company", "department", "task"])
    .withMessage("Invalid agenda type"),

  body("category")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage("Category is too long"),

  body("start_time")
    .notEmpty()
    .withMessage("Start time is required")
    .isISO8601()
    .withMessage("Invalid start time format"),

  body("end_time")
    .notEmpty()
    .withMessage("End time is required")
    .isISO8601()
    .withMessage("Invalid end time format")
    .custom((value, { req }) => {
      if (req.body.start_time && value) {
        if (new Date(value) <= new Date(req.body.start_time)) {
          throw new Error("End time must be after start time");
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

/** Validation for updating a calendar event */
const updateCalendarDTO = [
  body("title")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Title cannot exceed 200 characters"),

  body("type")
    .optional()
    .isIn(["company", "department", "task"])
    .withMessage("Invalid agenda type"),

  body("start_time")
    .optional()
    .isISO8601()
    .withMessage("Invalid start time format"),

  body("end_time")
    .optional()
    .isISO8601()
    .withMessage("Invalid end time format")
    .custom((value, { req }) => {
      if (req.body.start_time && value) {
        if (new Date(value) <= new Date(req.body.start_time)) {
          throw new Error("End time must be after start time");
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

const toggleTaskDTO = [
  body("is_completed")
    .notEmpty()
    .withMessage("is_completed is required")
    .isBoolean()
    .withMessage("is_completed must be a boolean"),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    next();
  },
];

export { createCalendarDTO, updateCalendarDTO, toggleTaskDTO };
