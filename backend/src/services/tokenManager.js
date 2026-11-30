const User = require("../models/User");
const ConversationWindow = require("../models/ConversationWindow");

const WINDOW_TOKEN_LIMIT = 100000;      // 100K token limit for 1 window
const USER_TOTAL_TOKEN_LIMIT = 550000;  // 550K token limit per user ID across all windows

/**
 * Robust token estimation mirroring BPE / GPT / MiniLM tokenization
 * (~4 characters per token on average in natural language and technical docs).
 */
function estimateTokens(text) {
  if (!text || typeof text !== "string") return 0;
  const trimmed = text.trim();
  const len = trimmed.length;
  if (len === 0) return 0;
  // For large texts (>2000 chars), fast length estimation avoids allocating 100K+ array items in V8 RAM
  if (len > 2000) {
    return Math.ceil(len / 4);
  }
  // Regex splits words, punctuation, and numbers accurately for smaller prompts
  const matches = trimmed.match(/[\w]+|[^\s\w]/g);
  return matches ? matches.length : Math.ceil(len / 4);
}

/**
 * Check if the user ID has exceeded their 550K total limit across all windows,
 * or if the active window has exceeded its 100K context window limit.
 */
async function checkTokenLimits({ userId, windowId }) {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  const totalUsed = user.totalTokensUsed || 0;
  const totalLimit = user.totalTokenLimit ?? USER_TOTAL_TOKEN_LIMIT;

  // 1. Check User ID Total Limit (550K across all windows)
  if (totalUsed >= totalLimit) {
    // Automatically trigger request to admin to assign new limit if not already pending
    if (user.limitRequestStatus !== "pending") {
      user.limitRequestStatus = "pending";
      user.limitRequestedAt = new Date();
      await user.save();
    }

    return {
      allowed: false,
      reason: "TOTAL_LIMIT_EXCEEDED",
      message: `Total token limit of ${(totalLimit / 1000).toFixed(0)}K tokens reached across all windows for this user ID. An automatic request has been submitted to the administrator to assign a new limit.`,
      totalTokensUsed: totalUsed,
      totalTokenLimit: totalLimit,
      limitRequestStatus: user.limitRequestStatus,
      requiresAdminAssignment: true,
    };
  }

  // 2. Check Context Window Limit (100K for 1 window)
  const activeWindowId = windowId || `win_default_${userId}`;
  let windowDoc = await ConversationWindow.findOne({ userId, windowId: activeWindowId });
  if (!windowDoc) {
    windowDoc = await ConversationWindow.create({
      userId,
      windowId: activeWindowId,
      tokenLimit: WINDOW_TOKEN_LIMIT,
      tokensUsed: 0,
    });
  }

  const windowUsed = windowDoc.tokensUsed || 0;
  const windowLimit = windowDoc.tokenLimit ?? WINDOW_TOKEN_LIMIT;

  if (windowUsed >= windowLimit) {
    return {
      allowed: false,
      reason: "WINDOW_LIMIT_EXCEEDED",
      message: `Context window token limit of ${(windowLimit / 1000).toFixed(0)}K tokens reached for this window. Please start a new conversation window to continue.`,
      windowTokensUsed: windowUsed,
      windowTokenLimit: windowLimit,
      totalTokensUsed: totalUsed,
      totalTokenLimit: totalLimit,
      isWindowLimitReached: true,
      windowId: activeWindowId,
    };
  }

  return {
    allowed: true,
    user,
    window: windowDoc,
    totalTokensUsed: totalUsed,
    totalTokenLimit: totalLimit,
    windowTokensUsed: windowUsed,
    windowTokenLimit: windowLimit,
    limitRequestStatus: user.limitRequestStatus,
    windowId: activeWindowId,
  };
}

/**
 * Record token consumption for a completed interaction.
 * Updates both the 1-window context counter and the per-ID total counter.
 */
async function recordTokenUsage({ userId, windowId, promptText, replyText, explicitUsage }) {
  let exchangeTokens = 0;
  if (explicitUsage && typeof explicitUsage.total_tokens === "number" && explicitUsage.total_tokens > 0) {
    exchangeTokens = explicitUsage.total_tokens;
  } else {
    exchangeTokens = estimateTokens(promptText) + estimateTokens(replyText);
  }

  // Ensure positive token count
  exchangeTokens = Math.max(1, exchangeTokens);

  // 1. Update Window (100K limit)
  const activeWindowId = windowId || `win_default_${userId}`;
  const windowDoc = await ConversationWindow.findOneAndUpdate(
    { userId, windowId: activeWindowId },
    {
      $inc: { tokensUsed: exchangeTokens, messagesCount: 1 },
      $setOnInsert: { tokenLimit: WINDOW_TOKEN_LIMIT, title: "Conversation Window" },
    },
    { new: true, upsert: true }
  );

  // 2. Update User (550K limit per ID)
  const user = await User.findById(userId);
  if (user) {
    user.totalTokensUsed = (user.totalTokensUsed || 0) + exchangeTokens;
    if (user.totalTokensUsed >= (user.totalTokenLimit ?? USER_TOTAL_TOKEN_LIMIT)) {
      if (user.limitRequestStatus !== "pending") {
        user.limitRequestStatus = "pending";
        user.limitRequestedAt = new Date();
      }
    }
    await user.save();
  }

  return {
    exchangeTokens,
    windowId: activeWindowId,
    windowTokensUsed: windowDoc.tokensUsed,
    windowTokenLimit: windowDoc.tokenLimit,
    totalTokensUsed: user ? user.totalTokensUsed : 0,
    totalTokenLimit: user ? user.totalTokenLimit : USER_TOTAL_TOKEN_LIMIT,
    limitRequestStatus: user ? user.limitRequestStatus : "none",
  };
}

/**
 * Request admin for a new limit manually or check status.
 */
async function requestAdminNewLimit({ userId, note }) {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  user.limitRequestStatus = "pending";
  user.limitRequestedAt = new Date();
  if (note) {
    user.limitRequestNote = note;
  }
  await user.save();

  return {
    success: true,
    message: "Request submitted to administrator to assign a new token limit.",
    limitRequestStatus: user.limitRequestStatus,
    limitRequestedAt: user.limitRequestedAt,
    totalTokensUsed: user.totalTokensUsed,
    totalTokenLimit: user.totalTokenLimit,
  };
}

/**
 * Admin assigns a new limit to a specific user ID.
 */
async function adminAssignNewLimit({ userId, newLimit, resetUsage = false, note = null }) {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  const limitNumber = Number(newLimit);
  if (isNaN(limitNumber) || limitNumber <= 0) {
    throw new Error("Invalid token limit value. Must be a positive number.");
  }

  user.totalTokenLimit = limitNumber;
  user.limitRequestStatus = "approved";
  if (resetUsage) {
    user.totalTokensUsed = 0;
  }
  if (note) {
    user.limitRequestNote = note;
  }
  await user.save();

  return {
    success: true,
    user: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      totalTokensUsed: user.totalTokensUsed,
      totalTokenLimit: user.totalTokenLimit,
      limitRequestStatus: user.limitRequestStatus,
    },
    message: `Successfully assigned new token limit of ${(limitNumber / 1000).toLocaleString()}K tokens to user ${user.email}.`,
  };
}

module.exports = {
  WINDOW_TOKEN_LIMIT,
  USER_TOTAL_TOKEN_LIMIT,
  estimateTokens,
  checkTokenLimits,
  recordTokenUsage,
  requestAdminNewLimit,
  adminAssignNewLimit,
};
