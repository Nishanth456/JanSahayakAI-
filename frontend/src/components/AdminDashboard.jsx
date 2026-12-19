import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Layers,
  Map,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { CATEGORIES, STATUSES, WARDS } from "../api/mockData";
import {
  CATEGORY_BADGE_STYLES,
  CATEGORY_COLORS,
  LANGUAGE_META,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatRelativeTime,
  getSlaInfo,
} from "../utils/formatters";
import WardClusterGrid from "./WardClusterGrid";

export default function AdminDashboard({
  complaints,
  summary,
  loading,
  error,
  autoRefresh,
  lastSynced,
  onToggleAutoRefresh,
  onManualRefresh,
  onSelectComplaint,
}) {
  const [subTab, setSubTab] = useState("table"); // table | wards
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [wardFilter, setWardFilter] = useState("");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (categoryFilter && c.category !== categoryFilter) return false;
      if (wardFilter && c.ward !== wardFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${c.id} ${c.citizen_name} ${c.phone} ${c.description} ${c.ward} ${c.category} ${c.duplicate_group_id || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, categoryFilter, wardFilter, search]);

  const resolvedPct =
    summary && summary.total > 0
      ? Math.round((summary.resolved / summary.total) * 100)
      : 0;

  const hasFilters = Boolean(statusFilter || categoryFilter || wardFilter || search);

  function handleWardSelect(ward) {
    setWardFilter(ward);
    setSubTab("table");
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Municipal Command Center
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live grievance intelligence, duplicate incident detection &amp; citizen verification loop
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={onToggleAutoRefresh}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              autoRefresh
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            {autoRefresh ? "Auto-Refresh 5s" : "Polling Paused"}
          </button>

          <button
            onClick={onManualRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          {lastSynced && (
            <span className="text-xs text-slate-400">
              Synced {formatRelativeTime(lastSynced)}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Complaints</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">
            {summary?.total ?? "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">All registered tickets</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Citizen Verified</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-bold text-emerald-700 mt-2">
            {summary?.resolved ?? "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {resolvedPct}% verified by citizens
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Pending Action</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">
            {summary?.pending ?? "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">Open, in progress or reopened</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>High / Critical</span>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-3xl font-bold text-red-600 mt-2">
            {summary?.high_priority ?? "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">Require immediate attention</div>
        </div>
      </section>

      {/* AI Insights + Category Breakdown */}
      <section className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            JanSahayak AI Insights
          </div>
          <ul className="space-y-2">
            {(summary?.ai_insights || []).length > 0 ? (
              summary.ai_insights.map((insight, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-slate-100 bg-white/10 border border-white/10 rounded-xl px-3.5 py-2.5"
                >
                  <TrendingUp className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
                  <span>{insight}</span>
                </li>
              ))
            ) : (
              <li className="text-sm text-slate-300">No active alerts or clusters detected.</li>
            )}
          </ul>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Distribution by Category
          </div>
          <div className="space-y-3">
            {CATEGORIES.map((cat) => {
              const count = summary?.by_category?.[cat] || 0;
              const pct =
                summary?.total > 0 ? Math.round((count / summary.total) * 100) : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{cat}</span>
                    <span className="text-slate-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        CATEGORY_COLORS[cat] || "bg-slate-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sub-tabs: Table vs Ward Cluster Grid */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab("table")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
              subTab === "table"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Filter className="w-4 h-4" />
            Complaints Queue ({filtered.length})
          </button>
          <button
            onClick={() => setSubTab("wards")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
              subTab === "wards"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Map className="w-4 h-4" />
            Ward Clusters
          </button>
        </div>

        {hasFilters && subTab === "table" && (
          <button
            onClick={() => {
              setStatusFilter("");
              setCategoryFilter("");
              setWardFilter("");
              setSearch("");
            }}
            className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {subTab === "wards" ? (
        <WardClusterGrid complaints={complaints} onSelectWard={handleWardSelect} />
      ) : (
        <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          {/* Filters */}
          <div className="p-4 border-b border-slate-200 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/70">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, citizen, ward..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Wards</option>
              {WARDS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">ID / Lang</th>
                  <th className="py-3 px-4">Issue &amp; Citizen</th>
                  <th className="py-3 px-4">Ward / Category</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No complaints match the current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => {
                    const sla = getSlaInfo(c.sla_deadline, c.status);
                    const langMeta = LANGUAGE_META[c.language] || { flag: c.language.toUpperCase() };
                    return (
                      <tr
                        key={c.id}
                        onClick={() => onSelectComplaint(c.id)}
                        className="hover:bg-blue-50/40 transition cursor-pointer"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap align-top">
                          <div className="font-mono font-bold text-slate-900">{c.id}</div>
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {langMeta.flag}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 max-w-sm align-top">
                          <div className="font-medium text-slate-900 line-clamp-1">
                            {c.description}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                            <span>{c.citizen_name}</span>
                            {c.duplicate_group_id && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">
                                <Layers className="w-3 h-3" />
                                {c.duplicate_group_id}
                              </span>
                            )}
                            {c.escalation_level > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                                L{c.escalation_level} Escalated
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap align-top">
                          <div className="font-medium text-slate-800">{c.ward}</div>
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                              CATEGORY_BADGE_STYLES[c.category] ||
                              "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {c.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap align-top">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              SEVERITY_STYLES[c.severity] || ""
                            }`}
                          >
                            {c.severity}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap align-top">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              STATUS_STYLES[c.status] || "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap align-top text-xs">
                          {c.rating ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {c.rating}/5
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap align-top text-xs">
                          <span
                            className={`font-medium ${
                              sla.breached
                                ? "text-red-600"
                                : sla.urgent
                                ? "text-amber-600"
                                : c.status === "Verified"
                                ? "text-emerald-600"
                                : "text-slate-600"
                            }`}
                          >
                            {sla.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
