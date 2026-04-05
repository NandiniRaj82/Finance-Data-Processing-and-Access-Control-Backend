const express = require("express");
const { body, query } = require("express-validator");
const userController = require("../controllers/user.controller");
const { authenticate, authorize } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  authorize("admin"),
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
    query("role").optional().isIn(["viewer", "analyst", "admin"]).withMessage("Invalid role"),
    query("status").optional().isIn(["active", "inactive"]).withMessage("Invalid status"),
  ],
  validate,
  userController.listUsers
);

router.get("/:id", authorize("admin"), userController.getUser);

router.post(
  "/",
  authorize("admin"),
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("role")
      .isIn(["viewer", "analyst", "admin"])
      .withMessage("Role must be viewer, analyst, or admin"),
  ],
  validate,
  userController.createUser
);

router.patch(
  "/:id",
  authorize("admin"),
  [
    body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
    body("email").optional().isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("role")
      .optional()
      .isIn(["viewer", "analyst", "admin"])
      .withMessage("Role must be viewer, analyst, or admin"),
    body("status")
      .optional()
      .isIn(["active", "inactive"])
      .withMessage("Status must be active or inactive"),
    body("password")
      .optional()
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  validate,
  userController.updateUser
);

router.patch("/:id/deactivate", authorize("admin"), userController.deactivateUser);

module.exports = router;
