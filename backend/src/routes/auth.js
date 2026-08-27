const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const { seedSampleDocuments } = require("../services/sampleDocuments");

const router = express.Router();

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
  return { id: user._id.toString(), email: user.email, name: user.name };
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
