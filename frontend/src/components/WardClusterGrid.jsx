import { AlertTriangle, CheckCircle2, Layers, MapPin } from "lucide-react";
import { WARDS } from "../api/mockData";
import { getSlaInfo } from "../utils/formatters";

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
            ? "border-red-200 bg-gradient-to-br from-white to-red-50/50 hover:border-red-400"
            : riskLevel === "medium"
            ? "border-amber-200 bg-gradient-to-br from-white to-amber-50/50 hover:border-amber-400"
            : "border-emerald-200 bg-gradient-to-br from-white to-emerald-50/50 hover:border-emerald-400";

        const badgeTheme =
          riskLevel === "high"
            ? "bg-red-100 text-red-700"
            : riskLevel === "medium"
            ? "bg-amber-100 text-amber-800"
            : "bg-emerald-100 text-emerald-700";

        return (
          <button
            key={ward}
            onClick={() => onSelectWard(ward)}
            className={`text-left rounded-2xl border p-5 transition hover:shadow-md cursor-pointer space-y-4 ${cardTheme}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs">
                  <MapPin className="w-4 h-4 text-slate-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{ward}</h3>
                  <p className="text-xs text-slate-500">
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
              <div className="bg-white/80 border border-slate-200/70 rounded-xl p-2.5">
                <div className="text-slate-500">Active</div>
                <div className="text-lg font-bold text-slate-900">{openCount}</div>
              </div>
              <div className="bg-white/80 border border-slate-200/70 rounded-xl p-2.5">
                <div className="text-slate-500">High/Critical</div>
                <div className="text-lg font-bold text-slate-900">
                  {criticalOrHigh}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              {topCategory && (
                <div className="flex items-center justify-between text-slate-600">
                  <span>Top issue</span>
                  <span className="font-semibold text-slate-800">
                    {topCategory[0]} ({topCategory[1]})
                  </span>
                </div>
              )}

              {incidents.size > 0 && (
                <div className="flex items-center gap-1.5 text-indigo-700 font-medium">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {Array.from(incidents).join(", ")}
                  </span>
                </div>
              )}

              {breachedCount > 0 ? (
                <div className="flex items-center gap-1.5 text-red-700 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {breachedCount} SLA breach{breachedCount > 1 ? "es" : ""}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>No SLA breaches</span>
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
