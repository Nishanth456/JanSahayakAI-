import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { getAnalyticsSummary, getComplaints } from "./api/client";
import AmbientBackdrop from "./components/AmbientBackdrop";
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
    <div className="relative min-h-screen bg-[#050814] text-slate-100 flex flex-col">
      <AmbientBackdrop />

      <div className="relative z-10 flex flex-col min-h-screen">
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
              onNotify={notify}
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

        <footer className="border-t border-white/10 bg-slate-950/60 backdrop-blur-xl mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              <strong className="text-slate-100">JanSahayak AI</strong> — Multilingual Civic Grievance &amp; Accountability Platform
            </span>
            <span className="text-slate-400">
              Powered by <span className="text-emerald-300 font-medium">Bolna.ai</span> · FastAPI · React + Tailwind
            </span>
          </div>
        </footer>
      </div>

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
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl border text-sm font-medium ${
              toast.type === "success"
                ? "bg-emerald-950/90 text-emerald-100 border-emerald-400/40 shadow-emerald-500/20"
                : toast.type === "error"
                ? "bg-rose-950/90 text-rose-100 border-rose-400/40 shadow-rose-500/20"
                : toast.type === "warning"
                ? "bg-amber-950/90 text-amber-100 border-amber-400/40 shadow-amber-500/20"
                : "bg-slate-900/90 text-slate-100 border-white/15"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : toast.type === "error" || toast.type === "warning" ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-cyan-400 shrink-0" />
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
