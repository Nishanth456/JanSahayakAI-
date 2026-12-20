export const LANGUAGE_META = {
  en: { label: "English", native: "English", flag: "EN" },
  hi: { label: "Hindi", native: "Hindi", flag: "HI" },
  te: { label: "Telugu", native: "Telugu", flag: "TE" },
  ta: { label: "Tamil", native: "Tamil", flag: "TA" },
  kn: { label: "Kannada", native: "Kannada", flag: "KN" },
};

export const STATUS_STYLES = {
  Open: "bg-sky-500/15 text-sky-300 border-sky-400/30 shadow-[0_0_12px_rgba(56,189,248,0.15)]",
  "Department Informed":
    "bg-cyan-500/15 text-cyan-300 border-cyan-400/35 shadow-[0_0_12px_rgba(6,182,212,0.18)]",
  "In Progress":
    "bg-amber-500/15 text-amber-300 border-amber-400/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]",
  "Resolved - Pending Verification":
    "bg-indigo-500/20 text-indigo-300 border-indigo-400/35 shadow-[0_0_12px_rgba(129,140,248,0.18)]",
  Completed:
    "bg-emerald-500/20 text-emerald-200 border-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.22)]",
  Closed:
    "bg-teal-500/15 text-teal-300 border-teal-400/35 shadow-[0_0_12px_rgba(20,184,166,0.2)]",
  Verified:
    "bg-emerald-500/15 text-emerald-300 border-emerald-400/35 shadow-[0_0_12px_rgba(16,185,129,0.2)]",
  Reopened:
    "bg-rose-500/15 text-rose-300 border-rose-400/35 shadow-[0_0_12px_rgba(244,63,94,0.2)]",
  Escalated:
    "bg-red-500/20 text-red-300 border-red-400/40 shadow-[0_0_14px_rgba(239,68,68,0.25)]",
};

export const SEVERITY_STYLES = {
  Low: "bg-slate-500/15 text-slate-300 border-slate-400/25",
  Medium: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  High: "bg-orange-500/20 text-orange-300 border-orange-400/35",
  Critical:
    "bg-red-500/25 text-red-200 border-red-400/45 shadow-[0_0_14px_rgba(239,68,68,0.25)]",
};

export const CATEGORY_COLORS = {
  "Water Supply": "bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_10px_rgba(56,189,248,0.45)]",
  Sanitation: "bg-gradient-to-r from-emerald-400 to-teal-500 shadow-[0_0_10px_rgba(16,185,129,0.45)]",
  Roads: "bg-gradient-to-r from-amber-400 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.45)]",
  Streetlights: "bg-gradient-to-r from-violet-400 to-fuchsia-500 shadow-[0_0_10px_rgba(167,139,250,0.45)]",
};

export const CATEGORY_BADGE_STYLES = {
  "Water Supply": "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
  Sanitation: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  Roads: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  Streetlights: "bg-violet-500/15 text-violet-300 border-violet-400/30",
};

export function formatRelativeTime(iso) {
  if (!iso) return "—";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (Math.abs(mins) < 1) return "just now";
  if (mins >= 0) {
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 48) return `${hrs}h ago`;
    return `${Math.round(hrs / 24)}d ago`;
  }
  const absMins = Math.abs(mins);
  if (absMins < 60) return `in ${absMins}m`;
  const hrs = Math.round(absMins / 60);
  return `in ${hrs}h`;
}

export function formatTimestamp(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getSlaInfo(slaDeadline, status) {
  if (status === "Verified" || status === "Closed" || status === "Completed") {
    return { label: "Met", breached: false, urgent: false };
  }
  if (!slaDeadline) {
    return { label: "—", breached: false, urgent: false };
  }
  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  const hrs = Math.round(Math.abs(diffMs) / 3600000);
  const mins = Math.round(Math.abs(diffMs) / 60000);

  if (diffMs < 0) {
    return {
      label: hrs >= 1 ? `Breached ${hrs}h ago` : `Breached ${mins}m ago`,
      breached: true,
      urgent: true,
    };
  }
  if (diffMs < 4 * 3600 * 1000) {
    return {
      label: hrs >= 1 ? `${hrs}h left` : `${mins}m left`,
      breached: false,
      urgent: true,
    };
  }
  return {
    label: `${hrs}h left`,
    breached: false,
    urgent: false,
  };
}
