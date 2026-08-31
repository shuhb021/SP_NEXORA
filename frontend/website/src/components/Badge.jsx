const statusStyles = {
  "needs-review": "bg-ink-100 text-ink-700 border-ink-200",
  "in-progress": "bg-teal-50 text-teal-700 border-teal-200",
  resolved: "bg-ink-50 text-ink-500 border-ink-200",
  processing: "bg-teal-50 text-teal-700 border-teal-200",
  failed: "bg-red-50 text-red-700 border-red-200",
};

const statusLabels = {
  "needs-review": "Needs review",
  "in-progress": "In progress",
  resolved: "Resolved",
  processing: "Processing…",
  failed: "Couldn't process",
};

export function StatusBadge({ status, processingState }) {
  // A document stuck in processing or failed should say so plainly, rather
  // than showing a normal-looking status for content that isn't reviewable.
  let key = status;
  if (processingState === "processing" || processingState === "pending") key = "processing";
  else if (processingState === "failed") key = "failed";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${statusStyles[key]}`}
    >
      {statusLabels[key]}
    </span>
  );
}

const confidenceStyles = {
  high: "bg-teal-50 text-teal-700 border-teal-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  low: "bg-ink-100 text-ink-600 border-ink-200",
};

const confidenceLabels = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

export function ConfidenceBadge({ confidence }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${confidenceStyles[confidence]}`}
    >
      {confidenceLabels[confidence]}
    </span>
  );
}

export function daysUntil(date) {
  if (!date) return null;
  const target = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function isUrgentDeadline(date) {
  const days = daysUntil(date);
  return days !== null && days <= 7;
}

export function DeadlineBadge({ date, compact = false, resolved = false }) {
  const formatted = new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: compact ? "short" : "long",
    day: "numeric",
    year: "numeric",
  });
  const urgent = !resolved && isUrgentDeadline(date);

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
          urgent
            ? "border-red-200 bg-red-50 text-red-700"
            : "border-ink-200 bg-ink-50 text-ink-600"
        }`}
      >
        {formatted}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
      Deadline: {formatted}
    </span>
  );
}
