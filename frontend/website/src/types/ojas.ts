export type OrbState =
  | 'idle'
  | 'thinking'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'error';

export interface OjasDocument {
  id: string;
  name: string;
  docType: string;
  issuerOrSource?: string;
  uploadDate: string;
  status: 'verified' | 'processed' | 'processing' | 'failed';
}

export interface OjasAnalysis {
  id: string;
  documentId: string;
  documentTitle: string;
  summaryPreview: string;
  analysisDate: string;
  status: 'completed' | 'in_progress' | 'needs_review';
  tag?: string;
}

export interface OjasDeadline {
  id: string;
  title: string;
  relatedDocument: string;
  documentId?: string;
  dueDate: string;
  priority: 'high' | 'medium' | 'low';
  status: 'upcoming' | 'due_soon' | 'overdue' | 'completed';
}

export interface OjasChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  citations?: Array<{ title: string; documentId?: string; page?: number }>;
  isError?: boolean;
}

export interface OjasAssistantAdapter {
  sendMessage: (
    message: string,
    history: OjasChatMessage[]
  ) => Promise<{
    reply: string;
    citations?: Array<{ title: string; documentId?: string; page?: number }>;
  }>;
  startVoiceListening?: () => Promise<void>;
  stopVoiceListening?: () => Promise<string | void>;
  speakText?: (text: string) => Promise<void>;
  stopSpeaking?: () => void;
}
