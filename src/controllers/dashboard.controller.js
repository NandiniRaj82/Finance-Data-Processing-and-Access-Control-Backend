const recordModel = require("../models/record.model");

function getSummary(req, res, next) {
  try {
    const { startDate, endDate } = req.query;
    const summary = recordModel.getSummary({ startDate, endDate });
    res.json(summary);
  } catch (err) {
    next(err);
  }
}

function getWeeklyTrends(req, res, next) {
  try {
    const trends = recordModel.getWeeklyTrends();
    res.json({ weekly_trends: trends });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSummary, getWeeklyTrends };
