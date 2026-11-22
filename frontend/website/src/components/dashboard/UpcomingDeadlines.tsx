import React from 'react';
import { CalendarClock, Flag } from 'lucide-react';
import { OjasDeadline } from '../../types/ojas';

interface UpcomingDeadlinesProps {
  deadlines: OjasDeadline[];
  onSelectDeadline: (deadline: OjasDeadline) => void;
  onViewAll: () => void;
}

const priorityStyles: Record<OjasDeadline['priority'], string> = {
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const UpcomingDeadlines: React.FC<UpcomingDeadlinesProps> = ({
  deadlines,
  onSelectDeadline,
  onViewAll,
}) => (
  <section className="space-y-3">
    <div className="flex items-center justify-between">
      <h2 className="text-base font-semibold text-indigo-900">
        Upcoming Deadlines
      </h2>
      <button
        type="button"
        onClick={onViewAll}
        className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 uppercase tracking-wide"
      >
        View All
      </button>
    </div>

    {deadlines.length === 0 ? (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-500">
        No upcoming deadlines extracted from your documents.
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {deadlines.map((dl) => (
          <button
            key={dl.id}
            type="button"
            onClick={() => onSelectDeadline(dl)}
            className="bg-white rounded-2xl border border-slate-200/90 p-4 text-left hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0 mt-0.5">
                  <CalendarClock className="w-4 h-4 text-amber-600" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 truncate">
                    {dl.title}
                  </h3>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {dl.relatedDocument}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                  priorityStyles[dl.priority]
                }`}
              >
                <Flag className="w-2.5 h-2.5" />
                {dl.priority}
              </span>
            </div>

            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                Due: {dl.dueDate}
              </span>
              <span className="text-slate-500 capitalize">
                {dl.status.replace('_', ' ')}
              </span>
            </div>
          </button>
        ))}
      </div>
    )}
  </section>
);
