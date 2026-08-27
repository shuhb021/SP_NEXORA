import { Link } from "react-router-dom";
import { FileText, ChevronRight, Plus } from "lucide-react";
import { documents } from "../data/mockDocuments";
import { StatusBadge } from "../components/Badge";
import { Button } from "../components/Button";

function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DocumentListPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Your documents</h1>
          <p className="mt-1 text-ink-600">Every document you've uploaded, and where it stands.</p>
        </div>
        <Link to="/">
          <Button>
            <Plus size={16} /> Upload new
          </Button>
        </Link>
      </div>

      {documents.length === 0 ? (
        <div className="rounded-card border border-dashed border-ink-300 bg-white p-12 text-center text-ink-500">
          No documents yet. Upload one to get started.
        </div>
      ) : (
        <ul className="divide-y divide-ink-200 rounded-card border border-ink-200 bg-white">
          {documents.map((doc) => (
            <li key={doc.id}>
              <Link
                to={`/documents/${doc.id}`}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink-50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-teal-50 text-teal-600">
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink-900">{doc.title}</p>
                  <p className="text-sm text-ink-500">
                    {doc.type} · Uploaded {formatDate(doc.uploadedAt)}
                  </p>
                </div>
                <StatusBadge status={doc.status} />
                <ChevronRight size={18} className="shrink-0 text-ink-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
