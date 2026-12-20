import {
  DEPARTMENTS,
  computeSummaryFromComplaints,
  mockComplaints,
} from "./mockData";

export const BASE_URL =
  import.meta.env.VITE_API_URL || "https://jansahayak-ai-backend.onrender.com/api";

// Toggle to `false` at Checkpoint 1 (T+1:30) once Person 1's live endpoints are merged.
export const USE_MOCK = false;

// Stateful in-memory clone for interactive mock mode demos
let mockStore = structuredClone(mockComplaints);
let nextMockSeq = mockStore.length + 1;
let nextHistoryId = 500;
let nextCallLogId = 800;

function inferCategory(text = "") {
  const t = text.toLowerCase();
  if (/(water|pipe|leak|tap|drinking|నీరు|నీటి|తాగునీటి|पानी|पाइप|लीक|ನೀರು|ಪೈಪ್|ಸೋರಿಕೆ)/.test(t)) {
    return "Water Supply";
  }
  if (/(garbage|trash|drain|sewer|waste|smell|sanitation|చెత్త|कचरा|नाली|குப்பை|ಕಸ|ಚರಂಡಿ)/.test(t)) {
    return "Sanitation";
  }
  if (/(road|pothole|manhole|sidewalk|footpath|accident|రోడ్డు|सड़क|गड्ढा|ರಸ್ತೆ|ಗುಂಡಿ)/.test(t)) {
    return "Roads";
  }
  if (/(light|lamp|dark|street\s*light|electricity|లైట్|बत्ती|விளக்கு|ದೀಪ|ಬೀದಿ)/.test(t)) {
    return "Streetlights";
  }
  return "Water Supply";
}

function inferSeverity(text = "") {
  const t = text.toLowerCase();
  if (/(manhole|accident|skid|hospital|emergency|danger|flooded|burst)/.test(t)) {
    return "Critical";
  }
  if (/(leak|flood|2 days|two days|outage|overflow|blocked|school|urgent|లీక్|నిండి|రెండు)/.test(t)) {
    return "High";
  }
  if (/(flicker|dim|low)/.test(t)) {
    return "Low";
  }
  return "Medium";
}

function getDeptByCategory(category) {
  return DEPARTMENTS.find((d) => d.name === category) || DEPARTMENTS[0];
}

function makeDuplicateGroupId(ward, category) {
  const wardNum = ward.replace(/[^0-9]/g, "").padStart(2, "0");
  const catSlug = category.split(" ")[0].toUpperCase();
  return `INC-W${wardNum}-${catSlug}`;
}

function slaHoursForSeverity(severity) {
  if (severity === "Critical") return 6;
  if (severity === "High") return 24;
  if (severity === "Medium") return 48;
  return 72;
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export async function getHealth() {
  if (USE_MOCK) {
    return { status: "ok", service: "jansahayak-ai-mock", mode: "mock" };
  }
  return request("/health");
}

export async function getPublicConfig() {
  if (USE_MOCK) {
    return {
      bolna_inbound_phone: null,
      web_call_enabled: false,
      outbound_call_enabled: false,
      supported_languages: ["en", "hi", "te", "ta", "kn"],
    };
  }
  return request("/public/config");
}

export async function getComplaints(filters = {}) {
  if (USE_MOCK) {
    return mockStore
      .filter((c) => {
        if (filters.status && c.status !== filters.status) return false;
        if (filters.category && c.category !== filters.category) return false;
        if (filters.ward && c.ward !== filters.ward) return false;
        if (filters.search) {
          const q = filters.search.toLowerCase();
          const hay = `${c.id} ${c.citizen_name} ${c.phone} ${c.description} ${c.ward} ${c.category} ${c.duplicate_group_id || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== "")
  );
  const qs = params.toString();
  return request(`/complaints${qs ? `?${qs}` : ""}`);
}

export async function trackComplaint(query) {
  const q = String(query || "").trim();
  if (!q) throw new Error("Please enter a Complaint ID or phone number.");

  const isPhone = !q.toUpperCase().startsWith("JSA-") && /\d{7,}/.test(q);
  if (USE_MOCK) {
    const match = mockStore.find((c) =>
      isPhone
        ? c.phone.replace(/\D/g, "").endsWith(q.replace(/\D/g, ""))
        : c.id.toUpperCase() === q.toUpperCase()
    );
    if (!match) {
      throw new Error(`No complaint found for "${q}".`);
    }
    return match;
  }

  const param = isPhone
    ? `phone=${encodeURIComponent(q)}`
    : `complaint_id=${encodeURIComponent(q.toUpperCase())}`;
  const data = await request(`/complaints/track?${param}`);
  return Array.isArray(data) ? data[0] : data;
}

export async function getComplaintById(id) {
  if (USE_MOCK) {
    return mockStore.find((c) => c.id === id) || null;
  }
  return request(`/complaints/${id}`);
}

export async function createComplaint(payload) {
  if (USE_MOCK) {
    const category = payload.category || inferCategory(payload.description);
    const severity = payload.severity || inferSeverity(payload.description);
    const dept = getDeptByCategory(category);
    const existing = mockStore.filter(
      (c) =>
        c.ward === payload.ward &&
        c.category === category &&
        c.status !== "Verified"
    );
    const duplicateGroupId =
      existing.length > 0
        ? existing[0].duplicate_group_id || makeDuplicateGroupId(payload.ward, category)
        : null;

    if (duplicateGroupId && existing.length > 0 && !existing[0].duplicate_group_id) {
      existing[0].duplicate_group_id = duplicateGroupId;
    }

    const id = `JSA-2026-${String(nextMockSeq++).padStart(3, "0")}`;
    const now = new Date().toISOString();
    const record = {
      id,
      citizen_name: payload.citizen_name || "Anonymous Citizen",
      phone: payload.phone || "+919876500000",
      language: payload.language || "en",
      category,
      description: payload.description,
      ward: payload.ward || "Ward 12",
      severity,
      status: "Open",
      department_id: dept.id,
      department: dept,
      duplicate_group_id: duplicateGroupId,
      sla_deadline: new Date(
        Date.now() + slaHoursForSeverity(severity) * 3600 * 1000
      ).toISOString(),
      escalation_level: 0,
      citizen_verified: false,
      rating: null,
      resolution_feedback: null,
      created_at: now,
      status_history: [
        {
          id: nextHistoryId++,
          complaint_id: id,
          old_status: null,
          new_status: "Open",
          remarks: duplicateGroupId
            ? `Registered via JanSahayak AI. Linked to incident ${duplicateGroupId} (${existing.length} similar open report${existing.length > 1 ? "s" : ""}).`
            : "Complaint registered via JanSahayak AI.",
          timestamp: now,
        },
      ],
      call_logs: [],
    };
    mockStore = [record, ...mockStore];
    return record;
  }
  return request("/complaints", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateComplaintStatus(id, payload) {
  if (USE_MOCK) {
    const target = mockStore.find((c) => c.id === id);
    if (!target) throw new Error(`Complaint ${id} not found`);
    const now = new Date().toISOString();
    const oldStatus = target.status;

    if (payload.status) {
      target.status =
        payload.status === "Resolved"
          ? "Resolved - Pending Verification"
          : payload.status;
    }
    if (payload.severity) target.severity = payload.severity;
    if (payload.department_id) {
      const dept = DEPARTMENTS.find((d) => d.id === Number(payload.department_id));
      if (dept) {
        target.department_id = dept.id;
        target.department = dept;
      }
    }
    if (target.status === "Verified") {
      target.citizen_verified = true;
    } else if (target.status === "Reopened") {
      target.citizen_verified = false;
      target.escalation_level = (target.escalation_level || 0) + 1;
    } else if (target.status === "Escalated") {
      target.escalation_level = Math.max(1, (target.escalation_level || 0) + 1);
    }

    target.status_history = [
      ...(target.status_history || []),
      {
        id: nextHistoryId++,
        complaint_id: id,
        old_status: oldStatus,
        new_status: target.status,
        remarks:
          payload.remarks ||
          (payload.status === "Resolved"
            ? "Marked resolved. Citizen callback auto-triggered (mock mode)."
            : `Status updated to ${target.status}.`),
        timestamp: now,
      },
    ];
    return target;
  }
  return request(`/complaints/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function submitComplaintFeedback(id, { is_fixed, rating, feedback }) {
  if (USE_MOCK) {
    const target = mockStore.find((c) => c.id === id);
    if (!target) throw new Error(`Complaint ${id} not found`);
    const now = new Date().toISOString();
    const oldStatus = target.status;

    target.status = is_fixed ? "Verified" : "Reopened";
    target.citizen_verified = Boolean(is_fixed);
    target.rating = rating ?? target.rating;
    target.resolution_feedback =
      feedback ||
      (is_fixed
        ? "Citizen confirmed resolution via web portal."
        : "Citizen reported the issue is still pending via web portal.");
    if (!is_fixed) {
      target.escalation_level = (target.escalation_level || 0) + 1;
    }
    target.status_history = [
      ...(target.status_history || []),
      {
        id: nextHistoryId++,
        complaint_id: id,
        old_status: oldStatus,
        new_status: target.status,
        remarks: `${target.resolution_feedback}${rating ? ` (Rating: ${rating}/5)` : ""}`,
        timestamp: now,
      },
    ];
    return target;
  }
  return request(`/complaints/${id}/feedback`, {
    method: "POST",
    body: JSON.stringify({ is_fixed, rating, feedback }),
  });
}

export async function triggerVerificationCall(id, payload = {}) {
  if (USE_MOCK) {
    const target = mockStore.find((c) => c.id === id);
    if (!target) throw new Error(`Complaint ${id} not found`);
    const now = new Date().toISOString();
    const oldStatus = target.status;

    target.status = "Resolved - Pending Verification";
    target.status_history = [
      ...(target.status_history || []),
      {
        id: nextHistoryId++,
        complaint_id: id,
        old_status: oldStatus,
        new_status: "Resolved - Pending Verification",
        remarks:
          payload.remarks ||
          "Admin marked resolved. Outbound AI verification call queued (mock mode).",
        timestamp: now,
      },
    ];
    return { status: "mock_triggered", complaint_id: id, complaint: target };
  }
  return request(`/complaints/${id}/verify-call`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAnalyticsSummary() {
  if (USE_MOCK) {
    return computeSummaryFromComplaints(mockStore);
  }
  return request("/analytics/summary");
}

export async function createWebCallSession(userData = {}) {
  if (USE_MOCK) {
    return {
      mode: "mock",
      message:
        "Mock mode is active. Switch USE_MOCK = false after merging backend Bolna endpoints, or use Simulate Voice Call / Register Form.",
      user_data: userData,
    };
  }
  return request("/bolna/web-call-session", {
    method: "POST",
    body: JSON.stringify({ user_data: userData }),
  });
}

export async function simulateCall(payload) {
  if (USE_MOCK) {
    if (payload.mode === "outbound_verify" && payload.complaint_id) {
      const target = mockStore.find((c) => c.id === payload.complaint_id);
      if (!target) throw new Error(`Complaint ${payload.complaint_id} not found`);
      const now = new Date().toISOString();
      const oldStatus = target.status;
      const isFixed = Boolean(payload.is_fixed);

      target.status = isFixed ? "Verified" : "Reopened";
      target.citizen_verified = isFixed;
      target.rating = payload.rating ?? (isFixed ? 5 : 1);
      target.resolution_feedback =
        payload.feedback ||
        (isFixed
          ? "Citizen confirmed the issue is completely fixed."
          : "Issue is still not fixed.");
      if (!isFixed) {
        target.escalation_level = (target.escalation_level || 0) + 1;
      }

      target.status_history = [
        ...(target.status_history || []),
        {
          id: nextHistoryId++,
          complaint_id: target.id,
          old_status: oldStatus,
          new_status: target.status,
          remarks: `Simulated outbound verification: ${target.resolution_feedback}${target.rating ? ` (${target.rating}/5)` : ""}`,
          timestamp: now,
        },
      ];
      target.call_logs = [
        {
          id: nextCallLogId++,
          execution_id: `sim-verify-${Date.now()}`,
          complaint_id: target.id,
          direction: "outbound",
          language: target.language,
          transcript: isFixed
            ? `Agent: Hello ${target.citizen_name}, has your ${target.category} complaint ${target.id} in ${target.ward} been resolved?\nCustomer: Yes, it is completely fixed now. Rating: ${target.rating}/5. ${target.resolution_feedback}\nAgent: Thank you for confirming. Marking ${target.id} as Verified.`
            : `Agent: Hello ${target.citizen_name}, has your ${target.category} complaint ${target.id} in ${target.ward} been resolved?\nCustomer: No, it is still pending. ${target.resolution_feedback}\nAgent: I apologize. I am reopening ${target.id} and escalating it to the senior officer immediately.`,
          recording_url: null,
          outcome: isFixed ? "verified" : "reopened",
          created_at: now,
        },
        ...(target.call_logs || []),
      ];

      return {
        status: isFixed ? "verified" : "reopened",
        complaint_id: target.id,
        rating: target.rating,
        complaint: target,
      };
    }

    const record = await createComplaint({
      citizen_name: payload.citizen_name || "Ravi Teja",
      phone: payload.phone || "+919876543299",
      language: payload.language || "en",
      ward: payload.ward || "Ward 12",
      description:
        payload.description ||
        "Drinking water pipe leaking near Ward 12 Main Road for 2 days. Road is flooded.",
      category: payload.category || undefined,
      severity: payload.severity || undefined,
    });

    const transcript =
      payload.transcript ||
      `Agent: Hello! Welcome to JanSahayak AI. How can I help you today?\nCustomer: ${record.description}\nAgent: Thank you. Your complaint has been routed to ${record.department.name}. Your Complaint ID is ${record.id}.`;

    const now = new Date().toISOString();
    record.call_logs = [
      {
        id: nextCallLogId++,
        execution_id: `sim-inbound-${Date.now()}`,
        complaint_id: record.id,
        direction: "inbound",
        language: record.language,
        transcript,
        recording_url: null,
        outcome: "registered",
        created_at: now,
      },
    ];

    const duplicateCount = record.duplicate_group_id
      ? mockStore.filter((c) => c.duplicate_group_id === record.duplicate_group_id)
          .length - 1
      : 0;

    return {
      complaint_id: record.id,
      department: record.department.name,
      severity: record.severity,
      category: record.category,
      duplicate_group_id: record.duplicate_group_id,
      duplicate_count: Math.max(0, duplicateCount),
      complaint: record,
    };
  }
  return request("/demo/simulate-call", {
    method: "POST",
    body: JSON.stringify({ mode: "inbound", ...payload }),
  });
}

export async function requestAgentCall({
  phone,
  citizen_name = "Anonymous Citizen",
  language = "en",
}) {
  if (USE_MOCK) {
    return {
      ok: true,
      mode: "mock",
      target_phone: phone,
      message: `Mock mode: would call ${phone} via JanSahayak AI.`,
    };
  }
  return request("/bolna/request-call", {
    method: "POST",
    body: JSON.stringify({ phone, citizen_name, language }),
  });
}

export async function dispatchDepartmentCall(id, callPurpose = "department_dispatch") {
  if (USE_MOCK) {
    return { dispatched: true, complaint_id: id, status: "Department Informed" };
  }
  return request(`/complaints/${id}/dispatch-department?call_purpose=${encodeURIComponent(callPurpose)}`, {
    method: "POST",
  });
}

export async function runDailyCheckins(force = false) {
  if (USE_MOCK) {
    return { ok: true, checked_count: 0 };
  }
  return request(`/complaints/run-daily-checkins?force=${force ? "true" : "false"}`, {
    method: "POST",
  });
}
