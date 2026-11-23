import { useState, useRef, useEffect } from "react";
import { Send, MessageCircleQuestion, Clock, ListChecks, BookOpen, Loader2, Mic, MicOff, Volume2, VolumeX, Cpu, ShieldAlert, PlusCircle } from "lucide-react";
import { askAgent, getTokenStatus, requestLimit } from "../api/client";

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
  const [windowId, setWindowId] = useState(() => "win_doc_" + Date.now().toString(36));
  const [tokenUsage, setTokenUsage] = useState({
    windowTokensUsed: 0,
    windowTokenLimit: 100000,
    totalTokensUsed: 0,
    totalTokenLimit: 550000,
    limitRequestStatus: "none",
  });
  const [isRequestingLimit, setIsRequestingLimit] = useState(false);
  const [adminStatusMsg, setAdminStatusMsg] = useState(null);
  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    getTokenStatus(windowId)
      .then((status) => {
        if (status) setTokenUsage((prev) => ({ ...prev, ...status }));
      })
      .catch(() => null);
  }, [windowId]);

  const isTotalLimitReached = (tokenUsage.totalTokensUsed || 0) >= (tokenUsage.totalTokenLimit ?? 550000);
  const isWindowLimitReached = (tokenUsage.windowTokensUsed || 0) >= (tokenUsage.windowTokenLimit ?? 100000);

  const startNewWindow = () => {
    const nextWin = "win_doc_" + Date.now().toString(36);
    setWindowId(nextWin);
    setMessages([
      {
        role: "system",
        text: "Started new conversation window (100K token context limit). Ask any question grounded in exact clauses.",
      },
    ]);
    setTokenUsage((prev) => ({ ...prev, windowTokensUsed: 0, windowId: nextWin }));
  };

  const handleRequestAdminLimit = async () => {
    if (isRequestingLimit) return;
    setIsRequestingLimit(true);
    try {
      await requestLimit("User reached 550K token quota in Document Review window.");
      setTokenUsage((prev) => ({ ...prev, limitRequestStatus: "pending" }));
      setAdminStatusMsg("Limit request submitted to Administrator! Awaiting new limit assignment.");
    } catch {
      setAdminStatusMsg("Failed to submit limit request.");
    } finally {
      setIsRequestingLimit(false);
    }
  };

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
      const result = await askAgent(doc.id, question, windowId);
      if (result.tokenUsage) {
        setTokenUsage(result.tokenUsage);
      }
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
      if (err.data && (err.status === 403 || err.data.requiresAdminAssignment || err.data.isWindowLimitReached)) {
        setTokenUsage((prev) => ({
          ...prev,
          totalTokensUsed: err.data.totalTokensUsed ?? prev.totalTokensUsed,
          totalTokenLimit: err.data.totalTokenLimit ?? prev.totalTokenLimit,
          windowTokensUsed: err.data.windowTokensUsed ?? prev.windowTokensUsed,
          windowTokenLimit: err.data.windowTokenLimit ?? prev.windowTokenLimit,
          limitRequestStatus: err.data.limitRequestStatus || "pending",
        }));
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "agent",
          agentId: "explainer",
          agentName: "Explainer agent",
          text: err.data?.message || err.message || "Something went wrong answering that question. Please try again.",
          citation: null,
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="rounded-card border border-ink-200 bg-white p-6 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircleQuestion size={18} className="text-teal-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
            Ask about this document
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">
            AI Intelligence Active
          </span>
        </div>
      </div>

      {/* Token Usage Header Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between rounded-lg bg-ink-50 px-3 py-1.5 text-xs text-ink-600 border border-ink-100 gap-2">
        <div className="flex items-center gap-1.5">
          <Cpu size={14} className="text-teal-600" />
          <span>Window Context: <strong className={isWindowLimitReached ? "text-red-600" : "text-ink-900"}>{(tokenUsage.windowTokensUsed || 0).toLocaleString()}</strong> / 100K</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Account Total: <strong className={isTotalLimitReached ? "text-red-600" : "text-ink-900"}>{(tokenUsage.totalTokensUsed || 0).toLocaleString()}</strong> / 550K</span>
          <button
            type="button"
            onClick={startNewWindow}
            className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-800 font-medium"
            title="Start fresh conversation window (100K limit)"
          >
            <PlusCircle size={13} /> New Window
          </button>
        </div>
      </div>

      {/* Window Limit (100K) Alert Banner */}
      {isWindowLimitReached && !isTotalLimitReached && (
        <div className="mb-3 rounded-lg bg-amber-50 border border-amber-200 p-2.5 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-1.5">
            <ShieldAlert size={15} className="text-amber-600 shrink-0" />
            <span>100K token context limit reached for this window.</span>
          </div>
          <button
            type="button"
            onClick={startNewWindow}
            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs transition"
          >
            New Window
          </button>
        </div>
      )}

      {/* Account Total Limit (550K) Alert Banner */}
      {isTotalLimitReached && (
        <div className="mb-3 rounded-lg bg-rose-50 border border-rose-200 p-3 flex flex-col gap-2 text-xs text-rose-900">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-semibold">
              <ShieldAlert size={15} className="text-rose-600 shrink-0" />
              <span>550K Total Token Limit Reached</span>
            </div>
            {tokenUsage.limitRequestStatus === "pending" ? (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium text-[11px]">
                Admin Request Pending
              </span>
            ) : (
              <button
                type="button"
                onClick={handleRequestAdminLimit}
                disabled={isRequestingLimit}
                className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition disabled:opacity-50"
              >
                {isRequestingLimit ? "Submitting..." : "Request Admin New Limit"}
              </button>
            )}
          </div>
          <p className="text-[11px] text-rose-700">
            Total limit of 550K tokens reached across all windows for this user ID. An admin must assign a new limit.
          </p>
          {adminStatusMsg && (
            <p className="text-[11px] text-emerald-700 font-medium">{adminStatusMsg}</p>
          )}
        </div>
      )}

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
              AI reasoning & retrieval…
            </div>
            <p className="max-w-[90%] rounded-card bg-ink-50 px-4 py-2.5 text-sm text-ink-400">
              Analyzing document clauses…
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
          disabled={isAsking || isTotalLimitReached || isWindowLimitReached}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-card border transition-all ${
            isListening
              ? "bg-red-500 text-white border-red-600 animate-pulse"
              : "border-ink-300 text-ink-600 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-300 disabled:opacity-40"
          }`}
        >
          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isTotalLimitReached
              ? "Account 550K limit reached • Awaiting Admin assignment"
              : isWindowLimitReached
              ? "Window 100K limit reached • Start a new window above"
              : isListening
              ? "Listening to your voice… speak now"
              : "Type or speak a question about this document…"
          }
          disabled={isAsking || isTotalLimitReached || isWindowLimitReached}
          className="flex-1 rounded-card border border-ink-300 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-500 focus:outline-none disabled:bg-ink-100 disabled:opacity-60 transition-colors"
        />

        <button
          type="submit"
          aria-label="Send question"
          disabled={isAsking || !input.trim() || isTotalLimitReached || isWindowLimitReached}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-teal-600 text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

