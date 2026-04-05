const bcrypt = require("bcryptjs");
const userModel = require("../models/user.model");
const authService = require("../services/auth.service");

function listUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, role, status } = req.query;
    const result = userModel.findAll({
      page: parseInt(page),
      limit: parseInt(limit),
      role,
      status,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

function getUser(req, res, next) {
  try {
    const user = userModel.findById(parseInt(req.params.id));
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const user = await authService.register(req.body);
    res.status(201).json({ message: "User created successfully", user });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const existing = userModel.findById(id);
    if (!existing) return res.status(404).json({ error: "User not found" });

    const fields = {};
    const allowed = ["name", "email", "role", "status"];
    for (const key of allowed) {
      if (req.body[key] !== undefined) fields[key] = req.body[key];
    }

    if (req.body.password) {
      fields.password = await bcrypt.hash(req.body.password, 10);
    }

    const updated = userModel.update(id, fields);
    res.json({ message: "User updated successfully", user: updated });
  } catch (err) {
    next(err);
  }
}

function deactivateUser(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const existing = userModel.findById(id);
    if (!existing) return res.status(404).json({ error: "User not found" });

    if (id === req.user.id) {
      return res.status(400).json({ error: "Cannot deactivate your own account" });
    }

    const updated = userModel.update(id, { status: "inactive" });
    res.json({ message: "User deactivated", user: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, getUser, createUser, updateUser, deactivateUser };
