const mongoose = require("mongoose");

const conversationWindowSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    windowId: { type: String, required: true, index: true },
    title: { type: String, default: "Conversation Window" },
    tokensUsed: { type: Number, default: 0 },
    tokenLimit: { type: Number, default: 100000 }, // 100K token limit for 1 window
    messagesCount: { type: Number, default: 0 },
    isClosed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

conversationWindowSchema.index({ userId: 1, windowId: 1 }, { unique: true });

module.exports = mongoose.model("ConversationWindow", conversationWindowSchema);
