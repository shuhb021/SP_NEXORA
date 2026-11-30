const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  name: { type: String, default: null },
  // Stores a hash of the active reset token, never the token itself — mirrors
  // how passwordHash never stores the real password. A stolen database dump
  // shouldn't be enough to reset anyone's password.
  resetTokenHash: { type: String, default: null },
  resetTokenExpires: { type: Date, default: null },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  totalTokensUsed: { type: Number, default: 0 },
  totalTokenLimit: { type: Number, default: 550000 }, // 550K tokens default per user ID across all windows
  limitRequestStatus: { type: String, enum: ["none", "pending", "approved", "rejected"], default: "none" },
  limitRequestedAt: { type: Date, default: null },
  limitRequestNote: { type: String, default: null },
}, { timestamps: true });

userSchema.index({ limitRequestStatus: 1, totalTokensUsed: -1 });

module.exports = mongoose.model("User", userSchema);
