const express = require("express");
const User = require("../models/User");
const ConversationWindow = require("../models/ConversationWindow");
const { adminAssignNewLimit, USER_TOTAL_TOKEN_LIMIT } = require("../services/tokenManager");
const jwt = require("jsonwebtoken");

const router = express.Router();
const ADMIN_SECRET = process.env.ADMIN_KEY || "nexaura-admin-secret-2026";

/**
 * Admin auth middleware:
 * Validates via either:
 * 1. Header `x-admin-key: <secret>`
 * 2. JWT Bearer token of a user with role === "admin"
 */
async function requireAdmin(req, res, next) {
  const adminKey = req.headers["x-admin-key"];
  if (adminKey && adminKey === ADMIN_SECRET) {
    req.isAdmin = true;
    return next();
  }

  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.userId);
      if (user && user.role === "admin") {
        req.user = user;
        req.isAdmin = true;
        return next();
      }
    } catch {
      // Pass through to 403
    }
  }

  return res.status(403).json({ error: "Admin access required. Provide valid admin credentials or x-admin-key header." });
}

router.use(requireAdmin);

/**
 * List all users with token metrics and status
 */
router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-passwordHash -resetTokenHash").sort({ createdAt: -1 });
    const formatted = users.map((u) => ({
      id: u._id.toString(),
      email: u.email,
      name: u.name,
      role: u.role || "user",
      totalTokensUsed: u.totalTokensUsed || 0,
      totalTokenLimit: u.totalTokenLimit ?? USER_TOTAL_TOKEN_LIMIT,
      limitRequestStatus: u.limitRequestStatus || "none",
      limitRequestedAt: u.limitRequestedAt,
      limitRequestNote: u.limitRequestNote,
      isExceeded: (u.totalTokensUsed || 0) >= (u.totalTokenLimit ?? USER_TOTAL_TOKEN_LIMIT),
    }));
    res.json({ users: formatted, count: formatted.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * List pending requests where users exceeded 550K tokens or explicitly requested a new limit
 */
router.get("/token-requests", async (req, res) => {
  try {
    const users = await User.find({
      $or: [
        { limitRequestStatus: "pending" },
        { totalTokensUsed: { $gte: USER_TOTAL_TOKEN_LIMIT } }
      ]
    }).select("-passwordHash -resetTokenHash").sort({ limitRequestedAt: -1 });

    const formatted = users.map((u) => ({
      id: u._id.toString(),
      email: u.email,
      name: u.name,
      totalTokensUsed: u.totalTokensUsed || 0,
      totalTokenLimit: u.totalTokenLimit ?? USER_TOTAL_TOKEN_LIMIT,
      limitRequestStatus: u.limitRequestStatus || "none",
      limitRequestedAt: u.limitRequestedAt,
      limitRequestNote: u.limitRequestNote,
      percentUsed: Math.round(((u.totalTokensUsed || 0) / (u.totalTokenLimit ?? USER_TOTAL_TOKEN_LIMIT)) * 100),
    }));
    res.json({ requests: formatted, pendingCount: formatted.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Assign new token limit to user ID (e.g. 750,000, 1,000,000)
 */
router.post("/assign-limit", async (req, res) => {
  try {
    const { userId, newLimit, resetUsage, note } = req.body;
    if (!userId || !newLimit) {
      return res.status(400).json({ error: "userId and newLimit are required" });
    }

    const result = await adminAssignNewLimit({
      userId,
      newLimit: Number(newLimit),
      resetUsage: Boolean(resetUsage),
      note,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * Assign new limit by URL parameter
 */
router.post("/users/:userId/assign-limit", async (req, res) => {
  try {
    const { newLimit, resetUsage, note } = req.body;
    if (!newLimit) {
      return res.status(400).json({ error: "newLimit is required" });
    }

    const result = await adminAssignNewLimit({
      userId: req.params.userId,
      newLimit: Number(newLimit),
      resetUsage: Boolean(resetUsage),
      note,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
