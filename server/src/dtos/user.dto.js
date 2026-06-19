import { body, validationResult } from "express-validator";

const MARITAL_STATUS_VALUES = ["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"];

const createUserDTO = [
  // name
  body("name")
    .trim()
    .escape()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters"),

  // email
  body("email")
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),

  // password
  body("password")
    .trim()
    .isStrongPassword({
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 0,
    })
    .withMessage(
      "Password must be at least 8 characters and include uppercase, lowercase, and number",
    ),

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

const updateUserInfoDTO = [
  // name (optional)
  body("name")
    .optional({ checkFalsy: true })
    .trim()
    .escape()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters"),

  // avatar (optional)
  body("avatar")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .custom((value) => {
      if (value.startsWith("data:image/")) return true;
      try {
        new URL(value);
        return true;
      } catch (e) {
        return false;
      }
    })
    .withMessage("Avatar must be a valid external URL or image data"),

  body("phone_num")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 20 })
    .withMessage("Phone number must be at most 20 characters"),

  body("private_mail")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage("Private email must be a valid email")
    .normalizeEmail(),

  body("address")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 255 })
    .withMessage("Address must be at most 255 characters"),

  body("marital_status")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .customSanitizer((value) => value.toUpperCase())
    .isIn(MARITAL_STATUS_VALUES)
    .withMessage("Invalid marital status"),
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

export { createUserDTO, updateUserInfoDTO };
