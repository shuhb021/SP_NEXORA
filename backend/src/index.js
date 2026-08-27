require("dotenv").config();
const express = require("express");
const cors = require("cors");

const { connectDB } = require("./db");
const authRoutes = require("./routes/auth");
const documentsRoutes = require("./routes/documents");
const gemini = require("./services/gemini");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ ok: true, geminiConfigured: gemini.isConfigured() });
});

app.use("/auth", authRoutes);
app.use("/documents", documentsRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

const PORT = process.env.PORT || 4000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`AI Life Navigator backend listening on port ${PORT}`);
      console.log(`Gemini configured: ${gemini.isConfigured()}`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
