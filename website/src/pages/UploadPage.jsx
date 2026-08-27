import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { UploadCloud, FileText } from "lucide-react";
import { Button } from "../components/Button";
import { documents } from "../data/mockDocuments";

export function UploadPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState(null);
  const navigate = useNavigate();

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) setFileName(file.name);
  }, []);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) setFileName(file.name);
  };

  const handleContinue = () => {
    navigate(`/documents/${documents[0].id}`);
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
        }`}
      >
        <input type="file" accept=".pdf,image/*" className="hidden" onChange={handleFileSelect} />
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          {fileName ? <FileText size={26} /> : <UploadCloud size={26} />}
        </div>
        {fileName ? (
          <>
            <p className="font-medium text-ink-900">{fileName}</p>
            <p className="mt-1 text-sm text-ink-500">Ready to process</p>
          </>
        ) : (
          <>
            <p className="font-medium text-ink-900">Drag and drop a file here</p>
            <p className="mt-1 text-sm text-ink-500">or click to browse — PDF or image, up to 10MB</p>
          </>
        )}
      </label>

      <div className="mt-6 flex justify-center">
        <Button onClick={handleContinue} disabled={!fileName}>
          Analyze document
        </Button>
      </div>

      {!fileName && (
        <p className="mt-4 text-center text-sm text-ink-500">
          No file handy? <button onClick={handleContinue} className="font-medium text-teal-700 underline underline-offset-2">Try a sample document</button>
        </p>
      )}
    </div>
  );
}
