import React, { useEffect, useRef, useState } from 'react';
import { Minus, X, Send, RotateCcw } from 'lucide-react';
import {
  OjasAssistantAdapter,
  OjasChatMessage,
  OrbState,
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
    }
  }, [messages, isOpen]);

  useEffect(() => {
    return () => {
      adapter.stopSpeaking?.();
    };
  }, [adapter]);

  const sendPrompt = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || orbState === 'thinking' || orbState === 'processing') return;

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
      const response = await adapter.sendMessage(trimmed, nextHistory);
      const aiMsg: OjasChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        citations: response.citations,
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
              placeholder="Ask NEXAURA about your documents or deadlines..."
              className="flex-1 h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />

            <button
              type="submit"
              disabled={!input.trim() || orbState === 'thinking'}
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
