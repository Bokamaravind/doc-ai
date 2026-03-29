import { useState } from "react";
import UploadPage from "./pages/UploadPage";
import HistoryPage from "./pages/HistoryPage";

export default function App() {
  const [tab, setTab] = useState("upload");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 flex items-center gap-6 h-14">
          <span className="font-bold text-blue-600 text-lg tracking-tight">DocAI</span>
          <button
            onClick={() => setTab("upload")}
            className={`text-sm font-medium pb-0.5 border-b-2 transition-colors
              ${tab === "upload" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-800"}`}>
            Upload
          </button>
          <button
            onClick={() => setTab("history")}
            className={`text-sm font-medium pb-0.5 border-b-2 transition-colors
              ${tab === "history" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-800"}`}>
            History
          </button>
        </div>
      </nav>

      {/* Page content */}
      {tab === "upload" ? <UploadPage /> : <HistoryPage />}
    </div>
  );
}