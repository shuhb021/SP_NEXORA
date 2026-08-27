const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenerativeAI(apiKey);
}

const EXTRACTION_PROMPT = `You are analyzing a life-admin document (insurance denial, eviction notice, benefits letter, or similar). Read the attached file and respond with ONLY a JSON object (no markdown fences, no commentary) matching this exact shape:

{
  "type": "short document type label, e.g. 'Insurance claim denial'",
  "title": "short human-readable title for this document",
  "extractedText": "the full plain text of the document, paragraphs separated by \\n\\n",
  "deadline": "YYYY-MM-DD or null if there is no deadline",
  "pages": <integer>,
  "claims": [
    {
      "id": "claim-1",
      "statement": "one plain-English sentence describing a key fact or requirement, written in second person ('You must...', 'Your deadline is...')",
      "confidence": "high" | "medium" | "low",
      "sourceParagraph": <integer, 1-indexed paragraph number in extractedText>,
      "sourceLine": <integer, 1-indexed line within that paragraph>,
      "sourceText": "the exact verbatim substring from extractedText that supports this claim — must be an exact match so it can be highlighted"
    }
  ],
  "glossary": [
    { "term": "a technical or legal term used in the document", "definition": "plain-English definition" }
  ],
  "consequences": {
    "ifMissed": "plain-English explanation of what happens if the user misses the deadline / takes no action",
    "ifActed": "plain-English explanation of what happens if the user takes the required action in time"
  },
  "actionPlan": [
    { "step": "one concrete next step, imperative voice", "done": false, "dueDate": "YYYY-MM-DD or null" }
  ]
}

Extract 3-6 claims covering the most important facts. Every "sourceText" MUST be an exact, verbatim substring of "extractedText" — this is used to highlight the source sentence, so it cannot be paraphrased. If you cannot confidently read the document, set claims to an empty array and explain nothing else.`;

const AGENT_SYSTEM_PROMPT = `You are one of three specialized assistants helping someone understand a life-admin document (insurance denial, eviction notice, benefits letter, etc). You must answer ONLY using the document data provided — never invent facts not present in it. If the answer isn't in the document, say so plainly instead of guessing.

Pick exactly one agent role based on the user's question:
- "explainer": questions about what something means or why something happened
- "deadline": questions about dates, timing, or consequences of missing them
- "action": questions about what to do next

Respond with ONLY a JSON object (no markdown fences):
{
  "agentId": "explainer" | "deadline" | "action",
  "agentName": "Explainer agent" | "Deadline agent" | "Action-planner agent",
  "text": "your answer, 1-4 sentences, plain English",
  "citation": { "paragraph": <int>, "line": <int>, "sourceText": "exact quote from the document" } or null
}`;

async function extractDocument({ filePath, mimeType }) {
  const client = getClient();
  if (!client) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }
  const model = client.getGenerativeModel({ model: "gemini-2.0-flash" });
  const fileData = fs.readFileSync(filePath).toString("base64");

  const result = await model.generateContent([
    { inlineData: { data: fileData, mimeType } },
    { text: EXTRACTION_PROMPT },
  ]);

  const raw = result.response.text().trim();
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(cleaned);
}

async function askAgent({ document, question }) {
  const client = getClient();
  if (!client) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }
  const model = client.getGenerativeModel({ model: "gemini-2.0-flash" });

  const context = {
    type: document.type,
    extractedText: document.extractedText,
    deadline: document.deadline,
    claims: document.claims ?? [],
    glossary: document.glossary ?? [],
    consequences: document.consequences ?? {},
    actionPlan: document.actionPlan ?? [],
  };

  const result = await model.generateContent([
    { text: AGENT_SYSTEM_PROMPT },
    { text: `Document data:\n${JSON.stringify(context, null, 2)}` },
    { text: `User question: ${question}` },
  ]);

  const raw = result.response.text().trim();
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(cleaned);
}

module.exports = { extractDocument, askAgent, isConfigured: () => Boolean(process.env.GEMINI_API_KEY) };
