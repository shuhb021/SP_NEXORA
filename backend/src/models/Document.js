const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
  {
    id: String,
    statement: String,
    confidence: { type: String, enum: ["high", "medium", "low"] },
    sourceParagraph: Number,
    sourceLine: Number,
    sourceText: String,
  },
  { _id: false }
);

const glossarySchema = new mongoose.Schema(
  { term: String, definition: String },
  { _id: false }
);

const actionStepSchema = new mongoose.Schema(
  { step: String, done: { type: Boolean, default: false }, dueDate: String },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    type: String,
    status: { type: String, enum: ["needs-review", "in-progress", "resolved"], default: "needs-review" },
    // Distinct from `status` above, which describes action-plan progress once a
    // document has real content. This tracks whether extraction itself succeeded,
    // so a document that will never finish processing doesn't look identical to
    // one that's still in flight.
    processingState: {
      type: String,
      enum: ["pending", "processing", "ready", "failed"],
      default: "pending",
    },
    processingError: { type: String, default: null },
    filePath: String,
    orcDocumentId: { type: String, default: null },
    extractedText: String,
    deadline: { type: String, default: null },
    pages: { type: Number, default: 1 },
    claims: { type: [claimSchema], default: [] },
    glossary: { type: [glossarySchema], default: [] },
    consequences: {
      ifMissed: { type: String, default: "" },
      ifActed: { type: String, default: "" },
    },
    actionPlan: { type: [actionStepSchema], default: [] },
  },
  { timestamps: true }
);

// High-performance compound indexes for O(1)/O(log N) indexed queries
documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ userId: 1, _id: 1 });
documentSchema.index({ userId: 1, status: 1 });
documentSchema.index({ userId: 1, deadline: 1 });
documentSchema.index({ orcDocumentId: 1 });

module.exports = mongoose.model("Document", documentSchema);
