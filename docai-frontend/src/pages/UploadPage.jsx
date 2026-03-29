import { useState, useRef } from "react";

const TYPE_COLORS = {
  medical: "bg-blue-100 text-blue-800",
  invoice: "bg-green-100 text-green-800",
  legal:   "bg-purple-100 text-purple-800",
  other:   "bg-gray-100 text-gray-600",
};

// Converts ANY value to a safe string or JSX — no raw objects ever reach React
function renderValue(val) {
  // Null or undefined
  if (val === null || val === undefined) {
    return <span className="text-gray-400">—</span>;
  }

  // Simple string or number
  if (typeof val === 'string' || typeof val === 'number') {
    return <span className="text-gray-700">{val}</span>;
  }

  // Array
  if (Array.isArray(val)) {
    if (val.length === 0) return <span className="text-gray-400">—</span>;
    return (
      <ul className="space-y-2">
        {val.map((item, i) => (
          <li key={i} className="text-sm">
            {/* Each array item could be a string or an object */}
            {typeof item === 'object' && item !== null ? (
              <div className="bg-gray-50 rounded-lg p-2 space-y-1">
                {Object.entries(item).map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <span className="text-gray-400 capitalize text-xs min-w-[80px]">
                      {k.replace(/([A-Z])/g, " $1")}:
                    </span>
                    <span className="text-gray-700 text-xs">
                      {/* v could also be an object — stringify as fallback */}
                      {typeof v === 'object' && v !== null
                        ? JSON.stringify(v)
                        : String(v ?? '—')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <span className="text-gray-400 mt-0.5">•</span>
                <span className="text-gray-700">{String(item)}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  }

  // Plain object (not array)
  if (typeof val === 'object') {
    return (
      <div className="bg-gray-50 rounded-lg p-2 space-y-1">
        {Object.entries(val).map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <span className="text-gray-400 capitalize text-xs min-w-[80px]">
              {k.replace(/([A-Z])/g, " $1")}:
            </span>
            <span className="text-gray-700 text-xs">
              {typeof v === 'object' && v !== null
                ? JSON.stringify(v)
                : String(v ?? '—')}
            </span>
          </div>
        ))}
      </div>
    );
  }

  // Fallback — convert anything else to string
  return <span className="text-gray-700">{String(val)}</span>;
}

export default function UploadPage() {
  const [file, setFile]         = useState(null);
  const [preview, setPreview]   = useState(null);
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState(null);
  const [error, setError]       = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  function handleFile(selected) {
    if (!selected) return;
    setFile(selected);
    setResult(null);
    setError(null);
    if (selected.type.startsWith("image/")) {
      setPreview(URL.createObjectURL(selected));
    } else {
      setPreview(null);
    }
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  async function handleUpload() {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("http://localhost:3000/api/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setResult(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
  }

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">

      {/* Drop zone */}
      <div
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-colors
          ${dragging
            ? "border-blue-400 bg-blue-50"
            : "border-gray-300 bg-gray-50 hover:bg-gray-100"
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
        <div className="text-4xl mb-3">📄</div>
        {file ? (
          <div>
            <p className="font-medium text-gray-800">{file.name}</p>
            <p className="text-sm text-gray-400 mt-1">
              {(file.size / 1024).toFixed(1)} KB — click to change
            </p>
          </div>
        ) : (
          <>
            <p className="font-medium text-gray-700">
              Drag and drop your document here
            </p>
            <p className="text-sm text-gray-400 mt-1">
              or click to browse — JPG, PNG, PDF
            </p>
          </>
        )}
      </div>

      {/* Image preview */}
      {preview && (
        <div className="mt-4 rounded-xl overflow-hidden border border-gray-200">
          <img
            src={preview}
            alt="preview"
            className="w-full object-contain max-h-64"
          />
        </div>
      )}

      {/* Buttons */}
      <div className="mt-5 flex gap-3">
        <button
          onClick={handleUpload}
          disabled={!file || loading}
          className="flex-1 py-3 rounded-xl font-semibold text-white
            bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300
            disabled:cursor-not-allowed transition-colors"
        >
          {loading ? "Claude is reading your document..." : "Extract Document"}
        </button>

        {(file || result) && (
          <button
            onClick={handleReset}
            className="px-5 py-3 rounded-xl font-semibold text-gray-600
              bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            Reset
          </button>
        )}
      </div>

      {/* Loading spinner */}
      {loading && (
        <div className="mt-6 flex flex-col items-center gap-3 text-blue-600">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"/>
          <p className="text-sm">Analyzing with Claude AI...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-5 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          <p className="font-semibold mb-1">Something went wrong</p>
          <p>{error}</p>
        </div>
      )}

      {/* Result card */}
      {result && (
        <div className="mt-6 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">

          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-gray-900">
              Extracted Data
            </h2>
            <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize
              ${TYPE_COLORS[result.documentType] || TYPE_COLORS.other}`}>
              {result.documentType}
            </span>
          </div>

          {/* Fields */}
          <div className="divide-y divide-gray-100">
            {Object.entries(result.extractedData || {}).map(([key, val]) => {
              // Skip empty values
              if (val === null || val === undefined) return null;
              if (Array.isArray(val) && val.length === 0) return null;
              if (typeof val === 'string' && val.trim() === '') return null;

              return (
                <div key={key} className="py-3 grid grid-cols-2 gap-4">
                  <span className="text-sm text-gray-400 capitalize pt-0.5">
                    {key.replace(/([A-Z])/g, " $1")}
                  </span>
                  <div className="text-sm">
                    {renderValue(val)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Success message */}
          <div className="mt-5 p-3 bg-green-50 border border-green-200 rounded-xl">
            <p className="text-green-700 text-sm text-center">
              Document saved to database successfully
            </p>
          </div>

        </div>
      )}
    </div>
  );
}