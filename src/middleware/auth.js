const jwt = require("jsonwebtoken");
const { getDb } = require("../config/database");

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication token required" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "finance_dashboard_secret_key_change_in_production");
    const db = getDb();
    const user = db
      .prepare("SELECT id, name, email, role, status FROM users WHERE id = ?")
      .get(payload.userId);

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    if (user.status === "inactive") {
      return res.status(403).json({ error: "Account is inactive" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Access denied: insufficient permissions" });
    }

    next();
  };
}

module.exports = { authenticate, authorize };
