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
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
