import React from 'react';

interface WelcomeSectionProps {
  firstName?: string;
}

export const WelcomeSection: React.FC<WelcomeSectionProps> = ({
  firstName = 'Shubh',
}) => (
  <section className="space-y-1">
    <div className="flex items-center gap-2">
      <h1 className="text-xl sm:text-2xl font-bold text-indigo-900 tracking-tight">
        Welcome back, {firstName}!
      </h1>
      <span className="hidden sm:inline-flex text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
        SARAS AI
      </span>
    </div>
    <p className="text-sm text-slate-600 font-medium">
      Beyond Information. Into Intelligence.
      <span className="hidden sm:inline text-xs text-slate-400 ml-2 font-normal">
        • AI-Powered Document & Life Intelligence
      </span>
    </p>
  </section>
);
