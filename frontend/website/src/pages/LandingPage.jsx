import { Link } from "react-router-dom";
import { Search, ListChecks, Clock } from "lucide-react";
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
      <div className="mx-auto max-w-3xl text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-slate-950 p-1 shadow-lg ring-1 ring-slate-800">
          <img
            src="/orb_clean.png"
            alt="SARAS AI Orb"
            className="w-full h-full object-contain filter drop-shadow-[0_0_12px_rgba(56,189,248,0.7)] ares-orb-spin-slow"
          />
        </div>

        <div className="mx-auto mb-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold uppercase tracking-widest shadow-xs">
          AI-POWERED DOCUMENT & LIFE INTELLIGENCE
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
          Beyond Information.<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600">
            Into Intelligence.
          </span>
        </h1>
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-600 max-w-2xl mx-auto">
          SARAS AI turns complex legal notices, bills, contracts, and bureaucracy into crystal-clear plain English, proactive deadline tracking, and concrete action plans with verified source citations.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/signup">
            <Button>Get Started Free</Button>
          </Link>
          <Link to="/login">
            <Button variant="outline">Sign In</Button>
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
