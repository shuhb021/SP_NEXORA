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

  const placeholder = await Document.create({
    userId: req.userId,
    title: req.file.originalname,
    type: "Processing…",
    status: "needs-review",
    filePath: req.file.path,
  });

  try {
    if (!gemini.isConfigured()) {
      return res.status(202).json({
        id: placeholder._id.toString(),
        pending: true,
        message:
          "GEMINI_API_KEY isn't set on the server yet — document was saved but not analyzed. Add a key to backend/.env and re-upload, or use the sample documents.",
      });
    }

    const extracted = await gemini.extractDocument({
      filePath: req.file.path,
      mimeType: req.file.mimetype,
    });

    placeholder.title = extracted.title || req.file.originalname;
    placeholder.type = extracted.type || "Document";
    placeholder.extractedText = extracted.extractedText || "";
    placeholder.deadline = extracted.deadline || null;
    placeholder.pages = extracted.pages || 1;
    placeholder.claims = extracted.claims || [];
    placeholder.glossary = extracted.glossary || [];
    placeholder.consequences = extracted.consequences || {};
    placeholder.actionPlan = extracted.actionPlan || [];
    await placeholder.save();

    res.status(201).json(serializeDocument(placeholder));
  } catch (err) {
    console.error("Document extraction failed:", err.message);
    res.status(500).json({
      error: "Failed to analyze document. It was saved, but extraction failed — try again.",
      id: placeholder._id.toString(),
    });
  }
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
