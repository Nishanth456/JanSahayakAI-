import { mockComplaints, mockSummary } from "./mockData";

export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

// Toggle to `false` at Checkpoint 1 (T+1:30) once Person 1's live endpoints are merged.
export const USE_MOCK = true;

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
  return request("/health");
}

export async function getComplaints(filters = {}) {
  if (USE_MOCK) return mockComplaints;
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== "")
  );
  const qs = params.toString();
  return request(`/complaints${qs ? `?${qs}` : ""}`);
}

export async function getComplaintById(id) {
  if (USE_MOCK) {
    return mockComplaints.find((c) => c.id === id) || null;
  }
  return request(`/complaints/${id}`);
}

export async function createComplaint(payload) {
  if (USE_MOCK) {
    return { id: `JSA-2026-SIM`, ...payload, status: "Open", created_at: new Date().toISOString() };
  }
  return request("/complaints", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateComplaintStatus(id, payload) {
  if (USE_MOCK) {
    return { id, ...payload };
  }
  return request(`/complaints/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function triggerVerificationCall(id, payload = {}) {
  if (USE_MOCK) {
    return { status: "mock_triggered", complaint_id: id };
  }
  return request(`/complaints/${id}/verify-call`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAnalyticsSummary() {
  if (USE_MOCK) return mockSummary;
  return request("/analytics/summary");
}

export async function createWebCallSession(userData = {}) {
  return request("/bolna/web-call-session", {
    method: "POST",
    body: JSON.stringify({ user_data: userData }),
  });
}

export async function simulateCall(payload) {
  return request("/demo/simulate-call", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
