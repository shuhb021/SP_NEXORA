import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ChevronLeft, Check } from "lucide-react";
import { getDocument } from "../data/mockDocuments";
import { Button } from "../components/Button";

function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ActionPlanPage() {
  const { id } = useParams();
  const doc = getDocument(id);
  const [steps, setSteps] = useState(doc?.actionPlan ?? []);
  const [confirmingIndex, setConfirmingIndex] = useState(null);

  if (!doc) {
    return (
      <div className="text-center text-ink-600">
        Document not found. <Link to="/documents" className="text-teal-700 underline">Back to history</Link>
      </div>
    );
  }

  const completedCount = steps.filter((s) => s.done).length;

  const requestToggle = (index) => {
    if (steps[index].done) {
      toggleStep(index);
      return;
    }
    setConfirmingIndex(index);
  };

  const toggleStep = (index) => {
    setSteps((prev) =>
      prev.map((s, i) => (i === index ? { ...s, done: !s.done } : s))
    );
    setConfirmingIndex(null);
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

      <div className="mb-8">
        <p className="text-sm font-medium uppercase tracking-wide text-teal-600">{doc.type}</p>
        <h1 className="mt-1 text-2xl font-semibold text-ink-900">Action plan</h1>
        <p className="mt-2 text-ink-600">
          {completedCount} of {steps.length} steps completed. Each step needs your confirmation
          before it's marked done — nothing is submitted automatically.
        </p>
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
