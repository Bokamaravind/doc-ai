import { useState, useEffect } from "react";

const TYPE_COLORS = {
  medical: "bg-blue-100 text-blue-800",
  invoice: "bg-green-100 text-green-800",
  legal:   "bg-purple-100 text-purple-800",
  other:   "bg-gray-100 text-gray-600",
};

function getDisplayName(doc) {
  const d = doc.extractedData || {};
  return (
    d.patientName ||
    d.vendorName ||
    (Array.isArray(d.parties) && d.parties.length > 0
      ? typeof d.parties[0] === 'object'
        ? d.parties[0].name || d.parties[0].role || 'Legal Document'
        : d.parties[0]
      : null) ||
    d.title ||
    "Untitled Document"
  );
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    day:    "2-digit",
    month:  "short",
    year:   "numeric",
    hour:   "2-digit",
    minute: "2-digit",
  });
}

// Safely renders any value — string, number, array, nested object
function renderValue(val) {
  if (val === null || val === undefined) {
    return <span className="text-gray-400">—</span>;
  }

  if (typeof val === 'string' || typeof val === 'number') {
    return <span className="text-gray-700 text-sm">{val}</span>;
  }

  if (Array.isArray(val)) {
    if (val.length === 0) return <span className="text-gray-400">—</span>;
    return (
      <ul className="space-y-2">
        {val.map((item, i) => (
          <li key={i}>
            {typeof item === 'object' && item !== null ? (
              <div className="bg-gray-50 rounded-lg p-2 space-y-1">
                {Object.entries(item).map(([k, v]) => (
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
            ) : (
              <div className="flex items-start gap-2">
                <span className="text-gray-400">•</span>
                <span className="text-gray-700 text-sm">{String(item)}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  }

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

  return <span className="text-gray-700 text-sm">{String(val)}</span>;
}

// Skeleton loader card
function SkeletonCard() {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-16 h-6 bg-gray-200 rounded-full"/>
        <div className="space-y-2 flex-1">
          <div className="w-40 h-4 bg-gray-200 rounded"/>
          <div className="w-24 h-3 bg-gray-100 rounded"/>
        </div>
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const [docs, setDocs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [filter, setFilter]     = useState("all");
  const [search, setSearch]     = useState("");
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    fetchDocs();
  }, []);

  async function fetchDocs() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:3000/api/documents");
      if (!res.ok) throw new Error("Failed to fetch documents");
      const data = await res.json();
      setDocs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this document? This cannot be undone.")) return;
    setDeleting(id);
    try {
      await fetch(`http://localhost:3000/api/documents/${id}`, {
        method: "DELETE"
      });
      setDocs(prev => prev.filter(d => d._id !== id));
      if (selected?._id === id) setSelected(null);
    } catch (err) {
      alert("Failed to delete document");
    } finally {
      setDeleting(null);
    }
  }

  // Filter + search
  const filtered = docs.filter(doc => {
    const matchType = filter === "all" || doc.documentType === filter;
    const matchSearch = getDisplayName(doc)
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">

      {/* Header row */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Document History</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {docs.length} document{docs.length !== 1 ? 's' : ''} total
          </p>
        </div>
        <button
          onClick={fetchDocs}
          className="px-4 py-2 text-sm rounded-xl bg-gray-100 hover:bg-gray-200
            text-gray-600 font-medium transition-colors"
        >
          Refresh
        </button>
      </div>

      {/* Controls */}
      <div className="flex gap-3 mb-6">
        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm
            bg-white text-gray-700 focus:outline-none focus:ring-2
            focus:ring-blue-200 cursor-pointer"
        >
          <option value="all">All types</option>
          <option value="medical">Medical</option>
          <option value="invoice">Invoice</option>
          <option value="legal">Legal</option>
          <option value="other">Other</option>
        </select>

        <input
          type="text"
          placeholder="Search by name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm
            focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm mb-4">
          {error} —
          <button onClick={fetchDocs} className="underline ml-1">try again</button>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <SkeletonCard key={i}/>)}
        </div>
      )}

      {/* Empty state */}
      {!loading && filtered.length === 0 && !error && (
        <div className="text-center py-20">
          <div className="text-5xl mb-3">🗂️</div>
          <p className="text-gray-500 font-medium">No documents found</p>
          <p className="text-gray-400 text-sm mt-1">
            {search || filter !== 'all'
              ? 'Try clearing your search or filter'
              : 'Upload a document to get started'}
          </p>
        </div>
      )}

      {/* Document cards */}
      {!loading && (
        <div className="space-y-3">
          {filtered.map(doc => (
            <div
              key={doc._id}
              className="bg-white border border-gray-200 rounded-2xl p-4
                flex items-center justify-between shadow-sm
                hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium
                  capitalize shrink-0
                  ${TYPE_COLORS[doc.documentType] || TYPE_COLORS.other}`}>
                  {doc.documentType}
                </span>
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 text-sm truncate">
                    {getDisplayName(doc)}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatDate(doc.uploadedAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-3">
                <button
                  onClick={() => setSelected(doc)}
                  className="px-3 py-1.5 text-sm rounded-lg bg-blue-50
                    text-blue-700 hover:bg-blue-100 transition-colors font-medium"
                >
                  View
                </button>
                <button
                  onClick={() => handleDelete(doc._id)}
                  disabled={deleting === doc._id}
                  className="px-3 py-1.5 text-sm rounded-lg bg-red-50
                    text-red-500 hover:bg-red-100 transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting === doc._id ? '...' : '🗑'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center
            justify-center z-50 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg
              max-h-[85vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="sticky top-0 bg-white border-b border-gray-100
              px-6 py-4 rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base font-semibold text-gray-900 truncate">
                  {getDisplayName(selected)}
                </h2>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium
                  capitalize shrink-0
                  ${TYPE_COLORS[selected.documentType] || TYPE_COLORS.other}`}>
                  {selected.documentType}
                </span>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-gray-400 hover:text-gray-700 text-xl
                  font-light ml-3 shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Modal body */}
            <div className="px-6 py-4">
              <p className="text-xs text-gray-400 mb-4">
                {formatDate(selected.uploadedAt)}
              </p>

              <div className="divide-y divide-gray-100">
                {Object.entries(selected.extractedData || {}).map(([key, val]) => {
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

              {/* Delete from modal */}
              <div className="mt-6 pt-4 border-t border-gray-100">
                <button
                  onClick={() => handleDelete(selected._id)}
                  disabled={deleting === selected._id}
                  className="w-full py-2.5 rounded-xl text-sm font-medium
                    text-red-600 bg-red-50 hover:bg-red-100 transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting === selected._id ? 'Deleting...' : 'Delete this document'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}