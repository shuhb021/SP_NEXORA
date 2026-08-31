import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, ChevronRight, Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { listDocuments, renameDocument, deleteDocument } from "../api/client";
import { StatusBadge } from "../components/Badge";
import { Button } from "../components/Button";

function formatDate(date) {
  if (!date) return "unknown date";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DocumentListPage() {
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [isSavingRename, setIsSavingRename] = useState(false);
  const [renameError, setRenameError] = useState(null);

  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    listDocuments()
      .then((docs) => {
        if (!cancelled) setDocuments(docs);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load documents.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startRename = (doc) => {
    setRenamingId(doc.id);
    setRenameValue(doc.title);
    setRenameError(null);
  };

  const cancelRename = () => {
    setRenamingId(null);
    setRenameValue("");
    setRenameError(null);
  };

  const saveRename = async (id) => {
    const title = renameValue.trim();
    if (!title) {
      setRenameError("Title can't be empty.");
      return;
    }
    setIsSavingRename(true);
    setRenameError(null);
    try {
      const updated = await renameDocument(id, title);
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      setRenamingId(null);
      setRenameValue("");
    } catch (err) {
      setRenameError(err.message || "Failed to rename document.");
    } finally {
      setIsSavingRename(false);
    }
  };

  const confirmDelete = async (id) => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setConfirmingDeleteId(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete document.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Your documents</h1>
          <p className="mt-1 text-ink-600">Every document you've uploaded, and where it stands.</p>
        </div>
        <Link to="/upload">
          <Button>
            <Plus size={16} /> Upload new
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-card border border-ink-200 bg-white p-12 text-center text-ink-500">
          Loading…
        </div>
      ) : error ? (
        <div className="rounded-card border border-red-200 bg-red-50 p-12 text-center text-red-700">
          {error}
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-card border border-dashed border-ink-300 bg-white p-12 text-center text-ink-500">
          No documents yet. Upload one to get started.
        </div>
      ) : (
        <ul className="divide-y divide-ink-200 rounded-card border border-ink-200 bg-white">
          {documents.map((doc) => (
            <li key={doc.id} className="px-5 py-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-teal-50 text-teal-600">
                  <FileText size={18} />
                </div>

                {renamingId === doc.id ? (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <input
                        autoFocus
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveRename(doc.id);
                          if (e.key === "Escape") cancelRename();
                        }}
                        className="w-full rounded-card border border-teal-400 px-2.5 py-1.5 text-sm text-ink-900 focus:border-teal-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Save title"
                        disabled={isSavingRename}
                        onClick={() => saveRename(doc.id)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50"
                      >
                        <Check size={14} strokeWidth={3} />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel rename"
                        onClick={cancelRename}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card border border-ink-200 text-ink-600 hover:bg-ink-100"
                      >
                        <X size={14} strokeWidth={3} />
                      </button>
                    </div>
                    {renameError && <p className="mt-1 text-xs text-red-700">{renameError}</p>}
                  </div>
                ) : (
                  <Link to={`/documents/${doc.id}`} className="min-w-0 flex-1 group">
                    <p className="truncate font-medium text-ink-900 group-hover:text-teal-700">{doc.title}</p>
                    <p className="text-sm text-ink-500">
                      {doc.type} · Uploaded {formatDate(doc.createdAt)}
                    </p>
                  </Link>
                )}

                {renamingId !== doc.id && (
                  <>
                    <StatusBadge status={doc.status} processingState={doc.processingState} />
                    <button
                      type="button"
                      aria-label="Rename document"
                      onClick={() => startRename(doc)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete document"
                      onClick={() => {
                        setConfirmingDeleteId(doc.id);
                        setDeleteError(null);
                      }}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card text-ink-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 size={15} />
                    </button>
                    <Link to={`/documents/${doc.id}`}>
                      <ChevronRight size={18} className="shrink-0 text-ink-400" />
                    </Link>
                  </>
                )}
              </div>

              {confirmingDeleteId === doc.id && (
                <div className="mt-3 flex items-center gap-3 rounded-card border border-red-200 bg-red-50 p-3">
                  <p className="flex-1 text-sm text-red-800">
                    Delete "{doc.title}" permanently? This can't be undone.
                  </p>
                  <Button
                    variant="primary"
                    className="bg-red-600 px-3 py-1.5 text-xs hover:bg-red-700"
                    disabled={isDeleting}
                    onClick={() => confirmDelete(doc.id)}
                  >
                    {isDeleting ? "Deleting…" : "Delete"}
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-3 py-1.5 text-xs"
                    onClick={() => setConfirmingDeleteId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              )}
              {confirmingDeleteId === doc.id && deleteError && (
                <p className="mt-2 text-xs text-red-700">{deleteError}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
