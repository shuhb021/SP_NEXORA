import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, ChevronRight, Plus, History, BellRing } from "lucide-react";
import { listDocuments } from "../api/client";
import { StatusBadge, DeadlineBadge, isUrgentDeadline } from "../components/Badge";
import { Button } from "../components/Button";
import {
  isNotificationSupported,
  requestNotificationPermission,
  maybeNotifyUpcomingDeadlines,
} from "../lib/deadlineNotifications";

function formatDate(date) {
  if (!date) return "unknown date";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function sortByDeadline(docs) {
  return [...docs].sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });
}

export function DashboardPage() {
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notifyPermission, setNotifyPermission] = useState(
    isNotificationSupported() ? Notification.permission : "unsupported"
  );

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    listDocuments()
      .then((docs) => {
        if (!cancelled) {
          setDocuments(docs);
          if (Notification?.permission === "granted") {
            maybeNotifyUpcomingDeadlines(docs);
          }
        }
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

  const handleEnableNotifications = async () => {
    const permission = await requestNotificationPermission();
    setNotifyPermission(permission);
    if (permission === "granted") {
      maybeNotifyUpcomingDeadlines(documents);
    }
  };

  const sorted = sortByDeadline(documents);
  const urgentCount = documents.filter((d) => isUrgentDeadline(d.deadline) && d.status !== "resolved").length;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Dashboard</h1>
          <p className="mt-1 text-ink-600">
            Your documents, soonest deadline first.
            {urgentCount > 0 && (
              <span className="ml-1 font-medium text-red-700">
                {urgentCount} need{urgentCount === 1 ? "s" : ""} attention this week.
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/documents">
            <Button variant="outline">
              <History size={16} /> Full history
            </Button>
          </Link>
          <Link to="/upload">
            <Button>
              <Plus size={16} /> Upload new
            </Button>
          </Link>
        </div>
      </div>

      {notifyPermission === "default" && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-card border border-teal-200 bg-teal-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <BellRing size={18} className="shrink-0 text-teal-600" />
            <p className="text-sm text-teal-800">
              Turn on browser notifications and we'll remind you when a deadline is within 3 days,
              while this tab is open.
            </p>
          </div>
          <Button variant="secondary" className="shrink-0 px-3 py-1.5 text-xs" onClick={handleEnableNotifications}>
            Enable
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-card border border-ink-200 bg-white p-12 text-center text-ink-500">
          Loading…
        </div>
      ) : error ? (
        <div className="rounded-card border border-red-200 bg-red-50 p-12 text-center text-red-700">
          {error}
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-card border border-dashed border-ink-300 bg-white p-12 text-center text-ink-500">
          No documents yet.{" "}
          <Link to="/upload" className="font-medium text-teal-700 underline underline-offset-2">
            Upload one to get started
          </Link>
          .
        </div>
      ) : (
        <ul className="divide-y divide-ink-200 rounded-card border border-ink-200 bg-white">
          {sorted.map((doc) => {
            const urgent = isUrgentDeadline(doc.deadline) && doc.status !== "resolved";
            return (
              <li key={doc.id}>
                <Link
                  to={`/documents/${doc.id}`}
                  className={`flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-ink-50 sm:flex-row sm:items-center sm:gap-4 ${
                    urgent ? "bg-red-50/40" : ""
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-teal-50 text-teal-600">
                      <FileText size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`font-medium ${urgent ? "text-red-900" : "text-ink-900"}`}>
                        {doc.title}
                      </p>
                      <p className="text-sm text-ink-500">
                        {doc.type} · Uploaded {formatDate(doc.createdAt)}
                      </p>
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-ink-400 sm:hidden" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-14 sm:shrink-0 sm:flex-nowrap sm:pl-0">
                    {doc.deadline && (
                      <DeadlineBadge date={doc.deadline} compact resolved={doc.status === "resolved"} />
                    )}
                    <StatusBadge status={doc.status} processingState={doc.processingState} />
                    <ChevronRight size={18} className="hidden shrink-0 text-ink-400 sm:block" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
