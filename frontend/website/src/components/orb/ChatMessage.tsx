import React from 'react';
import { FileText } from 'lucide-react';
import { OjasChatMessage } from '../../types/ojas';

interface ChatMessageProps {
  message: OjasChatMessage;
  onCitationClick?: (documentId?: string) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onCitationClick,
}) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'bg-indigo-600 text-white rounded-br-sm'
            : message.isError
            ? 'bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-sm'
            : 'bg-slate-100 text-slate-800 rounded-bl-sm'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>

        {message.citations && message.citations.length > 0 && (
          <div className="mt-2 pt-2 border-t border-slate-200/70 flex flex-wrap gap-1.5">
            {message.citations.map((cit, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onCitationClick?.(cit.documentId)}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-white text-indigo-700 border border-indigo-100 hover:bg-indigo-50"
              >
                <FileText className="w-3 h-3" />
                <span className="truncate max-w-[150px]">{cit.title}</span>
                {cit.page ? <span>p.{cit.page}</span> : null}
              </button>
            ))}
          </div>
        )}

        <span
          className={`block mt-1 text-[10px] ${
            isUser ? 'text-indigo-200 text-right' : 'text-slate-400'
          }`}
        >
          {message.timestamp}
        </span>
      </div>
    </div>
  );
};
