import React from 'react';
import { Mic, MicOff, VolumeX } from 'lucide-react';
import { OrbState } from '../../types/ojas';

interface VoiceControlsProps {
  orbState: OrbState;
  voiceSupported: boolean;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  orbState,
  voiceSupported,
  onToggleListening,
  onStopSpeaking,
}) => {
  const isListening = orbState === 'listening';
  const isSpeaking = orbState === 'speaking';

  return (
    <div className="flex items-center gap-1">
      {isSpeaking && (
        <button
          type="button"
          onClick={onStopSpeaking}
          title="Stop speaking"
          aria-label="Stop speaking"
          className="p-2 rounded-xl text-amber-600 bg-amber-50 hover:bg-amber-100 transition"
        >
          <VolumeX className="w-4 h-4" />
        </button>
      )}
      <button
        type="button"
        disabled={!voiceSupported}
        onClick={onToggleListening}
        title={
          !voiceSupported
            ? 'Voice STT not configured'
            : isListening
            ? 'Stop listening'
            : 'Start voice input'
        }
        aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
        className={`p-2 rounded-xl transition ${
          !voiceSupported
            ? 'text-slate-300 cursor-not-allowed'
            : isListening
            ? 'bg-cyan-50 text-cyan-600 ring-1 ring-cyan-300 animate-pulse'
            : 'text-slate-500 hover:bg-slate-100 hover:text-indigo-600'
        }`}
      >
        {isListening ? (
          <MicOff className="w-4 h-4" />
        ) : (
          <Mic className="w-4 h-4" />
        )}
      </button>
    </div>
  );
};
