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

  if (/deadline|due date|when|how (many|long)|late|miss|expire|time left|overdue/i.test(q)) {
    if (!document.deadline) {
      return { agentId: "deadline", agentName: "Deadline agent", text: "This document doesn't have an action deadline.", citation: null };
    }
    if (/miss|late|expire|overdue|if i (don't|do not)/i.test(q)) {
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

  if (/what (should|do|can) i do|next step|how do i|steps?|action|need to|should i/i.test(q)) {
    if (/act|comply|complete|finish|resolve/i.test(q) && consequences.ifActed) {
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
    return { agentId: "explainer", agentName: "Explainer agent", text: `"${glossaryMatch.term}" means: ${glossaryMatch.definition}`, citation: null };
  }
  const claim = findClaimMatch(claims, question);
  if (claim) {
    return {
      agentId: "explainer",
      agentName: "Explainer agent",
      text: claim.statement,
      citation: { paragraph: claim.sourceParagraph, line: claim.sourceLine, sourceText: claim.sourceText },
    };
  }
  return {
    agentId: "explainer",
    agentName: "Explainer agent",
    text: claims[0]?.statement ?? "I don't have enough information from this document to answer that.",
    citation: null,
  };
}

module.exports = { localAskAgent };
