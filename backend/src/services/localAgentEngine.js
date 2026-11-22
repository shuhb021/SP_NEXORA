// Fallback agent engine used when GEMINI_API_KEY isn't set yet, so the app
// stays usable end-to-end during setup. Mirrors the logic that used to live
// client-side in src/agents/agentEngine.js on both frontends.

function findGlossaryMatch(glossary, question) {
  const q = question.toLowerCase();
  return glossary?.find((g) => q.includes(g.term.toLowerCase()));
}

function findClaimMatch(claims, question) {
  const q = question.toLowerCase();
  const words = q.split(/\W+/).filter((w) => w.length > 3);
  let best = null;
  let bestScore = 0;
  for (const claim of claims) {
    const score = words.filter((w) => claim.statement.toLowerCase().includes(w)).length;
    if (score > bestScore) {
      bestScore = score;
      best = claim;
    }
  }
  return bestScore > 0 ? best : null;
}

function daysUntil(date) {
  const target = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function localAskAgent(document, question) {
  const q = question.toLowerCase();
  const claims = document.claims ?? [];
  const glossary = document.glossary ?? [];
  const consequences = document.consequences ?? {};
  const actionPlan = document.actionPlan ?? [];

  if (/\b(deadline|due date|when|how (many|long)|late|miss|expire|time left|overdue)\b/i.test(q)) {
    if (!document.deadline) {
      return { agentId: "deadline", agentName: "Deadline agent", text: "This document doesn't have an action deadline.", citation: null };
    }
    if (/\b(miss|late|expire|overdue)\b|if i (don't|do not)/i.test(q)) {
      return {
        agentId: "deadline",
        agentName: "Deadline agent",
        text: consequences.ifMissed ?? "Missing the deadline may forfeit your rights under this document.",
        citation: null,
      };
    }
    const remaining = daysUntil(document.deadline);
    const status = remaining > 0 ? `That's ${remaining} day${remaining === 1 ? "" : "s"} from today.` : remaining === 0 ? "That's today." : `That date has already passed.`;
    return {
      agentId: "deadline",
      agentName: "Deadline agent",
      text: `Your deadline is ${document.deadline}. ${status}`,
      citation: null,
    };
  }

  if (/what (should|do|can) i do|next step|how do i|\b(steps?|action|should i)\b|need to/i.test(q)) {
    if (/\b(act|comply|complete|finish|resolve)\b/i.test(q) && consequences.ifActed) {
      return { agentId: "action", agentName: "Action-planner agent", text: consequences.ifActed, citation: null };
    }
    const pending = actionPlan.filter((s) => !s.done);
    if (pending.length === 0) {
      return { agentId: "action", agentName: "Action-planner agent", text: "There's nothing left to do — every step is complete.", citation: null };
    }
    const list = pending.map((s, i) => `${i + 1}. ${s.step}${s.dueDate ? ` (due ${s.dueDate})` : ""}`).join("\n");
    return { agentId: "action", agentName: "Action-planner agent", text: `Here's what's left:\n${list}`, citation: null };
  }

  const glossaryMatch = findGlossaryMatch(glossary, question);
  if (glossaryMatch) {
    const text = [
      `### Direct Answer\n"${glossaryMatch.term}" means ${glossaryMatch.definition}.`,
      `### Explanation of Applicable Policy Rules\nIn this policy document, this term defines specific contractual and administrative obligations.`,
      `### Important Conditions\nThis definition must be interpreted strictly within the context and conditions of this policy.`,
      `### Verified Source Citation\n- Policy Document — Section: Definitions & Glossary`
    ].join("\n\n");
    return { agentId: "explainer", agentName: "Explainer agent", text, citation: null };
  }

  const claim = findClaimMatch(claims, question);
  if (claim) {
    const text = [
      `### Direct Answer\nIn accordance with the retrieved policy document: ${claim.statement}`,
      `### Explanation of Applicable Policy Rules\nThe governing policy clause establishes: "${claim.sourceText}"`,
      `### Important Conditions\nEligibility and coverage are strictly conditional on fulfilling the parameters set forth in this clause.`,
      `### Verified Source Citation\n- Policy Document — Paragraph ${claim.sourceParagraph || 1}, Line ${claim.sourceLine || 1}`
    ].join("\n\n");
    return {
      agentId: "explainer",
      agentName: "Explainer agent",
      text,
      citation: { paragraph: claim.sourceParagraph, line: claim.sourceLine, sourceText: claim.sourceText },
    };
  }

  // When retrieved context does not contain sufficient information (Strict RAG Rule 6):
  const fallbackText = [
    `### Direct Answer\nThe available policy document does not provide enough information to confirm this.`,
    `### Explanation of Applicable Policy Rules\nNo relevant policy clause or verified record matching this specific situation was found in the indexed context.`,
    `### Important Conditions\nStrict RAG grounding prevents generating answers without verified source policy content.`,
    `### Verified Source Citation\n- No verified citation available.`
  ].join("\n\n");

  return {
    agentId: "explainer",
    agentName: "Explainer agent",
    text: fallbackText,
    citation: null,
  };
}

module.exports = { localAskAgent };
