const express = require("express");
const multer = require("multer");
const path = require("node:path");
const fs = require("node:fs");
const Document = require("../models/Document");
const { requireAuth } = require("../middleware/auth");
const gemini = require("../services/gemini");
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
  limits: { fileSize: 10 * 1024 * 1024 },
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
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function runExtraction(doc, filePath, mimeType) {
  doc.processingState = "processing";
  doc.processingError = null;
  await doc.save();

  try {
    const extracted = await gemini.extractDocument({ filePath, mimeType });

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

  if (!gemini.isConfigured()) {
    doc.type = "Unprocessed document";
    doc.processingState = "failed";
    doc.processingError =
      "Document analysis isn't turned on for this server yet (no Gemini API key configured). Your file was saved, but nothing will process it automatically — try the sample documents instead, or ask whoever runs this server to add a key.";
    await doc.save();
    return res.status(201).json(serializeDocument(doc));
  }

  await runExtraction(doc, req.file.path, req.file.mimetype);
  res.status(201).json(serializeDocument(doc));
});

router.post("/:id/retry", async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, userId: req.userId }).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!doc.filePath || !fs.existsSync(doc.filePath)) {
    return res.status(400).json({ error: "The original file is no longer available to retry." });
  }
  if (!gemini.isConfigured()) {
    doc.processingState = "failed";
    doc.processingError = "Document analysis isn't turned on for this server yet (no Gemini API key configured).";
    await doc.save();
    return res.json(serializeDocument(doc));
  }

  const ext = path.extname(doc.filePath).toLowerCase();
  const mimeType =
    { ".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" }[ext] ||
    "application/pdf";

  await runExtraction(doc, doc.filePath, mimeType);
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

router.post("/:id/ask", async (req, res) => {
  const { question } = req.body;
  if (!question || typeof question !== "string") {
    return res.status(400).json({ error: "question is required" });
  }
  const doc = await Document.findOne({ _id: req.params.id, userId: req.userId }).catch(() => null);
  if (!doc) return res.status(404).json({ error: "Document not found" });

  try {
    if (!gemini.isConfigured()) {
      return res.json(localAskAgent(doc, question));
    }
    const answer = await gemini.askAgent({ document: doc, question });
    res.json(answer);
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
