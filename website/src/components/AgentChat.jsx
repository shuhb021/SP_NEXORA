import { useState, useRef, useEffect } from "react";
import { Send, MessageCircleQuestion, Clock, ListChecks, BookOpen } from "lucide-react";
import { routeQuestion } from "../agents/agentEngine";

const agentMeta = {
  explainer: { icon: BookOpen, color: "text-teal-600 bg-teal-50" },
  deadline: { icon: Clock, color: "text-red-600 bg-red-50" },
  action: { icon: ListChecks, color: "text-ink-700 bg-ink-100" },
};

const suggestedQuestions = [
  "What does this document mean?",
  "What happens if I miss the deadline?",
  "What should I do next?",
];

export function AgentChat({ doc }) {
  const [messages, setMessages] = useState([
    {
      role: "system",
      text: "Ask a question about this document. Three specialized agents are ready — an explainer, a deadline checker, and an action planner — each one answers from this document only.",
    },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const ask = (question) => {
    if (!question.trim()) return;
    const result = routeQuestion(doc, question);
    setMessages((prev) => [
      ...prev,
      { role: "user", text: question },
      {
        role: "agent",
        agentId: result.agent.id,
        agentName: result.agent.name,
        text: result.text,
        citation: result.citation,
      },
    ]);
    setInput("");
  };

  return (
    <div className="rounded-card border border-ink-200 bg-white p-6">
      <div className="mb-4 flex items-center gap-2">
        <MessageCircleQuestion size={18} className="text-teal-600" />
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
          Ask about this document
        </h2>
      </div>

      <div ref={scrollRef} className="mb-4 max-h-72 space-y-3 overflow-y-auto pr-1">
        {messages.map((m, i) => {
          if (m.role === "system") {
            return (
              <p key={i} className="text-sm text-ink-500">
                {m.text}
              </p>
            );
          }
          if (m.role === "user") {
            return (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] rounded-card bg-teal-600 px-4 py-2 text-sm text-white">
                  {m.text}
                </p>
              </div>
            );
          }
          const meta = agentMeta[m.agentId] ?? agentMeta.explainer;
          const Icon = meta.icon;
          return (
            <div key={i} className="flex flex-col items-start gap-1.5">
              <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.color}`}>
                <Icon size={12} />
                {m.agentName}
              </div>
              <p className="max-w-[90%] whitespace-pre-line rounded-card bg-ink-50 px-4 py-2.5 text-sm text-ink-800">
                {m.text}
              </p>
              {m.citation && (
                <p className="pl-1 text-xs text-teal-700">
                  Source: Paragraph {m.citation.paragraph}, line {m.citation.line} — "{m.citation.sourceText}"
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {suggestedQuestions.map((q) => (
          <button
            key={q}
            onClick={() => ask(q)}
            className="rounded-full border border-ink-200 px-3 py-1 text-xs text-ink-600 hover:border-teal-400 hover:text-teal-700"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a question about this document…"
          className="flex-1 rounded-card border border-ink-300 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Send question"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-teal-600 text-white hover:bg-teal-700"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
