export const LANGUAGE_META = {
  en: { label: "English", native: "English", flag: "EN" },
  hi: { label: "Hindi", native: "Hindi", flag: "HI" },
  te: { label: "Telugu", native: "Telugu", flag: "TE" },
  ta: { label: "Tamil", native: "Tamil", flag: "TA" },
  kn: { label: "Kannada", native: "Kannada", flag: "KN" },
};

export const STATUS_STYLES = {
  Open: "bg-sky-50 text-sky-700 border-sky-200",
  "In Progress": "bg-amber-50 text-amber-700 border-amber-200",
  "Resolved - Pending Verification": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Reopened: "bg-rose-50 text-rose-700 border-rose-200",
  Escalated: "bg-red-50 text-red-700 border-red-200",
};

export const SEVERITY_STYLES = {
  Low: "bg-slate-100 text-slate-700 border-slate-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  High: "bg-orange-50 text-orange-700 border-orange-200",
  Critical: "bg-red-100 text-red-800 border-red-300",
};

export const CATEGORY_COLORS = {
  "Water Supply": "bg-blue-500",
  Sanitation: "bg-emerald-500",
  Roads: "bg-amber-500",
  Streetlights: "bg-violet-500",
};

export const CATEGORY_BADGE_STYLES = {
  "Water Supply": "bg-blue-50 text-blue-700 border-blue-200",
  Sanitation: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Roads: "bg-amber-50 text-amber-700 border-amber-200",
  Streetlights: "bg-violet-50 text-violet-700 border-violet-200",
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
  if (status === "Verified") {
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
