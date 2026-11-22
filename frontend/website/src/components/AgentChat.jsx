import { useState, useRef, useEffect } from "react";
import { Send, MessageCircleQuestion, Clock, ListChecks, BookOpen, Loader2, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { askAgent } from "../api/client";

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
      text: "Ask a question about this document with text or voice. Grounded in exact clauses, standards, and deadlines.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Speech Recognition setup (Web Speech API)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInput(transcript);
          ask(transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert("Voice input is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const speakText = (text, idx) => {
    if (!window.speechSynthesis) return;

    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#_`\[\]]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingIdx(null);
    utterance.onerror = () => setSpeakingIdx(null);

    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utterance);
  };

  const ask = async (question) => {
    if (!question.trim() || isAsking) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setIsAsking(true);
    try {
      const result = await askAgent(doc.id, question);
      setMessages((prev) => [
        ...prev,
        {
          role: "agent",
          agentId: result.agentId,
          agentName: result.agentName,
          text: result.text,
          citation: result.citation,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "agent",
          agentId: "explainer",
          agentName: "Explainer agent",
          text: err.message || "Something went wrong answering that question. Please try again.",
          citation: null,
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="rounded-card border border-ink-200 bg-white p-6 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircleQuestion size={18} className="text-teal-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
            Ask about this document
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">
            ORC Intelligence Active
          </span>
        </div>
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
          const isSpeaking = speakingIdx === i;

          return (
            <div key={i} className="flex flex-col items-start gap-1.5">
              <div className="flex items-center justify-between w-full">
                <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.color}`}>
                  <Icon size={12} />
                  {m.agentName}
                </div>
                <button
                  type="button"
                  onClick={() => speakText(m.text, i)}
                  className="flex items-center gap-1 text-xs text-ink-400 hover:text-teal-700 p-1 rounded"
                  title={isSpeaking ? "Stop speech" : "Listen to answer"}
                >
                  {isSpeaking ? <VolumeX size={14} className="text-teal-600 animate-pulse" /> : <Volume2 size={14} />}
                  <span className="text-[11px]">{isSpeaking ? "Stop" : "Read aloud"}</span>
                </button>
              </div>
              <p className="max-w-[95%] whitespace-pre-line rounded-card bg-ink-50 px-4 py-2.5 text-sm text-ink-800 border border-ink-100">
                {m.text}
              </p>
              {m.citation && (
                <p className="pl-1 text-xs text-teal-700 font-mono">
                  Source: {m.citation.sourceText}
                </p>
              )}
            </div>
          );
        })}
        {isAsking && (
          <div className="flex flex-col items-start gap-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-600">
              <Loader2 size={12} className="animate-spin" />
              ORC reasoning & retrieval…
            </div>
            <p className="max-w-[90%] rounded-card bg-ink-50 px-4 py-2.5 text-sm text-ink-400">
              Searching clauses in Qdrant & BM25…
            </p>
          </div>
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {suggestedQuestions.map((q) => (
          <button
            key={q}
            onClick={() => ask(q)}
            disabled={isAsking}
            className="rounded-full border border-ink-200 px-3 py-1 text-xs text-ink-600 hover:border-teal-400 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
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
        <button
          type="button"
          onClick={toggleVoiceInput}
          aria-label={isListening ? "Stop listening" : "Ask with voice"}
          title={isListening ? "Listening... click to stop" : "Ask question using voice microphone"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-card border transition-all ${
            isListening
              ? "bg-red-500 text-white border-red-600 animate-pulse"
              : "border-ink-300 text-ink-600 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-300"
          }`}
        >
          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isListening ? "Listening to your voice… speak now" : "Type or speak a question about this document…"}
          disabled={isAsking}
          className="flex-1 rounded-card border border-ink-300 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none disabled:opacity-60 transition-colors"
        />

        <button
          type="submit"
          aria-label="Send question"
          disabled={isAsking || !input.trim()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-teal-600 text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

