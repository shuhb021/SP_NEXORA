import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ChevronLeft, Check, Download } from "lucide-react";
import { getDocument, updateActionPlan } from "../api/client";
import { Button } from "../components/Button";
import { exportActionPlanPdf } from "../lib/exportActionPlanPdf";

function formatDate(date) {
  if (!date) return "no due date";
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ActionPlanPage() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [steps, setSteps] = useState([]);
  const [confirmingIndex, setConfirmingIndex] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    getDocument(id)
      .then((data) => {
        if (!cancelled) {
          setDoc(data);
          setSteps(data.actionPlan ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load document.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return <div className="text-center text-ink-600">Loading…</div>;
  }

  if (error) {
    return (
      <div className="text-center text-red-700">
        {error} <Link to="/documents" className="text-teal-700 underline">Back to history</Link>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="text-center text-ink-600">
        Document not found. <Link to="/documents" className="text-teal-700 underline">Back to history</Link>
      </div>
    );
  }

  const completedCount = steps.filter((s) => s.done).length;

  const handleExport = () => {
    setIsExporting(true);
    try {
      exportActionPlanPdf(doc, steps);
    } finally {
      setIsExporting(false);
    }
  };

  const requestToggle = (index) => {
    if (steps[index].done) {
      toggleStep(index);
      return;
    }
    setConfirmingIndex(index);
  };

  const toggleStep = async (index) => {
    const nextSteps = steps.map((s, i) => (i === index ? { ...s, done: !s.done } : s));
    setSteps(nextSteps);
    setConfirmingIndex(null);
    setIsSaving(true);
    try {
      const updated = await updateActionPlan(doc.id, nextSteps);
      setSteps(updated.actionPlan ?? nextSteps);
    } catch {
      // Revert on failure
      setSteps(steps);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to={`/documents/${doc.id}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900"
      >
        <ChevronLeft size={16} />
        Back to document
      </Link>

      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-teal-600">{doc.type}</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink-900">Action plan</h1>
          <p className="mt-2 text-ink-600">
            {completedCount} of {steps.length} steps completed. Each step needs your confirmation
            before it's marked done — nothing is submitted automatically.
            {isSaving && <span className="ml-2 text-xs text-ink-400">Saving…</span>}
          </p>
        </div>
        <Button variant="outline" className="shrink-0" onClick={handleExport} disabled={isExporting || steps.length === 0}>
          <Download size={16} /> Export PDF
        </Button>
      </div>

      <ul className="space-y-3">
        {steps.map((step, index) => (
          <li
            key={index}
            className={`rounded-card border p-5 transition-colors ${
              step.done ? "border-ink-200 bg-ink-50" : "border-ink-200 bg-white"
            }`}
          >
            <div className="flex items-start gap-4">
              <button
                type="button"
                onClick={() => requestToggle(index)}
                aria-pressed={step.done}
                aria-label={step.done ? "Mark step as not done" : "Mark step as done"}
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                  step.done
                    ? "border-teal-600 bg-teal-600 text-white"
                    : "border-ink-300 text-transparent hover:border-teal-500"
                }`}
              >
                <Check size={14} strokeWidth={3} />
              </button>

              <button
                type="button"
                onClick={() => requestToggle(index)}
                className="flex-1 cursor-pointer text-left"
              >
                <p className={`font-medium ${step.done ? "text-ink-500 line-through" : "text-ink-900"}`}>
                  {step.step}
                </p>
                <p className="mt-1 text-sm text-ink-500">Due {formatDate(step.dueDate)}</p>
              </button>
            </div>

            {confirmingIndex === index && (
              <div className="ml-10 mt-4 flex items-center gap-3 rounded-card border border-teal-200 bg-teal-50 p-3">
                <p className="flex-1 text-sm text-teal-800">Confirm you've completed this step?</p>
                <Button variant="primary" className="px-3 py-1.5 text-xs" onClick={() => toggleStep(index)}>
                  Confirm
                </Button>
                <Button
                  variant="ghost"
                  className="px-3 py-1.5 text-xs"
                  onClick={() => setConfirmingIndex(null)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-8 flex justify-end">
        <Link to="/documents">
          <Button variant="outline">Back to history</Button>
        </Link>
      </div>
    </div>
  );
}
