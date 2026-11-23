#!/usr/bin/env node
require("dotenv").config({ path: require("path").resolve(__dirname, "..", ".env") });
const { connectDB } = require("../src/db");
const User = require("../src/models/User");
const mongoose = require("mongoose");

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.log("Usage: node assign-limit.js <emailOrUserId> <newLimitTokens> [--reset]");
    console.log("Example: node assign-limit.js user@example.com 750000");
    console.log("Example: node assign-limit.js 673... 1000000 --reset");
    process.exit(1);
  }

  const [identifier, limitStr] = args;
  const shouldReset = args.includes("--reset");
  const newLimit = parseInt(limitStr, 10);

  if (isNaN(newLimit) || newLimit <= 0) {
    console.error("Error: newLimitTokens must be a positive integer.");
    process.exit(1);
  }

  await connectDB();

  let user = null;
  if (mongoose.isValidObjectId(identifier)) {
    user = await User.findById(identifier);
  }
  if (!user) {
    user = await User.findOne({ email: identifier.toLowerCase().trim() });
  }

  if (!user) {
    console.error(`Error: User not found for '${identifier}'.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const prevLimit = user.totalTokenLimit ?? 550000;
  const prevUsed = user.totalTokensUsed || 0;

  user.totalTokenLimit = newLimit;
  user.limitRequestStatus = "approved";
  if (shouldReset) {
    user.totalTokensUsed = 0;
  }
  await user.save();

  console.log("==================================================");
  console.log("ADMIN TOKEN LIMIT ASSIGNMENT SUCCESSFUL");
  console.log("==================================================");
  console.log(`User ID:              ${user._id}`);
  console.log(`Email:                ${user.email}`);
  console.log(`Previous Limit:       ${prevLimit.toLocaleString()} tokens`);
  console.log(`New Assigned Limit:   ${newLimit.toLocaleString()} tokens`);
  console.log(`Current Total Used:   ${user.totalTokensUsed.toLocaleString()} tokens`);
  console.log(`Request Status:       ${user.limitRequestStatus}`);
  console.log("==================================================");

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Fatal error:", err.message);
  process.exit(1);
});
