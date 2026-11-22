import React, { useRef } from 'react';
import {
  FileText,
  FileCheck2,
  ShieldCheck,
  Receipt,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { OjasDocument } from '../../types/ojas';

interface DocumentCarouselProps {
  documents: OjasDocument[];
  onOpenDocument: (doc: OjasDocument) => void;
  onViewAll: () => void;
  isLoading?: boolean;
}

const getDocIcon = (docType: string) => {
  const t = docType.toLowerCase();
  if (t.includes('id') || t.includes('aadhaar') || t.includes('license'))
    return ShieldCheck;
  if (t.includes('tax') || t.includes('bill') || t.includes('invoice'))
    return Receipt;
  if (t.includes('certificate') || t.includes('verified')) return FileCheck2;
  return FileText;
};

const statusBadge: Record<OjasDocument['status'], string> = {
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  processed: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const DocumentCarousel: React.FC<DocumentCarouselProps> = ({
  documents,
  onOpenDocument,
  onViewAll,
  isLoading = false,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (offset: number) => {
    scrollRef.current?.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-indigo-900">
          My Documents
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 uppercase tracking-wide"
        >
          View All ({documents.length})
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-6 text-center text-sm text-slate-500">
          No documents uploaded yet. Upload your first document to begin SARAS AI indexing.
        </div>
      ) : (
        <div className="relative">
          <div
            ref={scrollRef}
            className="ojas-scroll-row flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory"
          >
            {documents.map((doc) => {
              const Icon = getDocIcon(doc.docType);
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onOpenDocument(doc)}
                  className="snap-start shrink-0 w-[275px] sm:w-[295px] text-left bg-white rounded-2xl border border-slate-200/90 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:shadow-md hover:border-indigo-300 transition-all group focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 group-hover:bg-indigo-100 transition">
                      <Icon className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {doc.name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {doc.docType}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" />
                      {doc.uploadDate}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border capitalize ${
                        statusBadge[doc.status]
                      }`}
                    >
                      {doc.status === 'failed' && (
                        <AlertCircle className="w-3 h-3" />
                      )}
                      {doc.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {documents.length > 2 && (
            <div className="hidden sm:flex items-center justify-end gap-1.5 mt-1">
              <button
                type="button"
                onClick={() => scrollBy(-310)}
                aria-label="Scroll documents left"
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollBy(310)}
                aria-label="Scroll documents right"
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
