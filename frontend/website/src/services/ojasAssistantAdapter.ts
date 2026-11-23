import { OjasAssistantAdapter, OjasChatMessage } from '../types/ojas';
import { getToken } from '../api/client';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Speech synthesis reference
let _currentUtterance: SpeechSynthesisUtterance | null = null;

// Speech recognition reference
let activeRecognition: any = null;
let currentTranscript = '';

export function createOjasAssistantAdapter(
  customEndpoint?: string
): OjasAssistantAdapter {
  const endpoint = customEndpoint || `${BASE_URL}/documents/chat`;

  return {
    async sendMessage(message: string, history: OjasChatMessage[], windowId?: string) {
      const token = getToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message,
            question: message,
            windowId,
            history: history.map(({ role, content }) => ({ role, content })),
          }),
        });

        if (res.status === 401) {
          return {
            reply: 'Your session has expired. Please log in again to access document intelligence.',
            citations: [],
          };
        }

        if (res.status === 403) {
          const errData = await res.json().catch(() => null);
          return {
            reply: errData?.message || errData?.reply || 'Token limit reached.',
            citations: [],
            tokenUsage: {
              windowTokensUsed: errData?.windowTokensUsed ?? 0,
              windowTokenLimit: errData?.windowTokenLimit ?? 100000,
              totalTokensUsed: errData?.totalTokensUsed ?? 0,
              totalTokenLimit: errData?.totalTokenLimit ?? 550000,
              limitRequestStatus: errData?.limitRequestStatus || 'pending',
              requiresAdminAssignment: Boolean(errData?.requiresAdminAssignment),
              isWindowLimitReached: Boolean(errData?.isWindowLimitReached),
              windowId: errData?.windowId || windowId,
            },
            error: errData?.error,
            requiresAdminAssignment: Boolean(errData?.requiresAdminAssignment),
            isWindowLimitReached: Boolean(errData?.isWindowLimitReached),
          };
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          throw new Error(
            errData?.error || `Assistant request failed with status ${res.status}`
          );
        }

        const data = await res.json();
        return {
          reply:
            data.reply ??
            data.text ??
            data.answer ??
            'I analyzed your document query but found no conclusive details.',
          citations: data.citations || (data.citation ? [data.citation] : []),
          tokenUsage: data.tokenUsage,
        };
      } catch (err: any) {
        console.warn('Backend assistant unreachable, using smart fallback:', err?.message);
        // Friendly fallback response
        const lower = message.toLowerCase();
        let fallbackText =
          'I am NEXAURA, your document intelligence assistant. Beyond Information. Into Intelligence. Upload documents into your vault to analyze deadlines, extract legal claims, or generate compliance checklists.';

        if (/deadline|due|when/i.test(lower)) {
          fallbackText =
            'Check the "Upcoming Deadlines" section on your dashboard or your Document History to review critical upcoming dates.';
        } else if (/upload|how to/i.test(lower)) {
          fallbackText =
            'You can upload documents in PDF or image format using the "Upload Documents" button in the sidebar or quick actions.';
        } else if (/hello|hi|hey/i.test(lower)) {
          fallbackText =
            'Hello! How can I assist you with your documents, deadlines, or action items today?';
        }

        return {
          reply: fallbackText,
          citations: [],
        };
      }
    },

    async getTokenStatus(windowId?: string) {
      const token = getToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const url = `${BASE_URL}/documents/token-status${windowId ? `?windowId=${encodeURIComponent(windowId)}` : ''}`;
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error(`Failed to fetch token status (${res.status})`);
      return await res.json();
    },

    async requestAdminLimit(note?: string) {
      const token = getToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${BASE_URL}/documents/request-limit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ note }),
      });
      if (!res.ok) throw new Error(`Failed to request limit from admin (${res.status})`);
      return await res.json();
    },

    async startVoiceListening() {
      if (typeof window === 'undefined') return;
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (!SpeechRecognition) {
        throw new Error(
          'Speech recognition is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Safari.'
        );
      }

      return new Promise<void>((resolve, reject) => {
        try {
          if (activeRecognition) {
            try {
              activeRecognition.abort();
            } catch {}
          }

          const recognition = new SpeechRecognition();
          recognition.continuous = false;
          recognition.interimResults = false;
          recognition.lang = 'en-US';
          currentTranscript = '';

          recognition.onresult = (event: any) => {
            const transcript = event.results?.[0]?.[0]?.transcript;
            if (transcript) {
              currentTranscript = transcript;
            }
          };

          recognition.onerror = (event: any) => {
            activeRecognition = null;
            reject(new Error(event?.error || 'Voice recognition error'));
          };

          recognition.onend = () => {
            activeRecognition = null;
          };

          activeRecognition = recognition;
          recognition.start();
          resolve();
        } catch (err) {
          activeRecognition = null;
          reject(err);
        }
      });
    },

    async stopVoiceListening(): Promise<string> {
      if (!activeRecognition) {
        return currentTranscript;
      }

      return new Promise((resolve) => {
        const recognition = activeRecognition;
        recognition.onend = () => {
          activeRecognition = null;
          resolve(currentTranscript);
        };
        try {
          recognition.stop();
        } catch {
          activeRecognition = null;
          resolve(currentTranscript);
        }
      });
    },

    async speakText(text: string): Promise<void> {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;

      return new Promise((resolve) => {
        window.speechSynthesis.cancel();
        // Remove markdown formatting
        const cleanText = text.replace(/[*#_`[\]]/g, '').trim();
        if (!cleanText) {
          resolve();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        utterance.onend = () => {
          _currentUtterance = null;
          resolve();
        };

        utterance.onerror = () => {
          _currentUtterance = null;
          resolve();
        };

        _currentUtterance = utterance;
        window.speechSynthesis.speak(utterance);
      });
    },

    stopSpeaking() {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        _currentUtterance = null;
      }
    },
  };
}
