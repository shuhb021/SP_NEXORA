import { Link } from "react-router-dom";
import { ChevronLeft, CheckCircle2, Circle } from "lucide-react";

const builtNow = [
  "Full upload → review → verify → act → history flow, working end to end",
  "Click-to-verify citation mechanism: every AI claim highlights its exact source sentence, with a paragraph/line tag",
  "Three specialized agents (Explainer, Deadline, Action-planner) that answer follow-up questions grounded in the document's own extracted data, with citations",
  "Action plan with required per-step confirmation — no auto-submission of anything",
  "Document history with status tracking (needs review / in progress / resolved)",
  "Teal/red design system built around trust and urgency signaling, not generic SaaS styling",
];

const productionNext = [
  "Real OCR / document ingestion (Google Document AI, AWS Textract, or Tesseract) to replace typed-in extracted text",
  "A real LLM (Claude) for claim extraction, summarization, and open-ended Q&A — the current agents are grounded in scripted document data, not free-form reasoning",
  "A persistence layer (Postgres + object storage) so uploads, verifications, and action plans survive reloads and sync across devices",
  "Authentication and per-user document ownership",
  "Confidence scoring driven by real model uncertainty rather than fixed labels",
  "Multi-language support for non-English documents",
  "Human-in-the-loop review queue for low-confidence extractions before anything reaches the user",
];

function ScopeItem({ text, done }) {
  const Icon = done ? CheckCircle2 : Circle;
  return (
    <li className="flex items-start gap-3">
      <Icon size={18} className={done ? "mt-0.5 shrink-0 text-teal-600" : "mt-0.5 shrink-0 text-ink-400"} />
      <span className="text-ink-800">{text}</span>
    </li>
  );
}

export function ScopePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900">
        <ChevronLeft size={16} />
        Back to upload
      </Link>

      <h1 className="text-2xl font-semibold text-ink-900">Project scope</h1>
      <p className="mt-2 text-ink-600">
        This build is a functional demo meant to prove the product experience and interaction
        model — not a production system. Here's exactly what's real today versus what a
        production rollout would add.
      </p>

      <div className="mt-8 rounded-card border border-teal-200 bg-teal-50 p-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-teal-700">
          Working today
        </h2>
        <ul className="space-y-3">
          {builtNow.map((item) => (
            <ScopeItem key={item} text={item} done />
          ))}
        </ul>
      </div>

      <div className="mt-6 rounded-card border border-ink-200 bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-500">
          Planned for production
        </h2>
        <ul className="space-y-3">
          {productionNext.map((item) => (
            <ScopeItem key={item} text={item} />
          ))}
        </ul>
      </div>

      <div className="mt-6 rounded-card border border-ink-200 bg-ink-50 p-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-500">
          How the agents work right now
        </h2>
        <p className="text-sm leading-relaxed text-ink-700">
          The Explainer, Deadline, and Action-planner agents run entirely in the browser with no
          external API calls. Each agent matches your question against that document's own
          claims, glossary terms, dates, and action steps, then answers using only that data —
          so every answer is traceable and nothing is invented. This keeps the demo free to run
          and instant to respond. Swapping in a real language model later means replacing the
          matching logic in <code className="rounded bg-white px-1 py-0.5 text-xs">src/agents/agentEngine.js</code> with
          API calls — the agent interface and the chat UI stay the same.
        </p>
      </div>
    </div>
  );
}
