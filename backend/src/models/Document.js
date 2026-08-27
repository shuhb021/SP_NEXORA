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
    filePath: String,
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

module.exports = mongoose.model("Document", documentSchema);
