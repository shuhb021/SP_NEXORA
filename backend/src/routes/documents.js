const express = require("express");
const multer = require("multer");
const path = require("node:path");
const fs = require("node:fs");
const Document = require("../models/Document");
const { requireAuth } = require("../middleware/auth");
const gemini = require("../services/gemini");
const orcService = require("../services/orcService");
const { localAskAgent } = require("../services/localAgentEngine");
const {
  checkTokenLimits,
  recordTokenUsage,
  requestAdminNewLimit,
  WINDOW_TOKEN_LIMIT,
  USER_TOTAL_TOKEN_LIMIT,
} = require("../services/tokenManager");

const router = express.Router();

const uploadsDir = path.join(__dirname, "..", "..", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname) || "";
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    cb(null, allowed.includes(file.mimetype));
  },
});

function serializeDocument(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    type: doc.type,
    status: doc.status,
    processingState: doc.processingState ?? "ready",
    processingError: doc.processingError ?? null,
    deadline: doc.deadline,
    pages: doc.pages,
    extractedText: doc.extractedText,
    claims: doc.claims ?? [],
    glossary: doc.glossary ?? [],
    consequences: doc.consequences ?? {},
    actionPlan: doc.actionPlan ?? [],
    orcDocumentId: doc.orcDocumentId ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function runExtraction(doc, filePath, mimeType, originalname) {
  doc.processingState = "processing";
  doc.processingError = null;
  await doc.save();

  try {
    let extracted = null;
    const orcReady = await orcService.isAvailable();

    if (orcReady) {
      extracted = await orcService.extractDocument({ filePath, originalname: originalname || doc.title });
      doc.orcDocumentId = extracted.orcDocumentId || null;
    } else if (gemini.isConfigured()) {
      extracted = await gemini.extractDocument({ filePath, mimeType });
    } else {
      throw new Error("Neither ORC nor Gemini is configured for extraction.");
    }

    doc.title = extracted.title || doc.title;
    doc.type = extracted.type || "Document";
    doc.extractedText = extracted.extractedText || "";
    doc.deadline = extracted.deadline || null;
    doc.pages = extracted.pages || 1;
    doc.claims = extracted.claims || [];
    doc.glossary = extracted.glossary || [];
    doc.consequences = extracted.consequences || {};
    doc.actionPlan = extracted.actionPlan || [];
    doc.processingState = "ready";
    doc.processingError = null;
    await doc.save();
    return { ok: true };
  } catch (err) {
    console.error("Document extraction failed:", err.message);
    doc.type = "Unprocessed document";
    doc.processingState = "failed";
    doc.processingError = "We couldn't read this document. It may be too complex, unclear, or in an unsupported format.";
    await doc.save();
    return { ok: false, error: err };
  }
}

router.use(requireAuth);

router.get("/", async (req, res) => {
  const docs = await Document.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
  res.json(docs.map(serializeDocument));
});

router.get("/:id", async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, userId: req.userId }).lean().catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  res.json(serializeDocument(doc));
});

router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "A PDF or image file is required" });
  }

  const doc = await Document.create({
    userId: req.userId,
    title: req.file.originalname,
    type: "Processing…",
    status: "needs-review",
    filePath: req.file.path,
    processingState: "pending",
  });

  const orcReady = await orcService.isAvailable();
  if (!orcReady && !gemini.isConfigured()) {
    doc.type = "Unprocessed document";
    doc.processingState = "failed";
    doc.processingError =
      "Document analysis service is currently offline. Please ensure ORC or Gemini is running.";
    await doc.save();
    return res.status(201).json(serializeDocument(doc));
  }

  await runExtraction(doc, req.file.path, req.file.mimetype, req.file.originalname);
  res.status(201).json(serializeDocument(doc));
});


router.post("/:id/retry", async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, userId: req.userId }).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!doc.filePath || !fs.existsSync(doc.filePath)) {
    return res.status(400).json({ error: "The original file is no longer available to retry." });
  }

  const orcReady = await orcService.isAvailable();
  if (!orcReady && !gemini.isConfigured()) {
    doc.processingState = "failed";
    doc.processingError = "Document analysis service is currently offline. Please ensure ORC or Gemini is running.";
    await doc.save();
    return res.json(serializeDocument(doc));
  }

  const ext = path.extname(doc.filePath).toLowerCase();
  const mimeType =
    { ".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" }[ext] ||
    "application/pdf";

  await runExtraction(doc, doc.filePath, mimeType, doc.title);
  res.json(serializeDocument(doc));
});

router.patch("/:id", async (req, res) => {
  const { title } = req.body;
  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "title is required" });
  }
  const doc = await Document.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { title: title.trim() },
    { new: true }
  ).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  res.json(serializeDocument(doc));
});

router.patch("/:id/plan", async (req, res) => {
  const { actionPlan } = req.body;
  if (!Array.isArray(actionPlan)) {
    return res.status(400).json({ error: "actionPlan must be an array" });
  }

  const allDone = actionPlan.length > 0 && actionPlan.every((s) => s.done);
  const anyDone = actionPlan.some((s) => s.done);
  const status = allDone ? "resolved" : anyDone ? "in-progress" : "needs-review";

  const doc = await Document.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { actionPlan, status },
    { new: true }
  ).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  res.json(serializeDocument(doc));
});

// Token status and limit management
router.get("/token-status", async (req, res) => {
  try {
    const { windowId } = req.query;
    const limitCheck = await checkTokenLimits({ userId: req.userId, windowId: windowId ? String(windowId) : undefined });
    res.json({
      totalTokensUsed: limitCheck.totalTokensUsed,
      totalTokenLimit: limitCheck.totalTokenLimit,
      windowTokensUsed: limitCheck.windowTokensUsed,
      windowTokenLimit: limitCheck.windowTokenLimit,
      windowId: limitCheck.windowId,
      limitRequestStatus: limitCheck.limitRequestStatus,
      isTotalLimitExceeded: limitCheck.totalTokensUsed >= limitCheck.totalTokenLimit,
      isWindowLimitExceeded: limitCheck.windowTokensUsed >= limitCheck.windowTokenLimit,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/request-limit", async (req, res) => {
  try {
    const { note } = req.body;
    const result = await requestAdminNewLimit({ userId: req.userId, note });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/chat", async (req, res) => {
  const { message, question, documentId, windowId } = req.body;
  const q = (question || message || "").trim();
  if (!q) {
    return res.status(400).json({ error: "message or question is required" });
  }

  try {
    // 1. Enforce Token Limits (100K per window, 550K per user ID)
    const limitCheck = await checkTokenLimits({ userId: req.userId, windowId });
    if (!limitCheck.allowed) {
      return res.status(403).json({
        error: limitCheck.reason,
        message: limitCheck.message,
        reply: limitCheck.message,
        citations: [],
        totalTokensUsed: limitCheck.totalTokensUsed,
        totalTokenLimit: limitCheck.totalTokenLimit,
        windowTokensUsed: limitCheck.windowTokensUsed,
        windowTokenLimit: limitCheck.windowTokenLimit,
        limitRequestStatus: limitCheck.limitRequestStatus,
        requiresAdminAssignment: Boolean(limitCheck.requiresAdminAssignment),
        isWindowLimitReached: Boolean(limitCheck.isWindowLimitReached),
        windowId: limitCheck.windowId,
      });
    }

    const docs = await Document.find({ userId: req.userId }).sort({ createdAt: -1 });

    if (!docs || docs.length === 0) {
      return res.json({
        reply: "You don't have any documents uploaded to your NEXAURA vault yet. Use the 'Upload Documents' button or quick action to upload a notice, tax bill, rental agreement, or ID, and I will analyze deadlines, clauses, and action items for you!",
        citations: [],
      });
    }

    // If specific document was requested or referenced
    let targetDoc = null;
    if (documentId) {
      targetDoc = docs.find((d) => d._id.toString() === documentId);
    }

    if (!targetDoc) {
      // Check if question mentions any document title or keyword
      const lowerQ = q.toLowerCase();
      targetDoc = docs.find((d) =>
        lowerQ.includes(d.title.toLowerCase()) ||
        (d.type && lowerQ.includes(d.type.toLowerCase()))
      );
    }

    // If still no specific doc, check if question is about deadlines
    if (!targetDoc && /deadline|due|when|expire|overdue/i.test(q)) {
      const docsWithDeadlines = docs
        .filter((d) => d.deadline)
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
      if (docsWithDeadlines.length > 0) {
        targetDoc = docsWithDeadlines[0];
      }
    }

    // Default to the most recent document
    if (!targetDoc) {
      targetDoc = docs[0];
    }

    const orcReady = await orcService.isAvailable();
    let answer = null;
    const userAllowedDocIds = docs.map((d) => d.orcDocumentId).filter(Boolean);
    if (orcReady) {
      answer = await orcService.askAgent({
        document: targetDoc,
        question: q,
        allowedDocumentIds: targetDoc?.orcDocumentId ? [targetDoc.orcDocumentId] : userAllowedDocIds,
      });
    } else if (gemini.isConfigured()) {
      answer = await gemini.askAgent({ document: targetDoc, question: q });
    } else {
      answer = localAskAgent(targetDoc, q);
    }

    const reply = answer?.text || answer?.reply || "I reviewed your documents, but couldn't find a direct answer to that query.";
    const citations = [];
    if (targetDoc) {
      citations.push({
        title: targetDoc.title,
        documentId: targetDoc._id.toString(),
        page: answer?.citation?.page || targetDoc.pages || 1,
      });
    }

    // 2. Record Token Consumption (Updates 1-window and per-ID cumulative totals)
    const tokenRecord = await recordTokenUsage({
      userId: req.userId,
      windowId: limitCheck.windowId,
      promptText: q,
      replyText: reply,
      explicitUsage: answer?.tokenUsage,
    });

    return res.json({
      reply,
      citations,
      agentId: answer?.agentId || "explainer",
      agentName: answer?.agentName || "NEXAURA Assistant",
      tokenUsage: tokenRecord,
    });
  } catch (err) {
    console.error("Chat endpoint error:", err.message);
    res.status(500).json({
      reply: "An error occurred while analyzing your request across documents. Please try again.",
      citations: [],
    });
  }
});

router.post("/:id/ask", async (req, res) => {
  const { question, windowId } = req.body;
  const q = (question || "").trim();
  if (!q || typeof q !== "string") {
    return res.status(400).json({ error: "question is required" });
  }

  // 1. Enforce Token Limits
  const limitCheck = await checkTokenLimits({ userId: req.userId, windowId });
  if (!limitCheck.allowed) {
    return res.status(403).json({
      error: limitCheck.reason,
      text: limitCheck.message,
      message: limitCheck.message,
      totalTokensUsed: limitCheck.totalTokensUsed,
      totalTokenLimit: limitCheck.totalTokenLimit,
      windowTokensUsed: limitCheck.windowTokensUsed,
      windowTokenLimit: limitCheck.windowTokenLimit,
      limitRequestStatus: limitCheck.limitRequestStatus,
      requiresAdminAssignment: Boolean(limitCheck.requiresAdminAssignment),
      isWindowLimitReached: Boolean(limitCheck.isWindowLimitReached),
      windowId: limitCheck.windowId,
    });
  }

  const doc = await Document.findOne({ _id: req.params.id, userId: req.userId }).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });

  try {
    let answer = null;
    const orcReady = await orcService.isAvailable();
    if (orcReady) {
      answer = await orcService.askAgent({
        document: doc,
        question: q,
        allowedDocumentIds: doc.orcDocumentId ? [doc.orcDocumentId] : [],
      });
    } else if (gemini.isConfigured()) {
      answer = await gemini.askAgent({ document: doc, question: q });
    } else {
      answer = localAskAgent(doc, q);
    }

    // 2. Record Token Usage
    const tokenRecord = await recordTokenUsage({
      userId: req.userId,
      windowId: limitCheck.windowId,
      promptText: q,
      replyText: answer?.text || "",
      explicitUsage: answer?.tokenUsage,
    });

    answer.tokenUsage = tokenRecord;
    return res.json(answer);
  } catch (err) {
    console.error("Agent question failed, falling back to local engine:", err.message);
    const fallbackAnswer = localAskAgent(doc, q);
    const tokenRecord = await recordTokenUsage({
      userId: req.userId,
      windowId: limitCheck.windowId,
      promptText: q,
      replyText: fallbackAnswer?.text || "",
    });
    fallbackAnswer.tokenUsage = tokenRecord;
    res.json(fallbackAnswer);
  }
});

router.delete("/:id", async (req, res) => {
  const doc = await Document.findOneAndDelete({ _id: req.params.id, userId: req.userId }).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });

  if (doc.filePath && fs.existsSync(doc.filePath)) {
    fs.unlinkSync(doc.filePath);
  }
  res.status(204).send();
});

module.exports = router;
