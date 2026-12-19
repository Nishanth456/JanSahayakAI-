import { LayoutDashboard, Mic, PhoneCall, ShieldCheck } from "lucide-react";
import { USE_MOCK } from "../api/client";

export default function Navbar({ activeView, onNavigate, onOpenSimulate }) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          onClick={() => onNavigate("citizen")}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 flex items-center justify-center text-white shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900 leading-tight tracking-tight">
              JanSahayak <span className="text-blue-600">AI</span>
            </div>
            <div className="text-[11px] text-slate-500 hidden sm:block">
              Your Voice. Your City. Your Solution.
            </div>
          </div>
        </button>

        <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
          <button
            onClick={() => onNavigate("citizen")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
              activeView === "citizen"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Mic className="w-4 h-4" />
            <span className="hidden sm:inline">Citizen Portal</span>
            <span className="sm:hidden">Citizen</span>
          </button>
          <button
            onClick={() => onNavigate("admin")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
              activeView === "admin"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span className="hidden sm:inline">Admin Center</span>
            <span className="sm:hidden">Admin</span>
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              USE_MOCK
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
            title={
              USE_MOCK
                ? "Using in-memory mock data (toggle USE_MOCK in src/api/client.js)"
                : "Connected to live FastAPI backend"
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                USE_MOCK ? "bg-amber-500" : "bg-emerald-500 animate-pulse"
              }`}
            />
            {USE_MOCK ? "Mock Mode" : "Live API"}
          </span>

          <button
            onClick={onOpenSimulate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition shadow-sm cursor-pointer"
          >
            <PhoneCall className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Simulate Call</span>
          </button>
        </div>
      </div>
    </header>
  );
}
