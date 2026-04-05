const { getDb } = require("../config/database");

function findById(id) {
  const db = getDb();
  return db
    .prepare(
      `SELECT r.*, u.name as created_by_name
       FROM financial_records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE r.id = ? AND r.deleted_at IS NULL`
    )
    .get(id);
}

function findAll({ page = 1, limit = 20, type, category, startDate, endDate, search } = {}) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const conditions = ["r.deleted_at IS NULL"];
  const params = [];

  if (type) {
    conditions.push("r.type = ?");
    params.push(type);
  }

  if (category) {
    conditions.push("r.category = ?");
    params.push(category);
  }

  if (startDate) {
    conditions.push("r.date >= ?");
    params.push(startDate);
  }

  if (endDate) {
    conditions.push("r.date <= ?");
    params.push(endDate);
  }

  if (search) {
    conditions.push("(r.category LIKE ? OR r.notes LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }

  const where = "WHERE " + conditions.join(" AND ");

  const total = db
    .prepare(`SELECT COUNT(*) as count FROM financial_records r ${where}`)
    .get(...params).count;

  const records = db
    .prepare(
      `SELECT r.*, u.name as created_by_name
       FROM financial_records r
       LEFT JOIN users u ON r.created_by = u.id
       ${where}
       ORDER BY r.date DESC, r.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return { records, total, page, limit };
}

function create({ amount, type, category, date, notes, created_by }) {
  const db = getDb();
  const result = db
    .prepare(
      "INSERT INTO financial_records (amount, type, category, date, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(amount, type, category, date, notes || null, created_by);
  return findById(result.lastInsertRowid);
}

function update(id, fields) {
  const db = getDb();
  const allowed = ["amount", "type", "category", "date", "notes"];
  const updates = [];
  const values = [];

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }

  if (updates.length === 0) return findById(id);

  updates.push("updated_at = datetime('now')");
  values.push(id);

  db.prepare(`UPDATE financial_records SET ${updates.join(", ")} WHERE id = ? AND deleted_at IS NULL`).run(...values);
  return findById(id);
}

function softDelete(id) {
  const db = getDb();
  const result = db
    .prepare("UPDATE financial_records SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL")
    .run(id);
  return result.changes > 0;
}

function getSummary({ startDate, endDate } = {}) {
  const db = getDb();
  const conditions = ["deleted_at IS NULL"];
  const params = [];

  if (startDate) {
    conditions.push("date >= ?");
    params.push(startDate);
  }

  if (endDate) {
    conditions.push("date <= ?");
    params.push(endDate);
  }

  const where = "WHERE " + conditions.join(" AND ");

  const totals = db
    .prepare(
      `SELECT
         SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expenses,
         COUNT(*) as total_records
       FROM financial_records ${where}`
    )
    .get(...params);

  const byCategory = db
    .prepare(
      `SELECT category, type, SUM(amount) as total, COUNT(*) as count
       FROM financial_records ${where}
       GROUP BY category, type
       ORDER BY total DESC`
    )
    .all(...params);

  const monthlyTrends = db
    .prepare(
      `SELECT
         strftime('%Y-%m', date) as month,
         SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
       FROM financial_records ${where}
       GROUP BY month
       ORDER BY month DESC
       LIMIT 12`
    )
    .all(...params);

  const recentActivity = db
    .prepare(
      `SELECT r.*, u.name as created_by_name
       FROM financial_records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE r.deleted_at IS NULL
       ORDER BY r.created_at DESC
       LIMIT 10`
    )
    .all();

  const netBalance = (totals.total_income || 0) - (totals.total_expenses || 0);

  return {
    total_income: totals.total_income || 0,
    total_expenses: totals.total_expenses || 0,
    net_balance: netBalance,
    total_records: totals.total_records || 0,
    by_category: byCategory,
    monthly_trends: monthlyTrends,
    recent_activity: recentActivity,
  };
}

function getWeeklyTrends() {
  const db = getDb();
  return db
    .prepare(
      `SELECT
         strftime('%Y-W%W', date) as week,
         SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
       FROM financial_records
       WHERE deleted_at IS NULL AND date >= date('now', '-12 weeks')
       GROUP BY week
       ORDER BY week DESC`
    )
    .all();
}

module.exports = { findById, findAll, create, update, softDelete, getSummary, getWeeklyTrends };
