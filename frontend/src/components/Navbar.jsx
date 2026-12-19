import { LayoutDashboard, Mic, PhoneCall, ShieldCheck } from "lucide-react";
import { USE_MOCK } from "../api/client";

export default function Navbar({ activeView, onNavigate, onOpenSimulate }) {
  return (
    <header className="sticky top-3 z-30 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-5 h-16 rounded-2xl sm:rounded-full hud-tile flex items-center justify-between gap-4">
        <button
          onClick={() => onNavigate("citizen")}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
            style={{
              background:
                "linear-gradient(135deg, hsla(var(--cursor-hue, 168), 88%, 45%, 1), hsla(var(--cursor-hue-alt, 215), 88%, 55%, 1))",
              boxShadow: "0 8px 24px -4px hsla(var(--cursor-hue, 168), 90%, 50%, 0.55)",
            }}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-white leading-tight tracking-tight text-base sm:text-lg">
              JanSahayak{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-indigo-300 bg-clip-text text-transparent">
                AI
              </span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.14em] text-slate-400 hidden sm:block">
              Your Voice. Your City.
            </div>
          </div>
        </button>

        <nav className="flex items-center gap-1 bg-black/30 p-1 rounded-full border border-white/10">
          <button
            onClick={() => onNavigate("citizen")}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeView === "citizen"
                ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.45)]"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Citizen Portal</span>
            <span className="sm:hidden">Citizen</span>
          </button>
          <button
            onClick={() => onNavigate("admin")}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeView === "admin"
                ? "bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.45)]"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin Center</span>
            <span className="sm:hidden">Admin</span>
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide uppercase border ${
              USE_MOCK
                ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
                : "bg-emerald-500/15 text-emerald-300 border-emerald-400/30 shadow-[0_0_16px_rgba(16,185,129,0.2)]"
            }`}
            title={
              USE_MOCK
                ? "Using in-memory mock data (toggle USE_MOCK in src/api/client.js)"
                : "Connected to live FastAPI backend"
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                USE_MOCK ? "bg-amber-400" : "bg-emerald-400 animate-pulse"
              }`}
            />
            {USE_MOCK ? "Mock Mode" : "Live API"}
          </span>

          <button
            onClick={onOpenSimulate}
            className="btn-luminous inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-slate-950 hover:bg-emerald-200 text-xs sm:text-sm font-bold transition-all cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">Simulate Call</span>
          </button>
        </div>
      </div>
    </header>
  );
}
