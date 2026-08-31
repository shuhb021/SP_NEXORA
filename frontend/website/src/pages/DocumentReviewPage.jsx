import { useState, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Search, Check, Loader2, AlertTriangle, RotateCw } from "lucide-react";
import { getDocument, retryDocument } from "../api/client";
import { Button } from "../components/Button";
import { ConfidenceBadge, DeadlineBadge } from "../components/Badge";
import { AgentChat } from "../components/AgentChat";

export function DocumentReviewPage() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeClaimIndex, setActiveClaimIndex] = useState(0);
  const [verifiedClaimIds, setVerifiedClaimIds] = useState(new Set());
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setActiveClaimIndex(0);
    setVerifiedClaimIds(new Set());
    getDocument(id)
      .then((data) => {
        if (!cancelled) setDoc(data);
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

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      const updated = await retryDocument(id);
      setDoc(updated);
    } catch (err) {
      setError(err.message || "Retry failed. Please try again.");
    } finally {
      setIsRetrying(false);
    }
  };

  const claim = doc?.claims?.[activeClaimIndex];
  const isVerified = claim && verifiedClaimIds.has(claim.id);
  const deadlineClaim = doc?.claims?.find((c) => /deadline|vacate|move out/i.test(c.statement));

  const handleVerify = () => {
    if (!claim) return;
    setVerifiedClaimIds((prev) => new Set(prev).add(claim.id));
  };

  const textParts = useMemo(() => {
    if (!doc) return [];
    if (!isVerified || !claim) return [{ text: doc.extractedText, highlighted: false }];
    const idx = doc.extractedText.indexOf(claim.sourceText);
    if (idx === -1) return [{ text: doc.extractedText, highlighted: false }];
    return [
      { text: doc.extractedText.slice(0, idx), highlighted: false },
      { text: doc.extractedText.slice(idx, idx + claim.sourceText.length), highlighted: true },
      { text: doc.extractedText.slice(idx + claim.sourceText.length), highlighted: false },
    ];
  }, [doc, claim, isVerified]);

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

  if (doc.processingState === "processing" || doc.processingState === "pending") {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          <Loader2 size={26} className="animate-spin" />
        </div>
        <h1 className="text-xl font-semibold text-ink-900">Reading your document…</h1>
        <p className="mt-2 text-ink-600">
          This usually takes a few seconds. You can leave this page — we'll keep working on it.
        </p>
        <Link to="/documents" className="mt-6 inline-block text-sm font-medium text-teal-700 underline underline-offset-2">
          Back to history
        </Link>
      </div>
    );
  }

  if (doc.processingState === "failed") {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle size={26} />
        </div>
        <h1 className="text-xl font-semibold text-ink-900">We couldn't process this document</h1>
        <p className="mt-2 text-ink-600">
          {doc.processingError || "Something went wrong while reading this document."}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button onClick={handleRetry} disabled={isRetrying}>
            <RotateCw size={16} className={isRetrying ? "animate-spin" : ""} />
            {isRetrying ? "Retrying…" : "Try again"}
          </Button>
          <Link to="/documents" className="text-sm font-medium text-ink-600 underline underline-offset-2 hover:text-ink-900">
            Back to history
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link to="/documents" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900">
        <ChevronLeft size={16} />
        Back to history
      </Link>

      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-teal-600">{doc.type}</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink-900">{doc.title}</h1>
        </div>
        {deadlineClaim && doc.deadline && <DeadlineBadge date={doc.deadline} />}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left panel: AI summary */}
        <div className="rounded-card border border-ink-200 bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
              Plain-English summary
            </h2>
            <span className="text-xs text-ink-400">
              Claim {activeClaimIndex + 1} of {doc.claims.length}
            </span>
          </div>

          <div className="min-h-[140px]">
            <p className="font-serif text-xl leading-relaxed text-ink-900">{claim?.statement}</p>
          </div>

          <div className="mt-5 flex items-center gap-2">
            {claim && <ConfidenceBadge confidence={claim.confidence} />}
          </div>

          <div className="mt-6 flex items-center gap-3">
            <Button
              variant={isVerified ? "secondary" : "primary"}
              onClick={handleVerify}
              disabled={isVerified || !claim}
            >
              {isVerified ? (
                <>
                  <Check size={16} /> Verified against document
                </>
              ) : (
                <>
                  <Search size={16} /> Verify against the document
                </>
              )}
            </Button>
          </div>

          <div
            className={`mt-4 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 transition-opacity duration-300 ${
              isVerified ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {claim && (
              <>Paragraph {claim.sourceParagraph}, line {claim.sourceLine}</>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-ink-100 pt-5">
            <button
              onClick={() => setActiveClaimIndex((i) => Math.max(0, i - 1))}
              disabled={activeClaimIndex === 0}
              className="flex items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900 disabled:opacity-30"
            >
              <ChevronLeft size={16} /> Previous claim
            </button>
            <button
              onClick={() => setActiveClaimIndex((i) => Math.min(doc.claims.length - 1, i + 1))}
              disabled={activeClaimIndex === doc.claims.length - 1}
              className="flex items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900 disabled:opacity-30"
            >
              Next claim <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Right panel: source document */}
        <div className="rounded-card border border-ink-200 bg-white p-6">
          <h2 className="mb-5 text-sm font-semibold uppercase tracking-wide text-ink-500">
            Original document · {doc.pages} page{doc.pages > 1 ? "s" : ""}
          </h2>
          <div className="max-h-[520px] overflow-y-auto rounded-card bg-ink-50 p-5">
            <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-ink-800">
              {textParts.map((part, i) =>
                part.highlighted ? (
                  <mark
                    key={i}
                    className="rounded bg-teal-200/70 px-0.5 text-ink-900 transition-colors duration-300"
                  >
                    {part.text}
                  </mark>
                ) : (
                  <span key={i}>{part.text}</span>
                )
              )}
            </pre>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <AgentChat doc={doc} />
      </div>

      <div className="mt-8 flex justify-end">
        <Link to={`/documents/${doc.id}/plan`}>
          <Button>Go to action plan</Button>
        </Link>
      </div>
    </div>
  );
}
