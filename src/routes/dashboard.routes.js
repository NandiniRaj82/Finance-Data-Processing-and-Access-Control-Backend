const express = require("express");
const { query } = require("express-validator");
const dashboardController = require("../controllers/dashboard.controller");
const { authenticate, authorize } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

router.use(authenticate);
router.use(authorize("analyst", "admin"));

router.get(
  "/summary",
  [
    query("startDate").optional().isISO8601().withMessage("startDate must be a valid date"),
    query("endDate").optional().isISO8601().withMessage("endDate must be a valid date"),
  ],
  validate,
  dashboardController.getSummary
);

router.get("/trends/weekly", dashboardController.getWeeklyTrends);

module.exports = router;
