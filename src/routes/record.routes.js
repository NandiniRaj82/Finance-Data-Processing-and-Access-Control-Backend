const express = require("express");
const { body, query } = require("express-validator");
const recordController = require("../controllers/record.controller");
const { authenticate, authorize } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  authorize("viewer", "analyst", "admin"),
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
    query("type").optional().isIn(["income", "expense"]).withMessage("Type must be income or expense"),
    query("startDate").optional().isISO8601().withMessage("startDate must be a valid date (YYYY-MM-DD)"),
    query("endDate").optional().isISO8601().withMessage("endDate must be a valid date (YYYY-MM-DD)"),
  ],
  validate,
  recordController.listRecords
);

router.get("/:id", authorize("viewer", "analyst", "admin"), recordController.getRecord);

router.post(
  "/",
  authorize("admin"),
  [
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
    body("type").isIn(["income", "expense"]).withMessage("Type must be income or expense"),
    body("category").trim().notEmpty().withMessage("Category is required"),
    body("date").isISO8601().withMessage("Date must be a valid date (YYYY-MM-DD)"),
    body("notes").optional().trim(),
  ],
  validate,
  recordController.createRecord
);

router.patch(
  "/:id",
  authorize("admin"),
  [
    body("amount").optional().isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
    body("type").optional().isIn(["income", "expense"]).withMessage("Type must be income or expense"),
    body("category").optional().trim().notEmpty().withMessage("Category cannot be empty"),
    body("date").optional().isISO8601().withMessage("Date must be a valid date (YYYY-MM-DD)"),
    body("notes").optional().trim(),
  ],
  validate,
  recordController.updateRecord
);

router.delete("/:id", authorize("admin"), recordController.deleteRecord);

module.exports = router;
