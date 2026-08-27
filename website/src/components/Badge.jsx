const statusStyles = {
  "needs-review": "bg-ink-100 text-ink-700 border-ink-200",
  "in-progress": "bg-teal-50 text-teal-700 border-teal-200",
  resolved: "bg-ink-50 text-ink-500 border-ink-200",
};

const statusLabels = {
  "needs-review": "Needs review",
  "in-progress": "In progress",
  resolved: "Resolved",
};

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      {statusLabels[status]}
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

export function DeadlineBadge({ date }) {
  const formatted = new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
      Deadline: {formatted}
    </span>
  );
}
