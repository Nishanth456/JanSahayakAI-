import { useState } from "react";
import { CheckCircle2, FileText, Layers, Loader2, X } from "lucide-react";
import { createComplaint } from "../api/client";
import { BANGALORE_AREAS } from "../api/mockData";
import { LANGUAGE_META } from "../utils/formatters";

export default function ComplaintFormModal({
  isOpen,
  initialLanguage = "en",
  onClose,
  onCreated,
  onOpenComplaint,
}) {
  const [citizenName, setCitizenName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState(initialLanguage);
  const [ward, setWard] = useState("Koramangala");
  const [area, setArea] = useState("");
  const [landmark, setLandmark] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const created = await createComplaint({
        citizen_name: citizenName.trim() || "Anonymous Citizen",
        phone: phone.trim(),
        language,
        ward,
        area: area.trim() || ward,
        landmark: landmark.trim() || undefined,
        description: description.trim(),
      });
      setResult(created);
      await onCreated?.(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setResult(null);
    setError("");
    setArea("");
    setLandmark("");
    setDescription("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
        onClick={handleResetAndClose}
      />
      <div className="relative w-full max-w-lg hud-tile rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        <div className="px-6 py-4 bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-cyan-400/20 border border-cyan-400/35 text-cyan-300 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold leading-tight text-white">
                Register Complaint
              </h2>
              <p className="text-[11px] text-slate-300">
                Submit directly via web form · Instant AI routing &amp; dedup
              </p>
            </div>
          </div>
          <button
            onClick={handleResetAndClose}
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {result ? (
            <div className="text-center space-y-4 py-2">
              <div className="mx-auto w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Complaint Registered
                </div>
                <div className="text-2xl font-mono font-bold text-white mt-1">
                  {result.id}
                </div>
                <p className="text-sm text-slate-300 mt-1">
                  Assigned to <strong className="text-white">{result.department?.name || result.category}</strong> ·
                  Severity: <strong className="text-white">{result.severity}</strong>
                </p>
              </div>

              {result.duplicate_group_id && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 text-xs font-semibold">
                  <Layers className="w-4 h-4" />
                  Possible duplicate detected! Linked to {result.duplicate_group_id}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={() => {
                    const id = result.id;
                    handleResetAndClose();
                    onOpenComplaint?.(id);
                  }}
                  className="btn-luminous flex-1 px-4 py-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 text-sm font-bold transition cursor-pointer"
                >
                  View Complaint Details
                </button>
                <button
                  onClick={() => {
                    setResult(null);
                    setDescription("");
                  }}
                  className="px-4 py-2.5 rounded-full border border-white/15 hover:bg-white/10 text-slate-200 text-sm font-medium transition cursor-pointer"
                >
                  Submit Another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={citizenName}
                    onChange={(e) => setCitizenName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                    required
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  >
                    {Object.entries(LANGUAGE_META).map(([code, m]) => (
                      <option key={code} value={code}>
                        {m.label} ({code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Bengaluru Area
                  </label>
                  <select
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  >
                    {BANGALORE_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Area / Street / Colony
                  </label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Gandhi Nagar Main Road"
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Nearby Landmark
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Opposite Govt School"
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Issue Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the civic issue, landmark, and how long it has persisted..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-black/35 border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
                  required
                />
              </div>

              {error && (
                <div className="text-xs text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-xl p-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-luminous w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "Submitting..." : "Submit Complaint"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
