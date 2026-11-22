const express = require("express");
const multer = require("multer");
const path = require("node:path");
const fs = require("node:fs");
const Document = require("../models/Document");
const { requireAuth } = require("../middleware/auth");
const gemini = require("../services/gemini");
const orcService = require("../services/orcService");
const { localAskAgent } = require("../services/localAgentEngine");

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
  const docs = await Document.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json(docs.map(serializeDocument));
});

router.get("/:id", async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, userId: req.userId }).catch(() => null);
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

router.post("/chat", async (req, res) => {
  const { message, question, documentId } = req.body;
  const q = (question || message || "").trim();
  if (!q) {
    return res.status(400).json({ error: "message or question is required" });
  }

  try {
    const docs = await Document.find({ userId: req.userId }).sort({ createdAt: -1 });

    if (!docs || docs.length === 0) {
      return res.json({
        reply: "You don't have any documents uploaded to your SARAS AI vault yet. Use the 'Upload Documents' button or quick action to upload a notice, tax bill, rental agreement, or ID, and I will analyze deadlines, clauses, and action items for you!",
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
    if (orcReady) {
      answer = await orcService.askAgent({ document: targetDoc, question: q });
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

    return res.json({
      reply,
      citations,
      agentId: answer?.agentId || "explainer",
      agentName: answer?.agentName || "SARAS AI Assistant",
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
  const { question } = req.body;
  if (!question || typeof question !== "string") {
    return res.status(400).json({ error: "question is required" });
  }
  const doc = await Document.findOne({ _id: req.params.id, userId: req.userId }).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });

  try {
    const orcReady = await orcService.isAvailable();
    if (orcReady) {
      const answer = await orcService.askAgent({ document: doc, question });
      return res.json(answer);
    } else if (gemini.isConfigured()) {
      const answer = await gemini.askAgent({ document: doc, question });
      return res.json(answer);
    }
    return res.json(localAskAgent(doc, question));
  } catch (err) {
    console.error("Agent question failed, falling back to local engine:", err.message);
    res.json(localAskAgent(doc, question));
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
