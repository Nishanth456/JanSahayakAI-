import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Loader2,
  MessageSquareText,
  Phone,
  PhoneForwarded,
  RotateCcw,
  Star,
  User,
  X,
} from "lucide-react";
import {
  dispatchDepartmentCall,
  getComplaintById,
  simulateCall,
  triggerVerificationCall,
  updateComplaintStatus,
} from "../api/client";
import { DEPARTMENTS, SEVERITIES, STATUSES } from "../api/mockData";
import {
  LANGUAGE_META,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatTimestamp,
  getSlaInfo,
} from "../utils/formatters";

function TranscriptBubbles({ transcript }) {
  if (!transcript) return null;
  const lines = transcript.split("\n").filter((l) => l.trim().length > 0);
  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        const isAgent = /^(agent|ai|jansahayak|assistant):/i.test(line);
        const content = line.replace(
          /^(agent|ai|jansahayak|assistant|customer|citizen|user):\s*/i,
          ""
        );
        return (
          <div
            key={i}
            className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border ${
              isAgent
                ? "bg-cyan-500/10 border-cyan-400/25 text-cyan-50 mr-6"
                : "bg-white/[0.06] border-white/15 text-slate-100 ml-6"
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-70 mb-0.5">
              {isAgent ? "JanSahayak AI" : "Citizen"}
            </div>
            {content}
          </div>
        );
      })}
    </div>
  );
}

export default function ComplaintDetailDrawer({
  complaintId,
  onClose,
  onMutated,
  onNotify,
}) {
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [editStatus, setEditStatus] = useState("");
  const [editSeverity, setEditSeverity] = useState("");
  const [editDeptId, setEditDeptId] = useState("");
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    if (!complaintId) {
      setComplaint(null);
      return;
    }
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getComplaintById(complaintId);
        if (!cancelled) {
          setComplaint(data);
          setEditStatus(data?.status || "Open");
          setEditSeverity(data?.severity || "Medium");
          setEditDeptId(String(data?.department_id || ""));
          setRemarks("");
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [complaintId]);

  if (!complaintId) return null;

  async function refreshSelf() {
    const fresh = await getComplaintById(complaintId);
    setComplaint(fresh);
    setEditStatus(fresh?.status || "Open");
    setEditSeverity(fresh?.severity || "Medium");
    setEditDeptId(String(fresh?.department_id || ""));
    await onMutated?.();
  }

  async function handleSaveUpdate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateComplaintStatus(complaintId, {
        status: editStatus,
        severity: editSeverity,
        department_id: editDeptId ? Number(editDeptId) : undefined,
        remarks: remarks.trim() || undefined,
      });
      setRemarks("");
      await refreshSelf();
      onNotify?.(`Updated ${complaintId}`, "success");
    } catch (err) {
      onNotify?.(`Update failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleVerifyCall() {
    setSaving(true);
    try {
      const res = await triggerVerificationCall(complaintId, {
        call_purpose: "resolution_verification",
      });
      await refreshSelf();
      onNotify?.(
        res?.status === "mock_triggered"
          ? `Verification call queued (Mock Mode) for ${complaintId}`
          : `Outbound Bolna verification call triggered for ${complaintId}`,
        "success"
      );
    } catch (err) {
      onNotify?.(`Verification action failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleSimulateOutbound(isFixed) {
    setSaving(true);
    try {
      await simulateCall({
        mode: "outbound_verify",
        complaint_id: complaintId,
        is_fixed: isFixed,
        rating: isFixed ? 5 : 1,
        feedback: isFixed
          ? "Issue is completely resolved. Thank you for the fast response!"
          : "Issue is still not fixed on site. Please escalate immediately.",
      });
      await refreshSelf();
      onNotify?.(
        isFixed
          ? `${complaintId} confirmed & marked Verified (5/5)`
          : `${complaintId} reopened & escalated!`,
        isFixed ? "success" : "warning"
      );
    } catch (err) {
      onNotify?.(`Simulation failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDepartmentDispatch(callPurpose = "department_dispatch") {
    setSaving(true);
    try {
      const res = await dispatchDepartmentCall(complaintId, callPurpose);
      await refreshSelf();
      onNotify?.(
        res?.dispatched
          ? `Department call triggered for ${complaintId}`
          : res?.reason || "Department dispatch skipped",
        res?.dispatched ? "success" : "warning"
      );
    } catch (err) {
      onNotify?.(`Department call failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleSimulateDeptCheckin(isResolved) {
    setSaving(true);
    try {
      await simulateCall({
        mode: "dept_checkin",
        complaint_id: complaintId,
        is_fixed: isResolved,
        feedback: isResolved
          ? "Field team completed repair and verified."
          : "Crew assigned, material procurement in progress.",
      });
      await refreshSelf();
      onNotify?.(
        isResolved
          ? `${complaintId} marked Closed & citizen callback triggered!`
          : `${complaintId} daily progress logged as In Progress`,
        isResolved ? "success" : "warning"
      );
    } catch (err) {
      onNotify?.(`Dept check-in simulation failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkCompleted() {
    setSaving(true);
    try {
      await updateComplaintStatus(complaintId, {
        status: "Completed",
        auto_call_on_resolve: false,
        remarks: "Manually marked Completed by admin.",
      });
      await refreshSelf();
      onNotify?.(`${complaintId} marked Completed`, "success");
    } catch (err) {
      onNotify?.(`Failed to mark completed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  const sla = complaint ? getSlaInfo(complaint.sla_deadline, complaint.status) : null;
  const langMeta = complaint
    ? LANGUAGE_META[complaint.language] || {
        native: complaint.language,
        flag: complaint.language.toUpperCase(),
      }
    : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside className="relative w-full max-w-xl bg-[#070b1a]/95 backdrop-blur-2xl h-full shadow-2xl border-l border-white/15 flex flex-col text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-gradient-to-r from-cyan-500/10 to-indigo-500/10">
          <div>
            <div className="font-mono text-lg font-bold text-white">
              {complaint?.id || complaintId}
            </div>
            <div className="text-xs text-slate-400">
              Complaint Intelligence &amp; Accountability Drawer
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 transition cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
              Loading complaint details...
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-sm text-rose-200">
              {error}
            </div>
          ) : complaint ? (
            <>
              {/* Badges Row */}
              <div className="flex flex-wrap gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    STATUS_STYLES[complaint.status] || "bg-slate-500/20 text-slate-200"
                  }`}
                >
                  {complaint.status}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    SEVERITY_STYLES[complaint.severity] || ""
                  }`}
                >
                  {complaint.severity} Priority
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/5 text-slate-200 border border-white/15">
                  {langMeta.native} ({langMeta.flag})
                </span>
                {complaint.rating ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {complaint.rating}/5 Rating
                  </span>
                ) : null}
                {complaint.duplicate_group_id && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/35">
                    <Layers className="w-3.5 h-3.5" />
                    {complaint.duplicate_group_id}
                  </span>
                )}
                {complaint.escalation_level > 0 && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-300 border border-red-400/35">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Escalation L{complaint.escalation_level}
                  </span>
                )}
              </div>

              {/* Issue Description */}
              <div className="glass-subcard rounded-2xl p-4 space-y-2 border-l-4 border-l-cyan-400">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Issue Description ({complaint.ward} · {complaint.category} · Inflow: {complaint.inflow_count || 1})
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">
                  {complaint.description}
                </p>
                {(complaint.area || complaint.landmark) && (
                  <div className="text-xs text-slate-300 pt-1">
                    {complaint.area ? <span className="mr-3"><strong className="text-white">Area:</strong> {complaint.area}</span> : null}
                    {complaint.landmark ? <span><strong className="text-white">Landmark:</strong> {complaint.landmark}</span> : null}
                  </div>
                )}
                {complaint.resolution_feedback && (
                  <div className="mt-2 pt-2 border-t border-white/10 text-xs text-slate-300">
                    <span className="font-semibold text-white">Citizen Feedback: </span>
                    {complaint.resolution_feedback}
                  </div>
                )}
              </div>

              {/* Meta Grid */}
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="glass-subcard rounded-2xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <User className="w-3.5 h-3.5 text-cyan-300" /> Citizen
                  </div>
                  <div className="font-semibold text-white">
                    {complaint.citizen_name}
                  </div>
                  <div className="text-xs font-mono text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {complaint.phone}
                  </div>
                </div>

                <div className="glass-subcard rounded-2xl p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Building2 className="w-3.5 h-3.5 text-emerald-300" /> Department &amp; SLA
                  </div>
                  <div className="font-semibold text-white">
                    {complaint.department?.name || "Unassigned"}
                  </div>
                  <div
                    className={`text-xs font-mono font-semibold ${
                      sla?.breached
                        ? "text-rose-400"
                        : sla?.urgent
                        ? "text-amber-300"
                        : "text-slate-400"
                    }`}
                  >
                    SLA: {sla?.label}
                  </div>
                </div>
              </div>

              {/* Accountability Loop Actions */}
              <div className="bg-gradient-to-br from-indigo-950/70 to-emerald-950/45 border border-indigo-400/35 rounded-2xl p-5 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Accountability Verification Loop
                </div>
                <p className="text-xs text-slate-300">
                  Marking resolved alone does not close a ticket — trigger an outbound AI call so the citizen confirms whether the fix worked.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDepartmentDispatch("department_dispatch")}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 text-cyan-200 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                  >
                    <PhoneForwarded className="w-4 h-4" />
                    Call Dept Team
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleMarkCompleted}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark Completed
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleVerifyCall}
                    className="btn-luminous flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 hover:from-indigo-400 hover:to-cyan-300 text-slate-950 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                  >
                    <PhoneForwarded className="w-4 h-4" />
                    Mark Resolved &amp; Call Citizen
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Tip: Updating status to <strong className="text-slate-200">Resolved</strong> via the form below also auto-triggers the citizen callback.
                </p>
                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-slate-400">
                    Demo Backup:
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSimulateDeptCheckin(false)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Dept Check-in: In Progress
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSimulateDeptCheckin(true)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/35 text-teal-200 text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Dept Check-in: Resolved (Close &amp; Call)
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSimulateOutbound(true)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Simulate Citizen: Fixed (5★)
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSimulateOutbound(false)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Simulate Citizen: Not Fixed (Reopen)
                  </button>
                </div>
              </div>

              {/* Admin Edit Form */}
              <form
                onSubmit={handleSaveUpdate}
                className="glass-subcard rounded-2xl p-4 space-y-3"
              >
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Admin Actions
                </div>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="px-3 py-2 rounded-full border border-white/15 text-xs bg-black/35 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    value={editSeverity}
                    onChange={(e) => setEditSeverity(e.target.value)}
                    className="px-3 py-2 rounded-full border border-white/15 text-xs bg-black/35 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  >
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    value={editDeptId}
                    onChange={(e) => setEditDeptId(e.target.value)}
                    className="px-3 py-2 rounded-full border border-white/15 text-xs bg-black/35 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional officer remarks..."
                  className="w-full px-4 py-2 rounded-full border border-white/15 bg-black/35 text-white placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                />

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Update Complaint"}
                </button>
              </form>

              {/* Call Logs & Transcripts */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <MessageSquareText className="w-4 h-4" />
                  Voice Call Logs ({complaint.call_logs?.length || 0})
                </div>

                {complaint.call_logs?.length > 0 ? (
                  complaint.call_logs.map((log) => (
                    <div
                      key={log.id}
                      className="glass-subcard rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-semibold capitalize border ${
                              log.direction === "outbound"
                                ? "bg-indigo-500/20 text-indigo-300 border-indigo-400/30"
                                : "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                            }`}
                          >
                            {log.direction}
                          </span>
                          <span className="text-slate-400">
                            Outcome:{" "}
                            <strong className="text-slate-200">
                              {log.outcome || "completed"}
                            </strong>
                          </span>
                        </div>
                        <span className="text-slate-400">
                          {formatTimestamp(log.created_at)}
                        </span>
                      </div>

                      <TranscriptBubbles transcript={log.transcript} />

                      {log.recording_url && (
                        <a
                          href={log.recording_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Listen to recording
                        </a>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic">
                    No voice call transcripts attached to this ticket yet.
                  </p>
                )}
              </div>

              {/* Status History */}
              <div className="space-y-3 pb-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Clock className="w-4 h-4" />
                  Status History ({complaint.status_history?.length || 0})
                </div>
                <div className="border-l-2 border-white/15 pl-4 space-y-3">
                  {(complaint.status_history || []).map((h) => (
                    <div key={h.id} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-cyan-400 border-2 border-[#070b1a] shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                      <div className="font-semibold text-slate-100">
                        {h.old_status ? `${h.old_status} → ` : ""}
                        {h.new_status}
                      </div>
                      <div className="text-slate-400 mt-0.5">
                        {formatTimestamp(h.timestamp)}
                      </div>
                      {h.remarks && (
                        <p className="text-slate-300 mt-1">{h.remarks}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
