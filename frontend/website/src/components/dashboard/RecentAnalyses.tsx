import React from 'react';
import { BrainCircuit, ArrowRight } from 'lucide-react';
import { OjasAnalysis } from '../../types/ojas';

interface RecentAnalysesProps {
  analyses: OjasAnalysis[];
  onViewAnalysis: (analysis: OjasAnalysis) => void;
}

const cardTints = [
  'bg-blue-50/70 border-blue-100',
  'bg-indigo-50/70 border-indigo-100',
  'bg-emerald-50/70 border-emerald-100',
  'bg-purple-50/70 border-purple-100',
];

export const RecentAnalyses: React.FC<RecentAnalysesProps> = ({
  analyses,
  onViewAnalysis,
}) => (
  <section className="space-y-3">
    <h2 className="text-base font-semibold text-indigo-900">
      Recent AI Analyses
    </h2>

    {analyses.length === 0 ? (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-500">
        No AI analyses generated yet. Select any document to run ORC intelligence.
      </div>
    ) : (
      <div className="ojas-scroll-row flex gap-4 overflow-x-auto pb-2">
        {analyses.map((item, idx) => (
          <div
            key={item.id}
            className={`shrink-0 w-[290px] sm:w-[320px] rounded-2xl border p-4 flex flex-col justify-between transition hover:shadow-sm ${
              cardTints[idx % cardTints.length]
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0">
                    <BrainCircuit className="w-4 h-4 text-indigo-600" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 truncate">
                    {item.documentTitle}
                  </h3>
                </div>
                <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200 capitalize">
                  {item.status.replace('_', ' ')}
                </span>
              </div>

              <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {item.summaryPreview}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                {item.analysisDate}
              </span>
              <button
                type="button"
                onClick={() => onViewAnalysis(item)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200/80"
              >
                View Analysis
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
);
