import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { getAnalyticsSummary, getComplaints } from "./api/client";
import Navbar from "./components/Navbar";
import CitizenPortal from "./components/CitizenPortal";
import AdminDashboard from "./components/AdminDashboard";
import ComplaintDetailDrawer from "./components/ComplaintDetailDrawer";
import SimulateCallModal from "./components/SimulateCallModal";

function getViewFromHash() {
  return window.location.hash.startsWith("#/admin") ? "admin" : "citizen";
}

export default function App() {
  const [activeView, setActiveView] = useState(getViewFromHash);
  const [complaints, setComplaints] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastSynced, setLastSynced] = useState(null);

  const [selectedComplaintId, setSelectedComplaintId] = useState(null);
  const [simulateOpen, setSimulateOpen] = useState(false);
  const [simulateLanguage, setSimulateLanguage] = useState("en");
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = "info") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [list, stats] = await Promise.all([
        getComplaints(),
        getAnalyticsSummary(),
      ]);
      setComplaints(list);
      setSummary(stats);
      setError("");
      setLastSynced(new Date().toISOString());
    } catch (err) {
      setError(`Could not load complaints: ${err.message}`);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // 5-second live polling per implementation plan
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchAll({ silent: true });
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchAll]);

  useEffect(() => {
    const onHashChange = () => setActiveView(getViewFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function handleNavigate(view) {
    setActiveView(view);
    window.location.hash = view === "admin" ? "#/admin" : "#/";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenSimulate(lang = "en") {
    if (typeof lang === "string") setSimulateLanguage(lang);
    setSimulateOpen(true);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenSimulate={() => handleOpenSimulate("en")}
      />

      <main className="flex-1">
        {activeView === "admin" ? (
          <AdminDashboard
            complaints={complaints}
            summary={summary}
            loading={loading}
            error={error}
            autoRefresh={autoRefresh}
            lastSynced={lastSynced}
            onToggleAutoRefresh={() => setAutoRefresh((prev) => !prev)}
            onManualRefresh={() => fetchAll()}
            onSelectComplaint={(id) => setSelectedComplaintId(id)}
          />
        ) : (
          <CitizenPortal
            complaints={complaints}
            onOpenSimulate={handleOpenSimulate}
            onSelectComplaint={(id) => setSelectedComplaintId(id)}
            onMutated={() => fetchAll({ silent: true })}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            <strong className="text-slate-700">JanSahayak AI</strong> — Multilingual Civic Grievance &amp; Accountability Platform
          </span>
          <span>Powered by Bolna.ai · FastAPI · React + Tailwind</span>
        </div>
      </footer>

      <ComplaintDetailDrawer
        complaintId={selectedComplaintId}
        onClose={() => setSelectedComplaintId(null)}
        onMutated={() => fetchAll({ silent: true })}
        onNotify={notify}
      />

      <SimulateCallModal
        isOpen={simulateOpen}
        initialLanguage={simulateLanguage}
        onClose={() => setSimulateOpen(false)}
        onCreated={async (res) => {
          await fetchAll({ silent: true });
          notify(
            `Registered ${res.complaint_id} (${res.department} · ${res.severity})`,
            "success"
          );
        }}
        onOpenComplaint={(id) => {
          setSelectedComplaintId(id);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] max-w-sm">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toast.type === "success"
                ? "bg-emerald-900 text-white border-emerald-700"
                : toast.type === "error"
                ? "bg-red-900 text-white border-red-700"
                : toast.type === "warning"
                ? "bg-amber-900 text-white border-amber-700"
                : "bg-slate-900 text-white border-slate-700"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : toast.type === "error" || toast.type === "warning" ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
