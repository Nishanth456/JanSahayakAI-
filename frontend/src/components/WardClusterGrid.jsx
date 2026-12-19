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
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

        const cardTheme =
          riskLevel === "high"
            ? "border-rose-400/35 hover:border-rose-400/60 shadow-[0_0_30px_-10px_rgba(244,63,94,0.3)]"
            : riskLevel === "medium"
            ? "border-amber-400/35 hover:border-amber-400/60 shadow-[0_0_30px_-10px_rgba(245,158,11,0.25)]"
            : "border-emerald-400/30 hover:border-emerald-400/60 shadow-[0_0_30px_-10px_rgba(16,185,129,0.25)]";

        const badgeTheme =
          riskLevel === "high"
            ? "bg-rose-500/20 text-rose-300 border border-rose-400/30"
            : riskLevel === "medium"
            ? "bg-amber-500/20 text-amber-300 border border-amber-400/30"
            : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30";

        return (
          <TiltCard
            as="button"
            key={ward}
            onClick={() => onSelectWard(ward)}
            className={`glass-surface text-left rounded-2xl border p-5 cursor-pointer space-y-4 ${cardTheme}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-cyan-300" />
                </div>
                <div>
                  <h3 className="font-bold text-white">{ward}</h3>
                  <p className="text-xs text-slate-400">
                    {items.length} total ticket{items.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${badgeTheme}`}
              >
                {riskLevel} risk
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white/[0.04] border border-white/10 rounded-xl p-2.5">
                <div className="text-slate-400">Active</div>
                <div className="text-lg font-bold text-white">{openCount}</div>
              </div>
              <div className="bg-white/[0.04] border border-white/10 rounded-xl p-2.5">
                <div className="text-slate-400">High/Critical</div>
                <div className="text-lg font-bold text-white">
                  {criticalOrHigh}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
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
                  <span className="truncate">
                    {Array.from(incidents).join(", ")}
                  </span>
                </div>
              )}

              {breachedCount > 0 ? (
                <div className="flex items-center gap-1.5 text-rose-300 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {breachedCount} SLA breach{breachedCount > 1 ? "es" : ""}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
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
