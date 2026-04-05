const { getDb } = require("../config/database");

function findById(id) {
  const db = getDb();
  return db
    .prepare("SELECT id, name, email, role, status, created_at, updated_at FROM users WHERE id = ?")
    .get(id);
}

function findByEmail(email) {
  const db = getDb();
  return db.prepare("SELECT * FROM users WHERE email = ?").get(email);
}

function findAll({ page = 1, limit = 20, role, status } = {}) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = [];

  if (role) {
    conditions.push("role = ?");
    params.push(role);
  }

  if (status) {
    conditions.push("status = ?");
    params.push(status);
  }

  const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";

  const total = db
    .prepare(`SELECT COUNT(*) as count FROM users ${where}`)
    .get(...params).count;

  const users = db
    .prepare(
      `SELECT id, name, email, role, status, created_at, updated_at FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return { users, total, page, limit };
}

function create({ name, email, password, role }) {
  const db = getDb();
  const result = db
    .prepare(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)"
    )
    .run(name, email, password, role);
  return findById(result.lastInsertRowid);
}

function update(id, fields) {
  const db = getDb();
  const allowed = ["name", "email", "role", "status"];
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

  db.prepare(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`).run(...values);
  return findById(id);
}

module.exports = { findById, findByEmail, findAll, create, update };
