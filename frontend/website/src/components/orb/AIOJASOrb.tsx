import React from 'react';
import { OrbState } from '../../types/ojas';

interface AIOJASOrbProps {
  orbImageSrc?: string;
  state: OrbState;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  showTooltip?: boolean;
  enableBob?: boolean;
}

export const AIOJASOrb: React.FC<AIOJASOrbProps> = ({
  orbImageSrc = '/orb_clean.png',
  state,
  size = 'lg',
  onClick,
  showTooltip = true,
  enableBob = true,
}) => {
  const isLarge = size === 'lg' || size === 'xl';
  const dims =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'md'
        ? 'w-14 h-14'
        : size === 'xl'
          ? 'w-32 h-32'
          : 'w-20 h-20 sm:w-24 sm:h-24';

  // Dynamic glow colors matching Ares AI desktop agent
  const glowGradient =
    state === 'error'
      ? 'from-rose-600/80 via-red-500/60 to-orange-500/50'
      : state === 'thinking' || state === 'processing'
        ? 'from-orange-500/85 via-amber-500/75 to-yellow-400/65'
        : state === 'listening'
          ? 'from-emerald-400/90 via-teal-500/80 to-cyan-400/70'
          : state === 'speaking'
            ? 'from-purple-500/85 via-indigo-500/75 to-violet-400/65'
            : 'from-blue-500/70 via-indigo-500/60 to-cyan-400/50';

  const pulseRingColor =
    state === 'thinking' || state === 'processing'
      ? 'border-amber-400'
      : state === 'listening'
        ? 'border-emerald-400'
        : state === 'speaking'
          ? 'border-purple-400'
          : 'border-cyan-400';

  // Spin speed matching Ares AI speeds
  const spinClass =
    state === 'thinking' || state === 'processing'
      ? 'ares-orb-spin-fast'
      : state === 'listening' || state === 'speaking'
        ? 'ares-orb-spin-medium'
        : 'ares-orb-spin-slow';

  const statusLabel =
    state === 'thinking'
      ? 'Analyzing your request...'
      : state === 'listening'
      ? 'Listening...'
      : state === 'processing'
      ? 'Executing task...'
      : state === 'speaking'
      ? 'Speaking...'
      : state === 'error'
      ? 'Connection issue – click to retry'
      : 'SARAS AI Assistant • Click to speak or chat';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <div
      className={`relative group inline-flex items-center justify-center select-none ${enableBob && isLarge ? 'ares-orb-bob' : ''
        }`}
    >
      {isLarge && showTooltip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full right-0 mb-3 whitespace-nowrap rounded-xl bg-slate-950/95 border border-slate-800 text-white text-xs font-semibold px-3 py-1.5 shadow-2xl opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-50 backdrop-blur-md"
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${state === 'thinking' || state === 'processing'
                  ? 'bg-amber-400 animate-ping'
                  : state === 'listening'
                    ? 'bg-emerald-400 animate-pulse'
                    : state === 'speaking'
                      ? 'bg-purple-400'
                      : 'bg-cyan-400'
                }`}
            />
            {statusLabel}
          </div>
        </div>
      )}

      {/* Outer Pulse Ring for active states */}
      {(state === 'listening' || state === 'thinking' || state === 'processing') && (
        <span
          aria-hidden="true"
          className={`absolute inset-[-10px] rounded-full border-2 ${pulseRingColor} ares-pulse-ring pointer-events-none`}
        />
      )}

      {/* Dynamic Ares Radial Glow */}
      <span
        aria-hidden="true"
        className={`absolute inset-[-8px] rounded-full bg-gradient-to-tr blur-xl transition-all duration-500 pointer-events-none ${glowGradient} ${state === 'thinking' || state === 'processing'
            ? 'opacity-100 scale-125'
            : 'ares-orb-breathe group-hover:opacity-100 group-hover:scale-115'
          }`}
      />

      {/* Inner ambient glow layer */}
      <span
        aria-hidden="true"
        className={`absolute inset-[-2px] rounded-full bg-gradient-to-r blur-md pointer-events-none transition-all duration-300 ${glowGradient} opacity-70`}
      />

      <Wrapper
        {...(onClick
          ? {
            type: 'button' as const,
            onClick,
            'aria-label': statusLabel,
          }
          : {})}
        className={`relative ${dims} rounded-full flex items-center justify-center p-0.5 transition-transform duration-300 ${onClick
            ? 'cursor-pointer hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-400'
            : ''
          }`}
      >
        <img
          src={orbImageSrc}
          alt="SARAS AI Orb"
          draggable={false}
          className={`w-full h-full object-contain filter drop-shadow-[0_0_16px_rgba(56,189,248,0.55)] select-none ${spinClass}`}
        />

        {/* Audio Speech Wave overlay */}
        {state === 'speaking' && isLarge && (
          <div className="absolute inset-0 rounded-full bg-slate-950/40 backdrop-blur-[1px] flex items-center justify-center gap-1">
            {[0, 0.15, 0.3, 0.1, 0.25].map((delay, i) => (
              <span
                key={i}
                style={{ animationDelay: `${delay}s` }}
                className="w-1 h-6 rounded-full bg-cyan-300 shadow-[0_0_8px_#38bdf8] ares-wave-bar"
              />
            ))}
          </div>
        )}
      </Wrapper>
    </div>
  );
};

export default AIOJASOrb;
