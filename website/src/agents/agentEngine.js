// Local, rule-based agent engine. No external API calls — every answer is
// derived from the document's own extracted data, so answers stay grounded
// and traceable. Swapping in a real LLM later means replacing the `answer`
// function bodies below with API calls; the agent interface stays the same.

function formatDate(date) {
  if (!date) return null;
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function daysUntil(date) {
  const target = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function findGlossaryMatch(doc, question) {
  const q = question.toLowerCase();
  return doc.glossary?.find((g) => q.includes(g.term.toLowerCase()));
}

function findClaimMatch(doc, question) {
  const q = question.toLowerCase();
  const words = q.split(/\W+/).filter((w) => w.length > 3);
  let best = null;
  let bestScore = 0;
  for (const claim of doc.claims) {
    const claimWords = claim.statement.toLowerCase();
    const score = words.filter((w) => claimWords.includes(w)).length;
    if (score > bestScore) {
      bestScore = score;
      best = claim;
    }
  }
  return bestScore > 0 ? best : null;
}

const explainerAgent = {
  id: "explainer",
  name: "Explainer agent",
  description: "Answers questions about what the document means",
  handles: (q) =>
    /what (does|is|means?)|why|explain|understand|mean by/i.test(q),
  answer: (doc, question) => {
    const glossary = findGlossaryMatch(doc, question);
    if (glossary) {
      return {
        text: `"${glossary.term}" means: ${glossary.definition}`,
        citation: null,
      };
    }
    const claim = findClaimMatch(doc, question);
    if (claim) {
      return {
        text: claim.statement,
        citation: { paragraph: claim.sourceParagraph, line: claim.sourceLine, sourceText: claim.sourceText },
      };
    }
    return {
      text: `This is a ${doc.type.toLowerCase()}. In plain terms: ${doc.claims[0]?.statement ?? "we couldn't find a plain-English summary for that yet."} Try asking about a specific term or deadline in the document.`,
      citation: null,
    };
  },
};

const deadlineAgent = {
  id: "deadline",
  name: "Deadline agent",
  description: "Answers questions about dates, timing, and what happens if you miss them",
  handles: (q) =>
    /deadline|due date|when|how (many|long)|late|miss|expire|time left|overdue/i.test(q),
  answer: (doc, question) => {
    const q = question.toLowerCase();
    if (!doc.deadline) {
      return { text: "This document doesn't have an action deadline.", citation: null };
    }
    const remaining = daysUntil(doc.deadline);
    if (/miss|late|expire|overdue|if i (don't|do not)/i.test(q)) {
      return {
        text: doc.consequences?.ifMissed ?? "Missing the deadline may forfeit your rights under this document — check the original text for specifics.",
        citation: null,
      };
    }
    const deadlineClaim = doc.claims.find((c) => c.sourceText.toLowerCase().includes("deadline") || c.sourceText.toLowerCase().includes("vacate"));
    const status = remaining > 0
      ? `That's ${remaining} day${remaining === 1 ? "" : "s"} from today.`
      : remaining === 0
        ? "That's today."
        : `That date has already passed (${Math.abs(remaining)} day${Math.abs(remaining) === 1 ? "" : "s"} ago).`;
    return {
      text: `Your deadline is ${formatDate(doc.deadline)}. ${status}`,
      citation: deadlineClaim
        ? { paragraph: deadlineClaim.sourceParagraph, line: deadlineClaim.sourceLine, sourceText: deadlineClaim.sourceText }
        : null,
    };
  },
};

const actionAgent = {
  id: "action",
  name: "Action-planner agent",
  description: "Answers questions about what to do next",
  handles: (q) =>
    /what (should|do|can) i do|next step|how do i|steps?|action|need to|should i/i.test(q),
  answer: (doc, question) => {
    const q = question.toLowerCase();
    if (/act|comply|complete|finish|resolve/i.test(q) && doc.consequences?.ifActed) {
      return { text: doc.consequences.ifActed, citation: null };
    }
    const pending = doc.actionPlan?.filter((s) => !s.done) ?? [];
    if (pending.length === 0) {
      return { text: "There's nothing left to do on this document — every step is marked complete.", citation: null };
    }
    const list = pending.map((s, i) => `${i + 1}. ${s.step} (due ${formatDate(s.dueDate)})`).join("\n");
    return {
      text: `Here's what's left:\n${list}`,
      citation: null,
    };
  },
};

export const agents = [explainerAgent, deadlineAgent, actionAgent];

export function routeQuestion(doc, question) {
  const agent = agents.find((a) => a.handles(question)) ?? explainerAgent;
  const result = agent.answer(doc, question);
  return { agent, ...result };
}
