import { useState, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { UploadCloud, FileText, Loader2 } from "lucide-react";
import { Button } from "../components/Button";
import { uploadDocument } from "../api/client";

export function UploadPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingMessage, setPendingMessage] = useState(null);
  const navigate = useNavigate();

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setFile(dropped);
      setError(null);
      setPendingMessage(null);
    }
  }, []);

  const handleFileSelect = (e) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      setError(null);
      setPendingMessage(null);
    }
  };

  const handleContinue = async () => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    setPendingMessage(null);
    try {
      const result = await uploadDocument(file);
      if (result?.pending) {
        setPendingMessage(result.message);
        return;
      }
      navigate(`/documents/${result.id}`);
    } catch (err) {
      setError(err.message || "Something went wrong while uploading. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold text-ink-900">Upload a document to get started</h1>
        <p className="mt-3 text-ink-600">
          Insurance denials, eviction notices, benefits letters — we'll explain what it means, when
          you need to act, and exactly where in the document each answer comes from.
        </p>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-card border-2 border-dashed px-6 py-16 text-center transition-colors cursor-pointer ${
          isDragging ? "border-teal-500 bg-teal-50" : "border-ink-300 bg-white hover:border-teal-400"
        } ${isUploading ? "pointer-events-none opacity-70" : ""}`}
      >
        <input
          type="file"
          accept=".pdf,image/*"
          className="hidden"
          onChange={handleFileSelect}
          disabled={isUploading}
        />
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          {isUploading ? (
            <Loader2 size={26} className="animate-spin" />
          ) : file ? (
            <FileText size={26} />
          ) : (
            <UploadCloud size={26} />
          )}
        </div>
        {isUploading ? (
          <>
            <p className="font-medium text-ink-900">Analyzing {file?.name}…</p>
            <p className="mt-1 text-sm text-ink-500">This can take a few seconds</p>
          </>
        ) : file ? (
          <>
            <p className="font-medium text-ink-900">{file.name}</p>
            <p className="mt-1 text-sm text-ink-500">Ready to process</p>
          </>
        ) : (
          <>
            <p className="font-medium text-ink-900">Drag and drop a file here</p>
            <p className="mt-1 text-sm text-ink-500">or click to browse — PDF or image, up to 10MB</p>
          </>
        )}
      </label>

      {error && (
        <div className="mt-4 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-700">
          {error}
        </div>
      )}

      {pendingMessage && (
        <div className="mt-4 rounded-card border border-teal-200 bg-teal-50 px-4 py-3 text-center text-sm text-teal-800">
          {pendingMessage}{" "}
          <Link to="/documents" className="font-medium underline underline-offset-2">
            Browse your documents
          </Link>{" "}
          instead.
        </div>
      )}

      <div className="mt-6 flex justify-center">
        <Button onClick={handleContinue} disabled={!file || isUploading}>
          {isUploading ? "Analyzing…" : "Analyze document"}
        </Button>
      </div>

      <p className="mt-4 text-center text-sm text-ink-500">
        Already have documents? <Link to="/documents" className="font-medium text-teal-700 underline underline-offset-2">Browse your documents</Link>
      </p>
    </div>
  );
}
