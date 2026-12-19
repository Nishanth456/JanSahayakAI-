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
        const isAgent = /^(agent|ai|jansahayak):/i.test(line);
        const content = line.replace(/^(agent|ai|jansahayak|customer|citizen|user):\s*/i, "");
        return (
          <div
            key={i}
            className={`rounded-xl px-3 py-2 text-xs leading-relaxed border ${
              isAgent
                ? "bg-blue-50 border-blue-100 text-blue-950 mr-6"
                : "bg-slate-100 border-slate-200 text-slate-900 ml-6"
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-0.5">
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

  const sla = complaint ? getSlaInfo(complaint.sla_deadline, complaint.status) : null;
  const langMeta = complaint
    ? LANGUAGE_META[complaint.language] || { native: complaint.language, flag: complaint.language.toUpperCase() }
    : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside className="relative w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/80">
          <div>
            <div className="font-mono text-lg font-bold text-slate-900">
              {complaint?.id || complaintId}
            </div>
            <div className="text-xs text-slate-500">
              Complaint Intelligence &amp; Accountability Drawer
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-600 transition cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading complaint details...
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          ) : complaint ? (
            <>
              {/* Badges Row */}
              <div className="flex flex-wrap gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    STATUS_STYLES[complaint.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {complaint.status}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    SEVERITY_STYLES[complaint.severity] || ""
                  }`}
                >
                  {complaint.severity} Priority
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                  {langMeta.native} ({langMeta.flag})
                </span>
                {complaint.rating ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {complaint.rating}/5 Rating
                  </span>
                ) : null}
                {complaint.duplicate_group_id && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <Layers className="w-3.5 h-3.5" />
                    {complaint.duplicate_group_id}
                  </span>
                )}
                {complaint.escalation_level > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Escalation L{complaint.escalation_level}
                  </span>
                )}
              </div>

              {/* Issue Description */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Issue Description ({complaint.ward} · {complaint.category})
                </div>
                <p className="text-sm text-slate-900 leading-relaxed">
                  {complaint.description}
                </p>
                {complaint.resolution_feedback && (
                  <div className="mt-2 pt-2 border-t border-slate-200 text-xs text-slate-700">
                    <span className="font-semibold">Citizen Feedback: </span>
                    {complaint.resolution_feedback}
                  </div>
                )}
              </div>

              {/* Meta Grid */}
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <User className="w-3.5 h-3.5" /> Citizen
                  </div>
                  <div className="font-semibold text-slate-900">
                    {complaint.citizen_name}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {complaint.phone}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Building2 className="w-3.5 h-3.5" /> Department &amp; SLA
                  </div>
                  <div className="font-semibold text-slate-900">
                    {complaint.department?.name || "Unassigned"}
                  </div>
                  <div
                    className={`text-xs font-medium ${
                      sla?.breached
                        ? "text-red-600"
                        : sla?.urgent
                        ? "text-amber-600"
                        : "text-slate-500"
                    }`}
                  >
                    SLA: {sla?.label}
                  </div>
                </div>
              </div>

              {/* Accountability Loop Actions */}
              <div className="bg-gradient-to-br from-indigo-50 to-emerald-50/60 border border-indigo-200 rounded-2xl p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                  Accountability Verification Loop
                </div>
                <p className="text-xs text-slate-600">
                  Marking resolved alone does not close a ticket — trigger an outbound AI call so the citizen confirms whether the fix worked.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleVerifyCall}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                  >
                    <PhoneForwarded className="w-4 h-4" />
                    Mark Resolved &amp; Call Citizen
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Tip: Updating status to <strong>Resolved</strong> via the form below also auto-triggers the citizen callback.
                </p>
                <div className="pt-1 border-t border-indigo-200/70 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-slate-500">
                    Demo Backup:
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSimulateOutbound(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Simulate Citizen: Fixed (5★)
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSimulateOutbound(false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Simulate Citizen: Not Fixed (Reopen)
                  </button>
                </div>
              </div>

              {/* Admin Edit Form */}
              <form
                onSubmit={handleSaveUpdate}
                className="border border-slate-200 rounded-2xl p-4 space-y-3"
              >
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Admin Actions
                </div>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Update Complaint"}
                </button>
              </form>

              {/* Call Logs & Transcripts */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <MessageSquareText className="w-4 h-4" />
                  Voice Call Logs ({complaint.call_logs?.length || 0})
                </div>

                {complaint.call_logs?.length > 0 ? (
                  complaint.call_logs.map((log) => (
                    <div
                      key={log.id}
                      className="border border-slate-200 rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                              log.direction === "outbound"
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {log.direction}
                          </span>
                          <span className="text-slate-500">
                            Outcome: <strong className="text-slate-700">{log.outcome || "completed"}</strong>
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
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Listen to recording
                        </a>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No voice call transcripts attached to this ticket yet.
                  </p>
                )}
              </div>

              {/* Status History */}
              <div className="space-y-3 pb-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Clock className="w-4 h-4" />
                  Status History ({complaint.status_history?.length || 0})
                </div>
                <div className="border-l-2 border-slate-200 pl-4 space-y-3">
                  {(complaint.status_history || []).map((h) => (
                    <div key={h.id} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-white" />
                      <div className="font-semibold text-slate-800">
                        {h.old_status ? `${h.old_status} → ` : ""}
                        {h.new_status}
                      </div>
                      <div className="text-slate-400 mt-0.5">
                        {formatTimestamp(h.timestamp)}
                      </div>
                      {h.remarks && (
                        <p className="text-slate-600 mt-1">{h.remarks}</p>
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
