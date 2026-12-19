import { LayoutDashboard, Mic, PhoneCall, ShieldCheck } from "lucide-react";
import { USE_MOCK } from "../api/client";

export default function Navbar({ activeView, onNavigate, onOpenSimulate }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070b19]/75 backdrop-blur-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          onClick={() => onNavigate("citizen")}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
            style={{
              background:
                "linear-gradient(135deg, hsla(var(--cursor-hue, 168), 88%, 45%, 1), hsla(var(--cursor-hue-alt, 215), 88%, 55%, 1))",
              boxShadow: "0 8px 24px -4px hsla(var(--cursor-hue, 168), 90%, 50%, 0.45)",
            }}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-white leading-tight tracking-tight text-base sm:text-lg">
              JanSahayak{" "}
              <span className="bg-gradient-to-r from-emerald-300 to-cyan-300 bg-clip-text text-transparent">
                AI
              </span>
            </div>
            <div className="text-[11px] text-slate-400 hidden sm:block">
              Your Voice. Your City. Your Solution.
            </div>
          </div>
        </button>

        <nav className="flex items-center gap-1 bg-white/5 p-1 rounded-2xl border border-white/10 backdrop-blur-md">
          <button
            onClick={() => onNavigate("citizen")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
              activeView === "citizen"
                ? "bg-gradient-to-r from-emerald-500/25 to-cyan-500/25 text-white border border-emerald-400/35 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                : "text-slate-300 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <Mic className="w-4 h-4 text-emerald-300" />
            <span className="hidden sm:inline">Citizen Portal</span>
            <span className="sm:hidden">Citizen</span>
          </button>
          <button
            onClick={() => onNavigate("admin")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
              activeView === "admin"
                ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 text-white border border-cyan-400/35 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                : "text-slate-300 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-cyan-300" />
            <span className="hidden sm:inline">Admin Center</span>
            <span className="sm:hidden">Admin</span>
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border backdrop-blur-md ${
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
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold border border-white/15 transition-all hover:border-emerald-400/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.25)] cursor-pointer"
          >
            <PhoneCall className="w-4 h-4 text-emerald-300" />
            <span className="hidden sm:inline">Simulate Call</span>
          </button>
        </div>
      </div>
    </header>
  );
}
