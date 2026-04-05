const recordModel = require("../models/record.model");

function listRecords(req, res, next) {
  try {
    const { page = 1, limit = 20, type, category, startDate, endDate, search } = req.query;
    const result = recordModel.findAll({
      page: parseInt(page),
      limit: Math.min(parseInt(limit), 100),
      type,
      category,
      startDate,
      endDate,
      search,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

function getRecord(req, res, next) {
  try {
    const record = recordModel.findById(parseInt(req.params.id));
    if (!record) return res.status(404).json({ error: "Record not found" });
    res.json({ record });
  } catch (err) {
    next(err);
  }
}

function createRecord(req, res, next) {
  try {
    const { amount, type, category, date, notes } = req.body;
    const record = recordModel.create({
      amount: parseFloat(amount),
      type,
      category,
      date,
      notes,
      created_by: req.user.id,
    });
    res.status(201).json({ message: "Record created successfully", record });
  } catch (err) {
    next(err);
  }
}

function updateRecord(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const existing = recordModel.findById(id);
    if (!existing) return res.status(404).json({ error: "Record not found" });

    const fields = {};
    const allowed = ["amount", "type", "category", "date", "notes"];
    for (const key of allowed) {
      if (req.body[key] !== undefined) fields[key] = req.body[key];
    }

    if (fields.amount) fields.amount = parseFloat(fields.amount);

    const updated = recordModel.update(id, fields);
    res.json({ message: "Record updated successfully", record: updated });
  } catch (err) {
    next(err);
  }
}

function deleteRecord(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const existing = recordModel.findById(id);
    if (!existing) return res.status(404).json({ error: "Record not found" });

    const deleted = recordModel.softDelete(id);
    if (!deleted) return res.status(400).json({ error: "Could not delete record" });

    res.json({ message: "Record deleted successfully" });
  } catch (err) {
    next(err);
  }
}

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
