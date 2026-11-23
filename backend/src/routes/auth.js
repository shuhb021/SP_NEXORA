const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimit");
const { seedSampleDocuments } = require("../services/sampleDocuments");
const email = require("../services/email");

const router = express.Router();
router.use(authLimiter);

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

function hashResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "30d" });
}

function isValidEmail(email) {
  if (typeof email !== "string" || email.length > 254) return false;
  const at = email.indexOf("@");
  if (at <= 0 || at !== email.lastIndexOf("@")) return false;
  const domain = email.slice(at + 1);
  if (!domain.includes(".") || /\s/.test(email)) return false;
  return true;
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role || "user",
    totalTokensUsed: user.totalTokensUsed || 0,
    totalTokenLimit: user.totalTokenLimit ?? 550000,
    limitRequestStatus: user.limitRequestStatus || "none",
    limitRequestedAt: user.limitRequestedAt || null,
  };
}

router.post("/signup", async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ error: "A valid email is required" });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email: email.toLowerCase(), passwordHash, name: name ?? null });

  await seedSampleDocuments(user._id);

  const token = signToken(user._id.toString());
  res.status(201).json({ token, user: serializeUser(user) });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const token = signToken(user._id.toString());
  res.json({ token, user: serializeUser(user) });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(serializeUser(user));
});

router.post("/forgot-password", async (req, res) => {
  const { email: rawEmail } = req.body;
  const genericResponse = {
    message: "If an account exists for that email, we've sent a link to reset your password.",
  };

  if (!rawEmail || !isValidEmail(rawEmail)) {
    // Same response either way — confirming/denying an email exists is an
    // account-enumeration leak, and the field being invalid isn't the caller's
    // business to learn from this endpoint's shape.
    return res.json(genericResponse);
  }

  const user = await User.findOne({ email: rawEmail.toLowerCase() });
  if (!user) {
    return res.json(genericResponse);
  }

  if (!email.isConfigured()) {
    console.warn("Password reset requested but RESEND_API_KEY isn't set — no email sent.");
    return res.json(genericResponse);
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.resetTokenHash = hashResetToken(rawToken);
  user.resetTokenExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  const appUrl = process.env.APP_URL || "http://localhost:5183";
  const resetUrl = `${appUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

  try {
    await email.sendPasswordResetEmail({ to: user.email, resetUrl });
  } catch (err) {
    console.error("Failed to send password reset email:", err.message);
    // Don't leak the failure to the caller — same generic response either way.
  }

  res.json(genericResponse);
});

router.post("/reset-password", async (req, res) => {
  const { email: rawEmail, token, newPassword } = req.body;
  if (!rawEmail || !token || !newPassword || newPassword.length < 8) {
    return res.status(400).json({ error: "A valid reset link and a new password (8+ characters) are required." });
  }

  const user = await User.findOne({ email: rawEmail.toLowerCase() });
  if (!user || !user.resetTokenHash || !user.resetTokenExpires) {
    return res.status(400).json({ error: "This reset link is invalid or has expired. Request a new one." });
  }
  if (user.resetTokenExpires < new Date()) {
    return res.status(400).json({ error: "This reset link has expired. Request a new one." });
  }

  const providedHash = hashResetToken(token);
  const validHash =
    providedHash.length === user.resetTokenHash.length &&
    crypto.timingSafeEqual(Buffer.from(providedHash), Buffer.from(user.resetTokenHash));
  if (!validHash) {
    return res.status(400).json({ error: "This reset link is invalid or has expired. Request a new one." });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetTokenHash = null;
  user.resetTokenExpires = null;
  await user.save();

  const jwtToken = signToken(user._id.toString());
  res.json({ token: jwtToken, user: serializeUser(user) });
});

router.patch("/me", requireAuth, async (req, res) => {
  const { name } = req.body;
  const user = await User.findByIdAndUpdate(req.userId, { name }, { new: true });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(serializeUser(user));
});

router.post("/change-password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ error: "New password must be at least 8 characters" });
  }
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const valid = await bcrypt.compare(currentPassword || "", user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Current password is incorrect" });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ ok: true });
});

router.delete("/me", requireAuth, async (req, res) => {
  const Document = require("../models/Document");
  await Document.deleteMany({ userId: req.userId });
  await User.findByIdAndDelete(req.userId);
  res.status(204).send();
});

module.exports = router;
