const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const hoursFromNow = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString();

export const DEPARTMENTS = [
  { id: 1, name: "Water Supply", ward: "Ward 12", contact_number: "+919000001001" },
  { id: 2, name: "Sanitation", ward: "Ward 8", contact_number: "+919000001002" },
  { id: 3, name: "Roads", ward: "Ward 5", contact_number: "+919000001003" },
  { id: 4, name: "Streetlights", ward: "Ward 3", contact_number: "+919000001004" },
];

export const BANGALORE_AREAS = [
  "Koramangala",
  "Indiranagar",
  "Whitefield",
  "Jayanagar",
  "HSR Layout",
  "Malleshwaram",
  "Electronic City",
  "Marathahalli",
  "JP Nagar",
  "BTM Layout",
  "Yelahanka",
  "Hebbal",
];
export const WARDS = BANGALORE_AREAS;
export const CATEGORIES = ["Water Supply", "Sanitation", "Roads", "Streetlights"];
export const SEVERITIES = ["Low", "Medium", "High", "Critical"];
export const STATUSES = [
  "Open",
  "Department Informed",
  "In Progress",
  "Resolved - Pending Verification",
  "Completed",
  "Closed",
  "Verified",
  "Reopened",
  "Escalated",
];

export const mockComplaints = [
  {
    id: "JSA-2026-001",
    citizen_name: "Ramesh Kumar",
    phone: "+919876543210",
    language: "te",
    category: "Water Supply",
    description:
      "Drinking water pipe leaking near Ward 12 Main Road for 2 days. Road is flooded.",
    ward: "Ward 12",
    severity: "High",
    status: "In Progress",
    department_id: 1,
    department: DEPARTMENTS[0],
    duplicate_group_id: "INC-W12-WATER",
    sla_deadline: hoursFromNow(10),
    escalation_level: 0,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(14),
    status_history: [
      {
        id: 101,
        complaint_id: "JSA-2026-001",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI inbound voice call (Telugu).",
        timestamp: hoursAgo(14),
      },
      {
        id: 102,
        complaint_id: "JSA-2026-001",
        old_status: "Open",
        new_status: "In Progress",
        remarks: "Assigned to Water Supply field team.",
        timestamp: hoursAgo(12),
      },
    ],
    call_logs: [
      {
        id: 201,
        execution_id: "seed-exec-001",
        complaint_id: "JSA-2026-001",
        direction: "inbound",
        language: "te",
        transcript:
          "Agent: Hello! Welcome to JanSahayak AI. How can I help you today?\nCustomer: A drinking water pipe has been leaking on Ward 12 Main Road for two days. The road is completely flooded.\nAgent: Your complaint has been registered and routed to Water Supply. Your Complaint ID is JSA-2026-001.",
        recording_url: null,
        outcome: "registered",
        created_at: hoursAgo(14),
      },
    ],
  },
  {
    id: "JSA-2026-002",
    citizen_name: "Lakshmi Devi",
    phone: "+919876543211",
    language: "te",
    category: "Water Supply",
    description:
      "Major water pipeline leakage flooding the junction opposite Gandhi Park in Ward 12.",
    ward: "Ward 12",
    severity: "High",
    status: "Open",
    department_id: 1,
    department: DEPARTMENTS[0],
    duplicate_group_id: "INC-W12-WATER",
    sla_deadline: hoursFromNow(18),
    escalation_level: 0,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(6),
    status_history: [
      {
        id: 103,
        complaint_id: "JSA-2026-002",
        old_status: null,
        new_status: "Open",
        remarks: "Auto-linked to existing incident INC-W12-WATER.",
        timestamp: hoursAgo(6),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-003",
    citizen_name: "Priya Sharma",
    phone: "+919876543212",
    language: "hi",
    category: "Sanitation",
    description: "Overflowing garbage bin near Ward 8 market entrance causing foul smell.",
    ward: "Ward 8",
    severity: "Medium",
    status: "Open",
    department_id: 2,
    department: DEPARTMENTS[1],
    duplicate_group_id: "INC-W08-SANITATION",
    sla_deadline: hoursFromNow(36),
    escalation_level: 0,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(12),
    status_history: [
      {
        id: 104,
        complaint_id: "JSA-2026-003",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(12),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-004",
    citizen_name: "Suresh Nair",
    phone: "+919876543213",
    language: "en",
    category: "Roads",
    description: "Deep pothole near Ward 5 bus stop caused two bike skids this morning.",
    ward: "Ward 5",
    severity: "Critical",
    status: "Escalated",
    department_id: 3,
    department: DEPARTMENTS[2],
    duplicate_group_id: null,
    sla_deadline: hoursAgo(3),
    escalation_level: 1,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(27),
    status_history: [
      {
        id: 105,
        complaint_id: "JSA-2026-004",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(27),
      },
      {
        id: 106,
        complaint_id: "JSA-2026-004",
        old_status: "Open",
        new_status: "Escalated",
        remarks: "SLA breached by 3 hours. Escalated to Senior Roads Engineer.",
        timestamp: hoursAgo(3),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-005",
    citizen_name: "Karthik Reddy",
    phone: "+919876543214",
    language: "ta",
    category: "Streetlights",
    description: "Three streetlights non-functional on Temple Street in Ward 3.",
    ward: "Ward 3",
    severity: "Low",
    status: "Verified",
    department_id: 4,
    department: DEPARTMENTS[3],
    duplicate_group_id: null,
    sla_deadline: hoursFromNow(40),
    escalation_level: 0,
    citizen_verified: true,
    rating: 5,
    resolution_feedback: "Lights are working properly now. Thank you.",
    created_at: hoursAgo(48),
    status_history: [
      {
        id: 107,
        complaint_id: "JSA-2026-005",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(48),
      },
      {
        id: 108,
        complaint_id: "JSA-2026-005",
        old_status: "Open",
        new_status: "Resolved - Pending Verification",
        remarks: "Bulb replacement completed by crew.",
        timestamp: hoursAgo(30),
      },
      {
        id: 109,
        complaint_id: "JSA-2026-005",
        old_status: "Resolved - Pending Verification",
        new_status: "Verified",
        remarks: "Citizen confirmed fix via outbound AI verification call.",
        timestamp: hoursAgo(26),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-006",
    citizen_name: "Anita Verma",
    phone: "+919876543215",
    language: "hi",
    category: "Sanitation",
    description: "Drainage blockage behind Ward 8 community hall overflowing after rain.",
    ward: "Ward 8",
    severity: "High",
    status: "Resolved - Pending Verification",
    department_id: 2,
    department: DEPARTMENTS[1],
    duplicate_group_id: "INC-W08-SANITATION",
    sla_deadline: hoursFromNow(6),
    escalation_level: 0,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(20),
    status_history: [
      {
        id: 110,
        complaint_id: "JSA-2026-006",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(20),
      },
      {
        id: 111,
        complaint_id: "JSA-2026-006",
        old_status: "Open",
        new_status: "Resolved - Pending Verification",
        remarks: "Sanitation team cleared drain. Awaiting citizen confirmation.",
        timestamp: hoursAgo(2),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-007",
    citizen_name: "Arjun Rao",
    phone: "+919876543216",
    language: "en",
    category: "Water Supply",
    description: "Low drinking water pressure in Ward 3 residential blocks since yesterday.",
    ward: "Ward 3",
    severity: "Medium",
    status: "In Progress",
    department_id: 1,
    department: DEPARTMENTS[0],
    duplicate_group_id: null,
    sla_deadline: hoursFromNow(30),
    escalation_level: 0,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(18),
    status_history: [
      {
        id: 112,
        complaint_id: "JSA-2026-007",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(18),
      },
      {
        id: 113,
        complaint_id: "JSA-2026-007",
        old_status: "Open",
        new_status: "In Progress",
        remarks: "Valve inspection scheduled.",
        timestamp: hoursAgo(15),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-008",
    citizen_name: "Meena Kumari",
    phone: "+919876543217",
    language: "hi",
    category: "Roads",
    description: "Broken sidewalk tiles near Ward 12 primary school creating tripping hazard.",
    ward: "Ward 12",
    severity: "Medium",
    status: "Open",
    department_id: 3,
    department: DEPARTMENTS[2],
    duplicate_group_id: null,
    sla_deadline: hoursFromNow(44),
    escalation_level: 0,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(4),
    status_history: [
      {
        id: 114,
        complaint_id: "JSA-2026-008",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(4),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-009",
    citizen_name: "Vikram Patel",
    phone: "+919876543218",
    language: "en",
    category: "Streetlights",
    description: "Flickering lamp post near Ward 5 park gate.",
    ward: "Ward 5",
    severity: "Low",
    status: "Verified",
    department_id: 4,
    department: DEPARTMENTS[3],
    duplicate_group_id: null,
    sla_deadline: hoursFromNow(24),
    escalation_level: 0,
    citizen_verified: true,
    rating: 4,
    resolution_feedback: "Fixed within a day.",
    created_at: hoursAgo(72),
    status_history: [
      {
        id: 115,
        complaint_id: "JSA-2026-009",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(72),
      },
      {
        id: 116,
        complaint_id: "JSA-2026-009",
        old_status: "Open",
        new_status: "Verified",
        remarks: "Fixed within a day. Confirmed by citizen.",
        timestamp: hoursAgo(50),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-010",
    citizen_name: "Deepa Krishnan",
    phone: "+919876543219",
    language: "ta",
    category: "Sanitation",
    description: "Missed garbage collection for 3 consecutive days in Ward 5 Lane 4.",
    ward: "Ward 5",
    severity: "Medium",
    status: "Reopened",
    department_id: 2,
    department: DEPARTMENTS[1],
    duplicate_group_id: null,
    sla_deadline: hoursAgo(1),
    escalation_level: 1,
    citizen_verified: false,
    rating: 1,
    resolution_feedback:
      "Citizen reported garbage still not collected during outbound verification.",
    created_at: hoursAgo(52),
    status_history: [
      {
        id: 117,
        complaint_id: "JSA-2026-010",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(52),
      },
      {
        id: 118,
        complaint_id: "JSA-2026-010",
        old_status: "Resolved - Pending Verification",
        new_status: "Reopened",
        remarks: "Citizen reported garbage still not collected during outbound verification.",
        timestamp: hoursAgo(5),
      },
    ],
    call_logs: [
      {
        id: 202,
        execution_id: "seed-exec-010",
        complaint_id: "JSA-2026-010",
        direction: "outbound",
        language: "ta",
        transcript:
          "Agent: Hello Deepa, has your garbage collection complaint JSA-2026-010 in Ward 5 been resolved?\nCustomer: No, the garbage still has not been collected.\nAgent: I apologize. I am reopening your complaint and escalating it to the senior officer immediately.",
        recording_url: null,
        outcome: "reopened",
        created_at: hoursAgo(5),
      },
    ],
  },
  {
    id: "JSA-2026-011",
    citizen_name: "Farhan Ali",
    phone: "+919876543220",
    language: "hi",
    category: "Roads",
    description: "Uncovered manhole near Ward 8 railway crossing. Urgent safety hazard.",
    ward: "Ward 8",
    severity: "Critical",
    status: "In Progress",
    department_id: 3,
    department: DEPARTMENTS[2],
    duplicate_group_id: null,
    sla_deadline: hoursFromNow(2),
    escalation_level: 1,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(4),
    status_history: [
      {
        id: 119,
        complaint_id: "JSA-2026-011",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered with Critical severity.",
        timestamp: hoursAgo(4),
      },
      {
        id: 120,
        complaint_id: "JSA-2026-011",
        old_status: "Open",
        new_status: "In Progress",
        remarks: "Emergency crew dispatched with safety barricades.",
        timestamp: hoursAgo(3),
      },
    ],
    call_logs: [],
  },
  {
    id: "JSA-2026-012",
    citizen_name: "Savitri Bai",
    phone: "+919876543221",
    language: "te",
    category: "Streetlights",
    description: "Streetlight outage across entire Ward 12 cross road since last night.",
    ward: "Ward 12",
    severity: "High",
    status: "Open",
    department_id: 4,
    department: DEPARTMENTS[3],
    duplicate_group_id: null,
    sla_deadline: hoursFromNow(16),
    escalation_level: 0,
    citizen_verified: false,
    resolution_feedback: null,
    created_at: hoursAgo(8),
    status_history: [
      {
        id: 121,
        complaint_id: "JSA-2026-012",
        old_status: null,
        new_status: "Open",
        remarks: "Complaint registered via JanSahayak AI.",
        timestamp: hoursAgo(8),
      },
    ],
    call_logs: [],
  },
];

export function computeSummaryFromComplaints(list) {
  const byCategory = {};
  const byWard = {};
  const duplicateGroups = {};
  let resolved = 0;
  let highPriority = 0;
  let slaBreached = 0;

  for (const c of list) {
    byCategory[c.category] = (byCategory[c.category] || 0) + 1;
    byWard[c.ward] = (byWard[c.ward] || 0) + 1;
    if (c.status === "Verified") resolved += 1;
    if (
      (c.severity === "High" || c.severity === "Critical") &&
      c.status !== "Verified"
    ) {
      highPriority += 1;
    }
    if (
      c.status !== "Verified" &&
      c.sla_deadline &&
      new Date(c.sla_deadline).getTime() < Date.now()
    ) {
      slaBreached += 1;
    }
    if (c.duplicate_group_id) {
      duplicateGroups[c.duplicate_group_id] = duplicateGroups[c.duplicate_group_id] || [];
      duplicateGroups[c.duplicate_group_id].push(c);
    }
  }

  const aiInsights = [];
  for (const [groupId, items] of Object.entries(duplicateGroups)) {
    if (items.length >= 2) {
      aiInsights.push(
        `${items.length} ${items[0].category} complaints in ${items[0].ward} are linked to incident ${groupId}.`
      );
    }
  }
  if (slaBreached > 0) {
    aiInsights.push(
      `${slaBreached} active complaint${slaBreached > 1 ? "s have" : " has"} breached SLA deadline and require escalation.`
    );
  }
  const reopenedCount = list.filter((c) => c.status === "Reopened").length;
  if (reopenedCount > 0) {
    aiInsights.push(
      `${reopenedCount} complaint${reopenedCount > 1 ? "s were" : " was"} reopened after citizen verification calls.`
    );
  }
  const topWard = Object.entries(byWard).sort((a, b) => b[1] - a[1])[0];
  if (topWard) {
    aiInsights.push(
      `${topWard[0]} has the highest complaint volume (${topWard[1]} tickets) — consider prioritizing field dispatch.`
    );
  }

  return {
    total: list.length,
    resolved,
    pending: list.length - resolved,
    high_priority: highPriority,
    by_category: byCategory,
    by_ward: byWard,
    ai_insights: aiInsights,
  };
}

export const mockSummary = computeSummaryFromComplaints(mockComplaints);
