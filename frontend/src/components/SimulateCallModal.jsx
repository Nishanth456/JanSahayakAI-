import { useState } from "react";
import {
  CheckCircle2,
  Layers,
  Loader2,
  Mic,
  PhoneCall,
  X,
} from "lucide-react";
import { simulateCall } from "../api/client";
import { WARDS } from "../api/mockData";
import { LANGUAGE_META } from "../utils/formatters";

const PRESETS = [
  {
    label: "Telugu · Ward 12 Water Leak",
    language: "te",
    ward: "Ward 12",
    citizen_name: "Ravi Teja",
    phone: "+919876543299",
    description:
      "A drinking water pipe has been leaking near Ward 12 Main Road for 2 days. The entire road is flooded.",
  },
  {
    label: "Hindi · Ward 8 Garbage Overflow",
    language: "hi",
    ward: "Ward 8",
    citizen_name: "Sunita Devi",
    phone: "+919876543288",
    description:
      "Garbage has been overflowing near the Ward 8 market entrance for days and causing a foul smell.",
  },
  {
    label: "English · Ward 5 Pothole Hazard",
    language: "en",
    ward: "Ward 5",
    citizen_name: "Ajay Menon",
    phone: "+919876543277",
    description:
      "Dangerous open manhole and deep pothole near Ward 5 school gate causing accidents.",
  },
];

export default function SimulateCallModal({
  isOpen,
  initialLanguage = "te",
  onClose,
  onCreated,
  onOpenComplaint,
}) {
  const [language, setLanguage] = useState(initialLanguage);
  const [ward, setWard] = useState("Ward 12");
  const [citizenName, setCitizenName] = useState("Ravi Teja");
  const [phone, setPhone] = useState("+919876543299");
  const [description, setDescription] = useState(PRESETS[0].description);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  function applyPreset(preset) {
    setLanguage(preset.language);
    setWard(preset.ward);
    setCitizenName(preset.citizen_name);
    setPhone(preset.phone);
    setDescription(preset.description);
    setResult(null);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await simulateCall({
        language,
        ward,
        citizen_name: citizenName,
        phone,
        description,
      });
      setResult(res);
      await onCreated?.(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setResult(null);
    setError("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
        onClick={handleResetAndClose}
      />
      <div className="relative w-full max-w-lg hud-tile rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-emerald-400/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold leading-tight text-white">
                Simulate Voice Call
              </h2>
              <p className="text-[11px] text-slate-300">
                Demo safety net · Runs exact registration &amp; duplicate pipeline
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

        <div className="p-6 space-y-4">
          {result ? (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                  Simulated Inbound Call Complete
                </div>
                <div className="text-2xl font-mono font-bold text-white mt-1">
                  {result.complaint_id}
                </div>
                <p className="text-sm text-slate-300 mt-1">
                  Routed to <strong className="text-white">{result.department}</strong> · Severity:{" "}
                  <strong className="text-white">{result.severity}</strong>
                </p>
              </div>

              {result.duplicate_group_id && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 text-xs font-semibold">
                  <Layers className="w-4 h-4" />
                  Duplicate detected! Linked to {result.duplicate_group_id}
                  {result.duplicate_count > 0
                    ? ` (${result.duplicate_count} similar open ticket${result.duplicate_count > 1 ? "s" : ""})`
                    : ""}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={() => {
                    const id = result.complaint_id;
                    handleResetAndClose();
                    onOpenComplaint?.(id);
                  }}
                  className="btn-luminous flex-1 px-4 py-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 text-sm font-bold transition cursor-pointer"
                >
                  Open Complaint Drawer
                </button>
                <button
                  onClick={() => setResult(null)}
                  className="px-4 py-2.5 rounded-full border border-white/15 hover:bg-white/10 text-slate-200 text-sm font-medium transition cursor-pointer"
                >
                  Simulate Another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Quick Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Demo Script Presets
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className="px-3 py-1 rounded-full bg-white/5 hover:bg-cyan-500/15 hover:text-cyan-200 hover:border-cyan-400/35 border border-white/15 text-xs font-medium text-slate-200 transition cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                  >
                    {Object.entries(LANGUAGE_META).map(([code, m]) => (
                      <option key={code} value={code}>
                        {m.native} ({code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Ward
                  </label>
                  <select
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                  >
                    {WARDS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Citizen Name
                  </label>
                  <input
                    type="text"
                    value={citizenName}
                    onChange={(e) => setCitizenName(e.target.value)}
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2 rounded-full bg-black/35 border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Spoken Complaint Transcript
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-black/35 border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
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
                className="btn-luminous w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                {submitting ? "Processing Call..." : "Run Simulated Inbound Call"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
