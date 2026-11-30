const fs = require("node:fs");
const path = require("node:path");

const ORC_BASE_URL = process.env.ORC_BASE_URL || "http://127.0.0.1:8001";

async function isAvailable() {
  try {
    const res = await fetch(`${ORC_BASE_URL}/api/health`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return false;
    const data = await res.json();
    return data.status === "healthy" || data.status === "degraded" || Boolean(data.mongodb?.connected);
  } catch {
    return false;
  }
}

async function extractDocument({ filePath, originalname }) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File does not exist: ${filePath}`);
  }

  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: "application/pdf" });
  const formData = new FormData();
  formData.append("file", blob, originalname || path.basename(filePath));

  const res = await fetch(`${ORC_BASE_URL}/api/documents/upload`, {
    method: "POST",
    body: formData,
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ORC extraction failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const docId = data.document_id;

  // Fetch clauses and features for this document from ORC
  let clauses = [];
  let features = [];
  try {
    const cRes = await fetch(`${ORC_BASE_URL}/api/documents/${docId}/clauses`);
    if (cRes.ok) {
      const cData = await cRes.json();
      clauses = cData.clauses || [];
    }
    const fRes = await fetch(`${ORC_BASE_URL}/api/documents/${docId}/features`);
    if (fRes.ok) {
      const fData = await fRes.json();
      features = fData.features || [];
    }
  } catch (e) {
    console.warn("Could not fetch supplementary clauses/features from ORC:", e.message);
  }

  // Map ORC extracted clauses into frontend claims structure
  const claims = clauses.slice(0, 8).map((c, idx) => ({
    id: `claim-${idx + 1}`,
    statement: c.title ? `${c.clause_number}: ${c.title}` : `Clause ${c.clause_number} requirement`,
    confidence: c.confidence > 0.9 ? "high" : "medium",
    sourceParagraph: idx + 1,
    sourceLine: 1,
    sourceText: c.text ? c.text.slice(0, 300) : "",
  }));

  // Map features into glossary & actionPlan
  const glossary = features
    .filter((f) => f.category === "technical_value" || f.category === "tolerance")
    .slice(0, 5)
    .map((f) => ({
      term: f.name,
      definition: f.unit ? `${f.value} ${f.unit}` : f.value,
    }));

  const deadlines = features.filter((f) => f.category === "deadline");
  const deadlineStr = deadlines.length > 0 ? deadlines[0].value : null;

  const actionPlan = clauses.slice(0, 5).map((c, idx) => ({
    step: c.title ? `Verify compliance with ${c.clause_number} (${c.title})` : `Review Clause ${c.clause_number}`,
    done: idx === 0,
    dueDate: deadlineStr || "Review required",
  }));

  const fullText = clauses.map((c) => `[${c.clause_number}] ${c.title || ""}\n${c.text}`).join("\n\n");

  return {
    title: data.title || originalname,
    type: data.classification?.doc_type ? `${data.classification.doc_type.toUpperCase()} Document` : "Technical Document",
    extractedText: fullText,
    deadline: deadlineStr,
    pages: data.total_pages || 1,
    claims,
    glossary,
    consequences: {
      ifMissed: "Non-compliance with required specifications or missing deadlines may result in penalties or rejection.",
      ifActed: "Full compliance ensures adherence to standard criteria and timely processing.",
    },
    actionPlan,
    orcDocumentId: docId,
  };
}

async function askAgent({ document, question, allowedDocumentIds }) {
  // If this document doesn't have an orcDocumentId yet, auto-index it now
  if (!document.orcDocumentId && document.filePath && fs.existsSync(document.filePath)) {
    try {
      const extracted = await extractDocument({
        filePath: document.filePath,
        originalname: document.title,
      });
      if (extracted.orcDocumentId) {
        document.orcDocumentId = extracted.orcDocumentId;
        if (typeof document.save === "function") {
          await document.save();
        }
      }
    } catch (e) {
      console.warn("Could not auto-index existing document into ORC:", e.message);
    }
  }

  // Strict multi-tenant isolation: only search documents belonging to this user
  let allowed = null;
  if (Array.isArray(allowedDocumentIds)) {
    allowed = allowedDocumentIds;
  } else if (document?.orcDocumentId) {
    allowed = [document.orcDocumentId];
  } else {
    allowed = [];
  }

  const payload = {
    question,
    document_id: document.orcDocumentId || null,
    allowed_document_ids: allowed,
    agent_mode: "auto",
  };

  const res = await fetch(`${ORC_BASE_URL}/api/chat/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ORC chat query failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const answer = data.answer;

  let agentId = "explainer";
  let agentName = "Explainer agent";

  if (answer.agent_used === "requirements_deadline") {
    agentId = "deadline";
    agentName = "Requirements & Deadline agent";
  } else if (answer.agent_used === "action_planner") {
    agentId = "action";
    agentName = "Action plan agent";
  }

  const topCitation = answer.citations && answer.citations.length > 0 ? answer.citations[0] : null;

  return {
    agentId,
    agentName,
    text: answer.answer,
    citation: topCitation
      ? {
          paragraph: topCitation.page_number,
          line: 1,
          sourceText: `[Clause ${topCitation.clause_number || topCitation.page_number}] ${topCitation.source_text}`,
        }
      : null,
    modelName: answer.model_name,
    fallbackUsed: answer.fallback_used,
    tokenUsage: data.token_usage || answer.token_usage || null,
  };
}

module.exports = {
  isAvailable,
  extractDocument,
  askAgent,
};
