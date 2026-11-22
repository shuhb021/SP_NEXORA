import React from 'react';
import {
  UploadCloud,
  Sparkles,
  BrainCircuit,
  CalendarSearch,
  ListTodo,
} from 'lucide-react';

interface QuickActionsProps {
  onUpload: () => void;
  onAskAI: () => void;
  onAnalyze: () => void;
  onFindDeadline: () => void;
  onGeneratePlan: () => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  onUpload,
  onAskAI,
  onAnalyze,
  onFindDeadline,
  onGeneratePlan,
}) => {
  const actions = [
    {
      label: 'Upload a Document',
      desc: 'Add PDF, scan, or image for OCR',
      icon: UploadCloud,
      onClick: onUpload,
      accent: 'bg-blue-50 text-blue-600 border-blue-100',
    },
    {
      label: 'Ask SARAS AI',
      desc: 'Open SARAS AI assistant orb',
      icon: Sparkles,
      onClick: onAskAI,
      accent: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      label: 'Analyze a Document',
      desc: 'Extract entities & summary',
      icon: BrainCircuit,
      onClick: onAnalyze,
      accent: 'bg-purple-50 text-purple-600 border-purple-100',
    },
    {
      label: 'Find a Deadline',
      desc: 'Scan due dates & renewals',
      icon: CalendarSearch,
      onClick: onFindDeadline,
      accent: 'bg-amber-50 text-amber-600 border-amber-100',
    },
    {
      label: 'Generate Action Plan',
      desc: 'Step-by-step admin checklist',
      icon: ListTodo,
      onClick: onGeneratePlan,
      accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
  ];

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-indigo-900">Quick Actions</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 text-left hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col gap-3 group focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center ${action.accent}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition">
                  {action.label}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                  {action.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
