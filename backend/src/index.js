require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("node:path");
const fs = require("node:fs");

const { connectDB } = require("./db");
const authRoutes = require("./routes/auth");
const documentsRoutes = require("./routes/documents");
const adminRoutes = require("./routes/admin");
const gemini = require("./services/gemini");
const orcService = require("./services/orcService");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", async (req, res) => {
  const orcConnected = await orcService.isAvailable();
  res.json({ ok: true, geminiConfigured: gemini.isConfigured(), orcConnected });
});

// In production, serve the compiled Vite React frontend
const frontendDist = path.join(__dirname, "..", "..", "frontend", "website", "dist");
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));

  // If a browser navigates directly to a page route (e.g. /documents, /upload, /login), serve index.html
  app.use((req, res, next) => {
    const isApiRequest = Boolean(req.headers.authorization) || (req.headers.accept && req.headers.accept.includes("application/json") && !req.headers.accept.includes("text/html"));
    if (req.method === "GET" && !isApiRequest && req.accepts("html")) {
      return res.sendFile(path.join(frontendDist, "index.html"));
    }
    next();
  });
}

app.use("/auth", authRoutes);
app.use("/documents", documentsRoutes);
app.use("/admin", adminRoutes);

// Fallback SPA catch-all for any unmatched GET route
if (fs.existsSync(frontendDist)) {
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/auth") && !req.path.startsWith("/documents") && !req.path.startsWith("/admin")) {
      return res.sendFile(path.join(frontendDist, "index.html"));
    }
    next();
  });
}

app.use((err, req, res, _next) => {
  console.error(err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: err.message || "Something went wrong on the server" });
});

const PORT = process.env.PORT || 4000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`NEXAURA server listening on port ${PORT}`);
      console.log(`Frontend static serving: ${fs.existsSync(frontendDist) ? "ACTIVE" : "INACTIVE (dist not found)"}`);
      console.log(`Gemini configured: ${gemini.isConfigured()}`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
