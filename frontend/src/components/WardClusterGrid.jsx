import { AlertTriangle, CheckCircle2, Layers, MapPin } from "lucide-react";
import { WARDS } from "../api/mockData";
import { getSlaInfo } from "../utils/formatters";
import TiltCard from "./TiltCard";

export default function WardClusterGrid({ complaints, onSelectWard }) {
  const wards = Array.from(
    new Set([...WARDS, ...complaints.map((c) => c.ward)])
  ).sort((a, b) => {
    const na = parseInt(a.replace(/\D/g, ""), 10) || 0;
    const nb = parseInt(b.replace(/\D/g, ""), 10) || 0;
    return na - nb;
  });

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {wards.map((ward) => {
        const items = complaints.filter((c) => c.ward === ward);
        const openCount = items.filter((c) => c.status !== "Verified").length;
        const criticalOrHigh = items.filter(
          (c) =>
            c.status !== "Verified" &&
            (c.severity === "Critical" || c.severity === "High")
        ).length;
        const breachedCount = items.filter(
          (c) => getSlaInfo(c.sla_deadline, c.status).breached
        ).length;

        const categoryCounts = {};
        const incidents = new Set();
        for (const c of items) {
          categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
          if (c.duplicate_group_id) incidents.add(c.duplicate_group_id);
        }

        const topCategory = Object.entries(categoryCounts).sort(
          (a, b) => b[1] - a[1]
        )[0];

        const riskLevel =
          breachedCount > 0 || criticalOrHigh >= 2
            ? "high"
            : criticalOrHigh === 1 || openCount >= 2
            ? "medium"
            : "low";

        const wardNum = ward.replace(/\D/g, "") || "W";

        const cardTheme =
          riskLevel === "high"
            ? "border-rose-400/40 hover:border-rose-400/70 shadow-[0_0_32px_-12px_rgba(244,63,94,0.35)]"
            : riskLevel === "medium"
            ? "border-amber-400/40 hover:border-amber-400/70 shadow-[0_0_32px_-12px_rgba(245,158,11,0.3)]"
            : "border-emerald-400/35 hover:border-emerald-400/65 shadow-[0_0_32px_-12px_rgba(16,185,129,0.28)]";

        const badgeTheme =
          riskLevel === "high"
            ? "bg-rose-500/20 text-rose-300 border border-rose-400/35"
            : riskLevel === "medium"
            ? "bg-amber-500/20 text-amber-300 border border-amber-400/35"
            : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/35";

        const emblemTheme =
          riskLevel === "high"
            ? "from-rose-500/30 to-red-600/30 border-rose-400/40 text-rose-200"
            : riskLevel === "medium"
            ? "from-amber-500/30 to-orange-600/30 border-amber-400/40 text-amber-200"
            : "from-emerald-500/30 to-cyan-600/30 border-emerald-400/40 text-emerald-200";

        return (
          <TiltCard
            as="button"
            key={ward}
            onClick={() => onSelectWard(ward)}
            className={`hud-tile text-left rounded-3xl border p-5 cursor-pointer space-y-4 relative overflow-hidden ${cardTheme}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl bg-gradient-to-br border flex items-center justify-center font-mono font-bold text-sm shadow-inner ${emblemTheme}`}
                >
                  W{wardNum}
                </div>
                <div>
                  <h3 className="font-display font-bold text-white flex items-center gap-1.5">
                    {ward}
                    <MapPin className="w-3.5 h-3.5 text-cyan-300" />
                  </h3>
                  <p className="text-xs text-slate-400">
                    {items.length} total ticket{items.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeTheme}`}
              >
                {riskLevel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-black/35 border border-white/10 rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Active
                </div>
                <div className="font-display tabular-nums text-2xl font-bold text-white mt-0.5">
                  {openCount}
                </div>
              </div>
              <div className="bg-black/35 border border-white/10 rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  High / Crit
                </div>
                <div className="font-display tabular-nums text-2xl font-bold text-white mt-0.5">
                  {criticalOrHigh}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs pt-1 border-t border-white/10">
              {topCategory && (
                <div className="flex items-center justify-between text-slate-400">
                  <span>Top issue</span>
                  <span className="font-semibold text-slate-100">
                    {topCategory[0]} ({topCategory[1]})
                  </span>
                </div>
              )}

              {incidents.size > 0 && (
                <div className="flex items-center gap-1.5 text-indigo-300 font-medium">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-mono text-[11px]">
                    {Array.from(incidents).join(", ")}
                  </span>
                </div>
              )}

              {breachedCount > 0 ? (
                <div className="flex items-center gap-1.5 text-rose-300 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {breachedCount} SLA breach{breachedCount > 1 ? "es" : ""}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>No SLA breaches</span>
                </div>
              )}
            </div>
          </TiltCard>
        );
      })}
    </div>
  );
}
