import React, { useEffect, useRef, useState } from 'react';
import { Minus, X, Send, RotateCcw, PlusCircle, ShieldAlert, Cpu } from 'lucide-react';
import {
  OjasAssistantAdapter,
  OjasChatMessage,
  OrbState,
  TokenUsageData,
} from '../../types/ojas';
import { AIOJASOrb } from './AIOJASOrb';
import { ChatMessage } from './ChatMessage';
import { VoiceControls } from './VoiceControls';

interface AIOJASOrbWidgetProps {
  userName: string;
  orbImageSrc?: string;
  adapter: OjasAssistantAdapter;
  controlledOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCitationClick?: (documentId?: string) => void;
}

export const AIOJASOrbWidget: React.FC<AIOJASOrbWidgetProps> = ({
  userName,
  orbImageSrc = '/orb_clean.png',
  adapter,
  controlledOpen,
  onOpenChange,
  onCitationClick,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    const handleOpen = () => {
      setInternalOpen(true);
      onOpenChange?.(true);
    };
    window.addEventListener('open-ojas-orb', handleOpen);
    return () => window.removeEventListener('open-ojas-orb', handleOpen);
  }, [onOpenChange]);

  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [input, setInput] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [windowId, setWindowId] = useState<string>(() => 'win_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  const [tokenUsage, setTokenUsage] = useState<TokenUsageData>({
    windowTokensUsed: 0,
    windowTokenLimit: 100000,
    totalTokensUsed: 0,
    totalTokenLimit: 550000,
    limitRequestStatus: 'none',
  });
  const [isRequestingLimit, setIsRequestingLimit] = useState(false);
  const [adminRequestSuccess, setAdminRequestSuccess] = useState<string | null>(null);

  const [messages, setMessages] = useState<OjasChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Hello ${userName}! I am NEXAURA. How can I help you today?`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      // Fetch fresh token status
      adapter.getTokenStatus?.(windowId).then((status) => {
        if (status) {
          setTokenUsage((prev) => ({ ...prev, ...status }));
        }
      }).catch(() => null);
    }
  }, [messages, isOpen, windowId, adapter]);

  useEffect(() => {
    return () => {
      adapter.stopSpeaking?.();
    };
  }, [adapter]);

  const startNewWindow = () => {
    const nextWinId = 'win_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    setWindowId(nextWinId);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: `Started a fresh conversation window (100K token context). How can I assist you?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setTokenUsage((prev) => ({
      ...prev,
      windowTokensUsed: 0,
      isWindowLimitReached: false,
      windowId: nextWinId,
    }));
  };

  const handleRequestAdminLimit = async () => {
    if (!adapter.requestAdminLimit || isRequestingLimit) return;
    setIsRequestingLimit(true);
    try {
      await adapter.requestAdminLimit('User reached 550K token quota limit across all windows.');
      setTokenUsage((prev) => ({ ...prev, limitRequestStatus: 'pending' }));
      setAdminRequestSuccess('Limit request submitted to Administrator! Awaiting new limit assignment.');
    } catch {
      setAdminRequestSuccess('Could not submit request. Please try again.');
    } finally {
      setIsRequestingLimit(false);
    }
  };

  const isTotalLimitReached = (tokenUsage.totalTokensUsed || 0) >= (tokenUsage.totalTokenLimit ?? 550000);
  const isWindowLimitReached = (tokenUsage.windowTokensUsed || 0) >= (tokenUsage.windowTokenLimit ?? 100000);

  const sendPrompt = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || orbState === 'thinking' || orbState === 'processing') return;

    if (isTotalLimitReached) {
      alert("Total token limit of 550,000 tokens reached across all windows. Please wait for an administrator to assign a new limit.");
      return;
    }
    if (isWindowLimitReached) {
      alert("Window limit of 100,000 tokens reached for this window. Please click 'Start New Window' to continue.");
      return;
    }

    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: OjasChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLastFailedPrompt(null);
    setOrbState('thinking');

    try {
      const response = await adapter.sendMessage(trimmed, nextHistory, windowId);
      if (response.tokenUsage) {
        setTokenUsage(response.tokenUsage);
      }

      const aiMsg: OjasChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        citations: response.citations,
        tokenUsage: response.tokenUsage,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessages((prev) => [...prev, aiMsg]);

      if (adapter.speakText) {
        setOrbState('speaking');
        await adapter.speakText(response.reply);
      }
      setOrbState('idle');
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : 'Unable to reach NEXAURA assistant. Please try again.';
      setLastFailedPrompt(trimmed);
      setOrbState('error');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: errText,
          isError: true,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    }
  };

  const handleToggleListening = async () => {
    if (!adapter.startVoiceListening || !adapter.stopVoiceListening) return;

    if (orbState === 'listening') {
      setOrbState('processing');
      try {
        const transcript = await adapter.stopVoiceListening();
        setOrbState('idle');
        if (typeof transcript === 'string' && transcript.trim()) {
          await sendPrompt(transcript);
        }
      } catch {
        setOrbState('error');
      }
    } else {
      try {
        setOrbState('listening');
        await adapter.startVoiceListening();
      } catch {
        setOrbState('error');
      }
    }
  };

  const statusText =
    orbState === 'thinking'
      ? 'Analyzing your request...'
      : orbState === 'listening'
      ? 'Listening...'
      : orbState === 'processing'
      ? 'Processing voice...'
      : orbState === 'speaking'
      ? 'Speaking...'
      : orbState === 'error'
      ? 'Action failed'
      : 'Online • Document Intelligence';

  return (
    <>
      {isOpen && (
        <section
          aria-label="NEXAURA Assistant"
          className="fixed z-50 inset-3 sm:inset-auto sm:bottom-28 sm:right-6 sm:w-[400px] sm:h-[560px] max-h-[calc(100vh-8rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 bg-slate-950 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AIOJASOrb
                orbImageSrc={orbImageSrc}
                state={orbState}
                size="sm"
                showTooltip={false}
              />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-tight">NEXAURA</h2>
                <p className="text-[11px] text-cyan-300/90 truncate">
                  {statusText}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={startNewWindow}
                title="Start New Conversation Window (100K Token Limit)"
                aria-label="Start new conversation window"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition"
              >
                <PlusCircle className="w-4 h-4 text-cyan-400" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Minimize"
                aria-label="Minimize assistant panel"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  adapter.stopSpeaking?.();
                  setOrbState('idle');
                  setOpen(false);
                }}
                title="Close"
                aria-label="Close assistant panel"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Token Tracking Status Pill */}
          <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-slate-300 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>Window: <strong className={isWindowLimitReached ? 'text-rose-400' : 'text-slate-100'}>{(tokenUsage.windowTokensUsed || 0).toLocaleString()}</strong> / 100K</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Account Total: <strong className={isTotalLimitReached ? 'text-rose-400' : 'text-slate-100'}>{(tokenUsage.totalTokensUsed || 0).toLocaleString()}</strong> / 550K</span>
            </div>
          </div>

          {/* Window Limit (100K) Alert Banner */}
          {isWindowLimitReached && !isTotalLimitReached && (
            <div className="bg-amber-50 border-b border-amber-200 px-3 py-2 flex items-center justify-between text-xs text-amber-900">
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>100K context window limit reached.</span>
              </div>
              <button
                type="button"
                onClick={startNewWindow}
                className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs transition"
              >
                New Window
              </button>
            </div>
          )}

          {/* Total Account Limit (550K) Alert Banner */}
          {isTotalLimitReached && (
            <div className="bg-rose-50 border-b border-rose-200 px-3 py-2.5 flex flex-col gap-1.5 text-xs text-rose-900">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>550K Token Limit Reached</span>
                </div>
                {tokenUsage.limitRequestStatus === 'pending' ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium text-[11px]">
                    Admin Request Pending
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestAdminLimit}
                    disabled={isRequestingLimit}
                    className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition disabled:opacity-50"
                  >
                    {isRequestingLimit ? 'Submitting...' : 'Request Admin New Limit'}
                  </button>
                )}
              </div>
              <p className="text-[11px] text-rose-700 leading-tight">
                All windows total limit of 550K tokens reached. Contact admin to assign a new quota limit.
              </p>
              {adminRequestSuccess && (
                <p className="text-[11px] text-emerald-700 font-medium">{adminRequestSuccess}</p>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                onCitationClick={onCitationClick}
              />
            ))}

            {orbState === 'thinking' && (
              <div className="flex items-center gap-2 text-xs text-indigo-600 font-medium px-1">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                Analyzing your request...
              </div>
            )}

            {orbState === 'error' && lastFailedPrompt && (
              <button
                type="button"
                onClick={() => sendPrompt(lastFailedPrompt)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry last request
              </button>
            )}

            <div ref={listEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 border-t border-slate-200 bg-slate-50/70 flex items-center gap-2"
          >
            <VoiceControls
              orbState={orbState}
              voiceSupported={Boolean(
                adapter.startVoiceListening && adapter.stopVoiceListening
              )}
              onToggleListening={handleToggleListening}
              onStopSpeaking={() => {
                adapter.stopSpeaking?.();
                setOrbState('idle');
              }}
            />

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTotalLimitReached || isWindowLimitReached}
              placeholder={
                isTotalLimitReached
                  ? "550K limit reached • Awaiting Admin assignment"
                  : isWindowLimitReached
                  ? "100K window limit reached • Start a new window"
                  : "Ask NEXAURA about your documents or deadlines..."
              }
              className="flex-1 h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-400"
            />

            <button
              type="submit"
              disabled={!input.trim() || orbState === 'thinking' || isTotalLimitReached || isWindowLimitReached}
              aria-label="Send message"
              className="h-10 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white flex items-center justify-center transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      <div className="fixed bottom-6 right-6 z-50">
        <AIOJASOrb
          orbImageSrc={orbImageSrc}
          state={orbState}
          size="lg"
          onClick={() => {
            if (orbState === 'error' && !isOpen) setOrbState('idle');
            setOpen(!isOpen);
          }}
        />
      </div>
    </>
  );
};
