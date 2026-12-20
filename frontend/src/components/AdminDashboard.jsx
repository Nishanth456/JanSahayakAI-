import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Layers,
  Map,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { updateComplaintStatus } from "../api/client";
import { BANGALORE_AREAS, CATEGORIES, SEVERITIES, STATUSES } from "../api/mockData";
import {
  CATEGORY_BADGE_STYLES,
  CATEGORY_COLORS,
  LANGUAGE_META,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatRelativeTime,
  getSlaInfo,
} from "../utils/formatters";
import BengaluruCityMap from "./BengaluruCityMap";
import TiltCard from "./TiltCard";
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
  onNotify,
}) {
  const [subTab, setSubTab] = useState("table"); // table | wards
  const [quickFilter, setQuickFilter] = useState("all"); // all | Critical | High | Medium | Low | resolved
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [wardFilter, setWardFilter] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);

  const CLOSED_SET = useMemo(() => new Set(["Completed", "Closed", "Verified"]), []);

  const quickCounts = useMemo(() => {
    const counts = { all: complaints.length, Critical: 0, High: 0, Medium: 0, Low: 0, resolved: 0 };
    for (const c of complaints) {
      if (CLOSED_SET.has(c.status)) {
        counts.resolved += 1;
      } else if (counts[c.severity] !== undefined) {
        counts[c.severity] += 1;
      }
    }
    return counts;
  }, [complaints, CLOSED_SET]);

  const areaOptions = useMemo(() => {
    return Array.from(
      new Set([
        ...BANGALORE_AREAS,
        ...complaints.map((c) => (c.area || c.ward || "").trim()).filter(Boolean),
      ])
    ).sort((a, b) => a.localeCompare(b));
  }, [complaints]);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (quickFilter === "resolved") {
        if (!CLOSED_SET.has(c.status)) return false;
      } else if (quickFilter !== "all") {
        if (CLOSED_SET.has(c.status) || c.severity !== quickFilter) return false;
      }
      if (statusFilter && c.status !== statusFilter) return false;
      if (categoryFilter && c.category !== categoryFilter) return false;
      if (wardFilter) {
        const cArea = (c.area || c.ward || "").trim().toLowerCase();
        if (cArea !== wardFilter.trim().toLowerCase()) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${c.id} ${c.citizen_name} ${c.phone} ${c.description} ${c.ward} ${c.area || ""} ${c.landmark || ""} ${c.category} ${c.duplicate_group_id || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, quickFilter, CLOSED_SET, statusFilter, categoryFilter, wardFilter, search]);

  const resolvedPct =
    summary && summary.total > 0
      ? Math.round((summary.resolved / summary.total) * 100)
      : 0;

  const hasFilters = Boolean(quickFilter !== "all" || statusFilter || categoryFilter || wardFilter || search);

  async function handleQuickStatus(e, complaint, newStatus) {
    e.stopPropagation();
    setBusyId(complaint.id);
    try {
      await updateComplaintStatus(complaint.id, {
        status: newStatus,
        auto_call_on_resolve: false,
        remarks: `Status manually updated to ${newStatus} from Admin Queue.`,
      });
      await onManualRefresh?.();
      onNotify?.(`${complaint.id} marked ${newStatus}`, "success");
    } catch (err) {
      onNotify?.(`Failed to update ${complaint.id}: ${err.message}`, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickSeverity(e, complaint, newSeverity) {
    e.stopPropagation();
    if (!newSeverity || newSeverity === complaint.severity) return;
    setBusyId(complaint.id);
    try {
      await updateComplaintStatus(complaint.id, {
        status: complaint.status,
        severity: newSeverity,
        auto_call_on_resolve: false,
        remarks: `Priority manually changed to ${newSeverity} from Admin Queue.`,
      });
      await onManualRefresh?.();
      onNotify?.(`${complaint.id} priority set to ${newSeverity}`, "success");
    } catch (err) {
      onNotify?.(`Failed to update priority: ${err.message}`, "error");
    } finally {
      setBusyId(null);
    }
  }

  function handleWardSelect(ward) {
    setWardFilter(ward);
    setSubTab("table");
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 space-y-7">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300 mb-1">
            Civic Telemetry &amp; Operations
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-transparent">
            Municipal Command Center
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Live grievance intelligence, duplicate incident detection &amp; citizen verification loop
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={onToggleAutoRefresh}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer backdrop-blur-md ${
              autoRefresh
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/35 shadow-[0_0_18px_rgba(16,185,129,0.25)]"
                : "bg-white/5 text-slate-300 border-white/15"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                autoRefresh ? "bg-emerald-400 animate-pulse" : "bg-slate-400"
              }`}
            />
            {autoRefresh ? "Auto-Refresh 5s" : "Polling Paused"}
          </button>

          <button
            onClick={onManualRefresh}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 border border-white/15 hover:bg-white/10 text-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          {lastSynced && (
            <span className="text-xs font-mono text-slate-400 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/10">
              {formatRelativeTime(lastSynced)}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-sm text-rose-200">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Command HUD KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <TiltCard className="hud-tile rounded-3xl p-5 sm:p-6 relative overflow-hidden">
          <FileText className="w-20 h-20 text-cyan-400 opacity-[0.07] absolute -right-2 -bottom-2 pointer-events-none" />
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            Total Intake
          </div>
          <div className="font-display tabular-nums text-4xl sm:text-5xl font-bold text-white mt-3">
            {summary?.total ?? "—"}
          </div>
          <div className="text-xs text-slate-400 mt-1.5">All registered tickets</div>
          <div className="h-1 w-14 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 mt-4" />
        </TiltCard>

        <TiltCard className="hud-tile rounded-3xl p-5 sm:p-6 relative overflow-hidden">
          <CheckCircle2 className="w-20 h-20 text-emerald-400 opacity-[0.08] absolute -right-2 -bottom-2 pointer-events-none" />
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            Citizen Verified
          </div>
          <div className="font-display tabular-nums text-4xl sm:text-5xl font-bold text-emerald-300 mt-3">
            {summary?.resolved ?? "—"}
          </div>
          <div className="text-xs text-slate-400 mt-1.5">
            {resolvedPct}% verified by citizens
          </div>
          <div className="h-1 w-14 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 mt-4" />
        </TiltCard>

        <TiltCard className="hud-tile rounded-3xl p-5 sm:p-6 relative overflow-hidden">
          <Clock className="w-20 h-20 text-amber-400 opacity-[0.08] absolute -right-2 -bottom-2 pointer-events-none" />
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Pending Queue
          </div>
          <div className="font-display tabular-nums text-4xl sm:text-5xl font-bold text-white mt-3">
            {summary?.pending ?? "—"}
          </div>
          <div className="text-xs text-slate-400 mt-1.5">Open, in progress or reopened</div>
          <div className="h-1 w-14 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 mt-4" />
        </TiltCard>

        <TiltCard className="hud-tile rounded-3xl p-5 sm:p-6 relative overflow-hidden">
          <AlertTriangle className="w-20 h-20 text-rose-400 opacity-[0.09] absolute -right-2 -bottom-2 pointer-events-none" />
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-[10px] font-bold uppercase tracking-wider text-rose-300">
            High / Critical
          </div>
          <div className="font-display tabular-nums text-4xl sm:text-5xl font-bold text-rose-300 mt-3">
            {summary?.high_priority ?? "—"}
          </div>
          <div className="text-xs text-slate-400 mt-1.5">Require immediate attention</div>
          <div className="h-1 w-14 rounded-full bg-gradient-to-r from-rose-400 to-red-500 mt-4" />
        </TiltCard>
      </section>

      {/* AI Insights + Category Breakdown */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 hud-tile spotlight-card rounded-3xl p-6 space-y-4 border-emerald-400/20">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-[0.16em]">
              <Sparkles className="w-4 h-4" />
              JanSahayak AI Insights
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/10 border border-emerald-400/25 font-mono text-[10px] text-emerald-300">
              LIVE ENGINE
            </span>
          </div>
          <ul className="space-y-2.5">
            {(summary?.ai_insights || []).length > 0 ? (
              summary.ai_insights.map((insight, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm text-slate-100 bg-white/[0.035] border border-white/10 border-l-4 border-l-emerald-400 rounded-2xl px-4 py-3"
                >
                  <TrendingUp className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
                  <span>{insight}</span>
                </li>
              ))
            ) : (
              <li className="text-sm text-slate-400">No active alerts or clusters detected.</li>
            )}
          </ul>
        </div>

        <div className="lg:col-span-5 hud-tile rounded-3xl p-6 space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
            Distribution by Category
          </div>
          <div className="space-y-3.5">
            {CATEGORIES.map((cat) => {
              const count = summary?.by_category?.[cat] || 0;
              const pct =
                summary?.total > 0 ? Math.round((count / summary.total) * 100) : 0;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-100">{cat}</span>
                    <span className="font-mono text-slate-300 px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                      {count} · {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-black/40 rounded-full overflow-hidden border border-white/10 p-0.5">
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

      {/* City Map of Active Issues */}
      <BengaluruCityMap
        complaints={complaints}
        onSelectComplaint={onSelectComplaint}
      />

      {/* Sub-tabs: Table vs Area Cluster Grid */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3.5">
        <div className="inline-flex items-center gap-1.5 bg-black/30 p-1 rounded-full border border-white/10">
          <button
            onClick={() => setSubTab("table")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
              subTab === "table"
                ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Complaints Queue ({filtered.length})
          </button>
          <button
            onClick={() => setSubTab("wards")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
              subTab === "wards"
                ? "bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            Bengaluru Area Clusters
          </button>
        </div>

        {hasFilters && subTab === "table" && (
          <button
            onClick={() => {
              setQuickFilter("all");
              setStatusFilter("");
              setCategoryFilter("");
              setWardFilter("");
              setSearch("");
            }}
            className="px-3.5 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {subTab === "wards" ? (
        <WardClusterGrid complaints={complaints} onSelectWard={handleWardSelect} />
      ) : (
        <section className="hud-tile rounded-3xl overflow-hidden">
          {/* Quick Priority / Resolved Pills */}
          <div className="px-4 pt-4 pb-2 flex flex-wrap items-center gap-2 bg-white/[0.02]">
            {[
              { key: "all", label: "All", count: quickCounts.all },
              { key: "Critical", label: "Critical", count: quickCounts.Critical },
              { key: "High", label: "High", count: quickCounts.High },
              { key: "Medium", label: "Medium", count: quickCounts.Medium },
              { key: "Low", label: "Low", count: quickCounts.Low },
              { key: "resolved", label: "Completed / Resolved", count: quickCounts.resolved },
            ].map((pill) => {
              const active = quickFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setQuickFilter(pill.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? "bg-white text-slate-950 border-white shadow-[0_0_14px_rgba(255,255,255,0.25)]"
                      : "bg-black/35 text-slate-300 border-white/15 hover:bg-white/10"
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      active ? "bg-slate-900/15 text-slate-900" : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Pill Filters */}
          <div className="p-4 border-b border-white/10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white/[0.02]">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, citizen, area, landmark..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-black/35 border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 rounded-full bg-black/35 border border-white/15 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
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
              className="px-4 py-2 rounded-full bg-black/35 border border-white/15 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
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
              className="px-4 py-2 rounded-full bg-black/35 border border-white/15 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
            >
              <option value="">All Bengaluru Areas</option>
              {areaOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-black/30 text-slate-400 text-[11px] font-bold uppercase tracking-wider border-b border-white/10">
                <tr>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Complaint</th>
                  <th className="py-3.5 px-4">Issue &amp; Citizen</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No complaints match the current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => {
                    const sla = getSlaInfo(c.sla_deadline, c.status);
                    const langMeta = LANGUAGE_META[c.language] || {
                      flag: c.language.toUpperCase(),
                    };
                    const initial = (c.citizen_name || "C").charAt(0).toUpperCase();
                    const isClosed = CLOSED_SET.has(c.status);
                    const canStartWork =
                      c.status === "Open" ||
                      c.status === "Department Informed" ||
                      c.status === "Reopened";
                    const isBusy = busyId === c.id;
                    const accentBorder = isClosed
                      ? "border-l-4 border-l-emerald-500/60"
                      : c.severity === "Critical" || c.severity === "High"
                      ? "border-l-4 border-l-orange-500"
                      : "border-l-4 border-l-amber-400/70";
                    return (
                      <tr
                        key={c.id}
                        onClick={() => onSelectComplaint(c.id)}
                        className={`hover:bg-white/[0.06] transition cursor-pointer group ${accentBorder}`}
                      >
                        <td
                          className="py-4 px-4 whitespace-nowrap align-top space-y-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div>
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider border ${
                                isClosed
                                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/35"
                                  : SEVERITY_STYLES[c.severity] || ""
                              }`}
                            >
                              {isClosed ? "DONE" : c.severity}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {(c.inflow_count || 1) > 1
                              ? `${c.inflow_count} citizens reported`
                              : isClosed
                              ? "completed"
                              : sla.label}
                          </div>
                          {!isClosed && (
                            <select
                              value={c.severity}
                              disabled={isBusy}
                              onChange={(e) => handleQuickSeverity(e, c, e.target.value)}
                              className="px-2.5 py-1 rounded-lg bg-black/45 border border-white/15 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-400/70 cursor-pointer"
                            >
                              {SEVERITIES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap align-top">
                          <div className="font-mono font-bold text-white group-hover:text-cyan-300 transition">
                            {c.id}
                          </div>
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                              CATEGORY_BADGE_STYLES[c.category] ||
                              "bg-slate-500/20 text-slate-300 border-slate-400/30"
                            }`}
                          >
                            {c.category}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-1 font-mono">
                            {c.area || c.ward} · {langMeta.flag}
                          </div>
                        </td>
                        <td className="py-4 px-4 max-w-sm align-top">
                          <div className="font-medium text-slate-100 line-clamp-2">
                            {c.description}
                          </div>
                          <div className="text-xs text-slate-400 mt-1.5 flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full bg-gradient-to-br from-cyan-400/30 to-indigo-400/30 border border-white/15 flex items-center justify-center text-[10px] font-bold text-white">
                                {initial}
                              </span>
                              {c.citizen_name}
                            </span>
                            {c.duplicate_group_id && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-[10px] font-semibold">
                                <Layers className="w-3 h-3" />
                                {c.duplicate_group_id}
                              </span>
                            )}
                            {c.rating ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30 text-[10px] font-semibold">
                                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                                {c.rating}/5
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap align-top">
                          <div className="font-semibold text-slate-100">{c.area || c.ward}</div>
                          <div className="text-xs text-slate-400 truncate max-w-[190px] mt-0.5">
                            {c.landmark ? `Near ${c.landmark}` : "Bengaluru"}
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap align-top space-y-1">
                          <div>
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                STATUS_STYLES[c.status] || "bg-slate-500/20 text-slate-300"
                              }`}
                            >
                              {c.status}
                            </span>
                          </div>
                          <div
                            className={`text-[11px] font-mono ${
                              sla.breached
                                ? "text-rose-400 font-semibold"
                                : sla.urgent
                                ? "text-amber-300"
                                : "text-slate-400"
                            }`}
                          >
                            {sla.label}
                          </div>
                        </td>
                        <td
                          className="py-4 px-4 whitespace-nowrap align-top text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isClosed ? (
                            <span className="text-xs text-slate-500">No actions</span>
                          ) : (
                            <div className="inline-flex flex-col gap-1.5 items-end">
                              {canStartWork && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={(e) => handleQuickStatus(e, c, "In Progress")}
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-slate-100 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  Start work
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={(e) => handleQuickStatus(e, c, "Completed")}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-300 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Complete
                              </button>
                            </div>
                          )}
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
