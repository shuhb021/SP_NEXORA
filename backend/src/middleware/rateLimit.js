const rateLimit = require("express-rate-limit");

// Login/signup/password-reset are the routes an attacker would script against
// directly (credential stuffing, account enumeration) since they don't
// require a token to hit. Keep the window short and the cap low — a real
// user retrying a mistyped password a few times should never notice this.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes and try again." },
});

module.exports = { authLimiter };
