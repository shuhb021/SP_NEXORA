# AI Life Admin Navigator

Turns a confusing life-admin document — an insurance denial, an eviction notice, a benefits
letter — into a plain-English explanation, a deadline, and a checklist of next steps, with every
AI claim traceable back to the exact sentence in the source document.

This is a **functional demo** built to prove the product experience and interaction model for
client and user testing. See the in-app **Scope** page (`/scope`) for a full breakdown of what's
real today versus what a production rollout would add.

## Running it

```bash
npm install
npm run dev
```

## What's actually working

- **Full flow**: upload → document review → verify claims against source → action plan → history.
- **Click-to-verify citations**: an AI claim's source sentence is only highlighted after the user
  clicks "Verify against the document" — the click is the trust mechanism, not a default overlay.
- **Three specialized chat agents** on the document review screen — Explainer, Deadline, and
  Action-planner — that answer follow-up questions grounded entirely in that document's own
  extracted data (claims, glossary terms, dates, action steps). See
  [`src/agents/agentEngine.js`](src/agents/agentEngine.js).
- **Confirm-gated action plan**: no checklist item completes without an explicit user
  confirmation step — nothing is auto-submitted.
- **Document history** with status tracking (needs review / in progress / resolved).

## Architecture notes

- React + Vite + Tailwind CSS v4 (CSS-based theme in `src/index.css`, no `tailwind.config.js`).
- All document data is mocked in [`src/data/mockDocuments.js`](src/data/mockDocuments.js) — no
  backend, no OCR, no external API calls.
- The three agents are **rule-based, not hardcoded per question** — they parse the user's
  question and match it against the document's structured data (claims, glossary, deadlines,
  action steps) at runtime, then answer with a citation when one exists. Swapping in a real LLM
  (e.g. the Claude API) later means replacing the matching logic inside each agent's `answer()`
  function in `agentEngine.js` — the agent interface, routing, and chat UI don't need to change.

## Design system

- **Teal** is the primary/trust color — deliberately not the generic SaaS blue.
- **Red** is reserved strictly for deadline urgency (`DeadlineBadge`) — never decorative.
- **Serif** (Source Serif 4) for AI-generated explanations; **sans** (Inter) for UI chrome;
  **mono** (IBM Plex Mono) for raw document text — the typography itself signals "AI voice" vs.
  "the literal document."
- Flat design, 12px card radius, no gradients or drop shadows.

## Next steps toward production

See `/scope` in the running app, or the "Planned for production" list there — real OCR, a real
LLM for extraction/summarization/open-ended Q&A, persistence, auth, and confidence scores driven
by actual model uncertainty rather than fixed labels.
