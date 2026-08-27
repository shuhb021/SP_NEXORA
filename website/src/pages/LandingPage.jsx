import { Link } from "react-router-dom";
import { FileText, Search, ListChecks, Clock } from "lucide-react";
import { Button } from "../components/Button";

const pillars = [
  {
    icon: Search,
    title: "Plain-English explanations",
    body: "Every confusing sentence in an insurance denial, eviction notice, or benefits letter gets translated into language you can actually act on.",
  },
  {
    icon: Clock,
    title: "Deadlines you won't miss",
    body: "We pull out the dates that matter and flag anything coming up soon, so urgency is visible at a glance instead of buried in a paragraph.",
  },
  {
    icon: ListChecks,
    title: "A checklist of next steps",
    body: "A concrete action plan for what to do next, with each step confirmed by you before it's marked done — nothing happens automatically.",
  },
];

export function LandingPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-card bg-teal-600 text-white">
          <FileText size={26} strokeWidth={2} />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight text-ink-900">
          Life admin, explained in plain English
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-600">
          Upload a confusing document — an insurance denial, an eviction notice, a benefits
          letter — and get a plain-English explanation, the deadline that matters, and exactly
          what to do next. Every AI claim is traceable back to the exact sentence it came from.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/signup">
            <Button>Sign up</Button>
          </Link>
          <Link to="/login">
            <Button variant="outline">Log in</Button>
          </Link>
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {pillars.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-card border border-ink-200 bg-white p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-card bg-teal-50 text-teal-600">
              <Icon size={18} />
            </div>
            <h2 className="font-semibold text-ink-900">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">{body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-card border border-teal-200 bg-teal-50 p-6 text-center">
        <p className="font-serif text-lg leading-relaxed text-teal-900">
          "Verify against the document" isn't a default overlay — you click to see the exact
          source sentence behind every claim we make.
        </p>
      </div>

      <div className="mt-10 text-center">
        <p className="text-ink-600">Ready to see what's in your next letter?</p>
        <Link to="/signup" className="mt-3 inline-block">
          <Button>Get started</Button>
        </Link>
      </div>
    </div>
  );
}
