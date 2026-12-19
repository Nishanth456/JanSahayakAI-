# JanSahayak AI — Validated 3-Hour Implementation Plan (2 Builders)

This plan is validated against **Bolna.ai's actual platform capabilities** and scoped realistically for **2 builders in 3 hours (180 minutes)**:
- **Phase 0 (0:00 – 0:20):** Lean DB, FastAPI skeleton, Vite + React scaffold, and Bolna setup (on `main` before branching).
- **Phase 1–3 (0:20 – 3:00):** Strict zero-collision split — **Person 1** owns `backend/` + Bolna.ai, and **Person 2** owns `frontend/`.

> **3-Hour Feasibility Verdict:** ✅ **Achievable** if you stick to **2 Bolna agents**, **4 SQLite tables**, **rule-based fallback intelligence**, **5s polling** (no WebSockets), and **browser Web Call (`@bolna/web-call` or `<bolna-widget>`)** so telephony/KYC delays can't block the demo. Real phone calls work on top of the exact same agents whenever a number is provisioned.

---

## Key Improvisations vs. Original Plan

| Area | Original Plan | Updated (Validated & Faster) | Why |
| :--- | :--- | :--- | :--- |
| **Voice Transport** | Real inbound phone number required first | **Primary: `@bolna/web-call` / `<bolna-widget>`** (browser mic) + Optional real phone number | Avoids 30–60 min telephony/KYC risk; zero venue-signal issues |
| **Mid-Call Actions** | Post-call webhook only | **Bolna Custom Functions** (`POST /api/tools/register-complaint`, `GET /api/tools/complaint-status`) + post-call webhook | Agent reads out the real `JSA-2026-XXX` ID & warns about duplicates *live during the call* |
| **Webhook Format** | `execution.terminal` + `execution_id` | Filter **`status == "completed"`**; read `id`, `transcript`, `extracted_data`, `telephony_data` | Matches Bolna's actual webhook payload; prevents duplicate inserts on intermediate events |
| **Number of Agents** | 3 agents in `problemstatement.md` | **2 agents** (Agent 1: Inbound Register + Status Track; Agent 2: Outbound Verify/Follow-up) | Cuts setup & testing time by ~30% |
| **Database Schema** | 5–6 normalized tables | **4 lean tables** (`complaints`, `departments`, `status_history`, `call_logs`) | Inline `citizen_name`, `phone`, `language` on `complaints` to skip joins |
| **AI Intelligence** | OpenAI/Gemini call on every complaint | **Deterministic rule-based classifier + severity + duplicate matcher** (optional LLM) | <5ms latency (critical for mid-call tools), never fails on quota/Wi-Fi |
| **Map View** | Leaflet + OpenStreetMap required | **Ward Cluster Grid first**; Leaflet only as T+2:15 bonus | Prevents Vite/Leaflet CSS & tile-loading time sinks |
| **Demo Safety Net** | Optional fallback note | Built-in `POST /api/demo/simulate-call` + UI modal | Guarantees a live demo even if mic/network/API drops |

---

## Phase 0: Foundation Setup (0:00 – 0:20, on `main`)

### 1. Lean Database Schema (`backend/models.py` — SQLite + SQLAlchemy)
Keep **4 tables** in `backend/jansahayak.db`:
- `departments`: `id`, `name` (Water Supply, Sanitation, Roads, Streetlights), `ward`, `contact_number`
- `complaints`: `id` (`JSA-2026-001`), `citizen_name`, `phone`, `language` (`en` | `hi` | `te` | `ta`), `category`, `description`, `ward`, `severity` (`Low` | `Medium` | `High` | `Critical`), `status` (`Open` | `In Progress` | `Resolved - Pending Verification` | `Verified` | `Reopened` | `Escalated`), `department_id`, `duplicate_group_id` (nullable), `sla_deadline`, `escalation_level` (int, default 0), `citizen_verified` (bool, default False), `created_at`
- `status_history`: `id`, `complaint_id`, `old_status`, `new_status`, `remarks`, `timestamp`
- `call_logs`: `id`, `execution_id` (Bolna `id`, nullable for simulated calls), `complaint_id`, `direction` (`inbound` | `outbound`), `language`, `transcript` (text/JSON), `recording_url` (nullable), `outcome`, `created_at`

### 2. Backend & Frontend Skeletons
- `backend/database.py`: SQLAlchemy engine (`sqlite:///./jansahayak.db`), `SessionLocal`, `get_db()`.
- `backend/seed.py`: Seeds 4 departments and 12 realistic complaints across Wards 3, 5, 8, and 12 (including 2 existing Water Supply complaints in Ward 12 so duplicate detection triggers immediately during the demo).
- `backend/main.py`: Existing FastAPI app already has `CORSMiddleware(allow_origins=["*"])` and `GET /api/health`.
- `frontend/`: Scaffold with `npm create vite@latest . -- --template react`, install Tailwind CSS + `lucide-react`, add `frontend/src/api/client.js` pointing to `http://localhost:8000/api`.

### 3. Bolna.ai MCP & Tunnel Setup
Connect Bolna's hosted MCP server (`https://mcp.bolna.ai/api/mcp`) in your MCP client (Cursor, Windsurf, Zed, or Claude Code) to create/inspect agents with natural language:
```json
{
  "mcpServers": {
    "bolna": {
      "url": "https://mcp.bolna.ai/api/mcp",
      "headers": {
        "Authorization": "Bearer <BOLNA_API_KEY>"
      }
    }
  }
}
```
Start a public tunnel so Bolna Cloud can reach your local FastAPI backend:
```bash
ngrok http 8000
# Use https://<id>.ngrok-free.app for Bolna tool & webhook URLs
```

---

## Work Split: Person 1 vs Person 2 (Zero-Collision)

| Aspect | Person 1 (Backend + Bolna.ai) | Person 2 (Frontend + UI/UX + Demo) |
| :--- | :--- | :--- |
| **Directory / Branch** | `backend/` · `feat/backend-bolna` | `frontend/` · `feat/frontend-ui` |
| **Owns** | FastAPI, SQLite, Bolna agents/tools/webhooks, intelligence rules, web-call session proxy | Citizen Voice Portal, Admin Dashboard, Detail Drawer, Ward Cluster View |
| **Contract** | Exposes REST JSON + Webhooks on `:8000` | Consumes `:8000/api/*` (mocks until T+1:30) |

---

## Person 1: Backend & Bolna.ai (`backend/`)

### 1. Bolna Agent Configuration (2 Agents Only)
- **Language codes:** Use plain ISO codes (`"en"`, `"hi"`, `"te"`, `"ta"` — **not** `"hi-IN"` inside schema `language` fields).
- **Recommended Indian language stack:** Transcriber **Sarvam AI** (`saaras`), Synthesizer **Sarvam** (`bulbul`), LLM `gpt-4o-mini` / `gpt-4o` (fast response for live voice).
- **Agent 1 — Inbound Registration & Status Tracker:**
  - Collects issue `description`, `ward`, `citizen_name`, and `language` (or accepts a `complaint_id` for status checks).
  - **Custom Function 1 (`register_complaint`):** OpenAI-format tool calling `POST https://<ngrok-url>/api/tools/register-complaint` mid-call. Returns `{ "complaint_id": "JSA-2026-013", "department": "Water Supply", "severity": "High", "duplicate_count": 2 }` so the agent reads it back *live*!
  - **Custom Function 2 (`check_complaint_status`):** Calls `GET https://<ngrok-url>/api/tools/complaint-status?complaint_id=...` mid-call.
  - **Webhook URL:** `https://<ngrok-url>/api/webhooks/bolna` (post-call transcript, recording URL, duration).
- **Agent 2 — Outbound Resolution Verification & Follow-up:**
  - Triggered via `POST https://api.bolna.ai/call` with `agent_id`, `recipient_phone_number`, and `user_data` (`complaint_id`, `citizen_name`, `issue`, `ward`, `call_purpose`).
  - **Extractions tab:** Configure `is_fixed` (`boolean`) and `feedback` (`string`).
  - **Webhook URL:** `https://<ngrok-url>/api/webhooks/bolna-outbound`.

### 2. Core FastAPI Endpoints
- **REST API (Frontend):**
  - `GET /api/health` → `{"status": "ok"}`
  - `GET /api/complaints` → Filter by `?status=`, `?category=`, `?ward=`, `?search=`
  - `GET /api/complaints/{id}` → Full complaint + `status_history` + `call_logs`
  - `POST /api/complaints` → Manual creation (runs intelligence + duplicate check + routing)
  - `PATCH /api/complaints/{id}/status` → Admin update (`status`, `severity`, `department_id`, `remarks`)
  - `POST /api/complaints/{id}/verify-call` → Marks `Resolved - Pending Verification` and triggers Bolna outbound call (`POST https://api.bolna.ai/call`)
  - `GET /api/analytics/summary` → `total`, `resolved`, `pending`, `high_priority`, `by_category`, `by_ward`, `ai_insights`
- **Browser Web-Call Proxy (Keeps `BOLNA_API_KEY` server-side):**
  - `POST /api/bolna/web-call-session` → Calls `https://api.bolna.ai/web-call/session` with `BOLNA_API_KEY` and returns the ephemeral session token for `@bolna/web-call`.
- **Bolna Mid-Call Tool Endpoints (<2s latency):**
  - `POST /api/tools/register-complaint` → Runs rule-based classification, severity scoring, duplicate check (same `ward` + `category` within 48h), routes department, sets SLA, saves to SQLite, returns ID + duplicate warning.
  - `GET /api/tools/complaint-status` → Looks up by `complaint_id` or `phone` and returns concise spoken summary.
- **Bolna Webhooks (Actual Payload Structure):**
  - `POST /api/webhooks/bolna`:
    - **Must ignore intermediate states** (`queued`, `initiated`, `ringing`, `in-progress`). Only process when `payload.get("status") == "completed"`.
    - Read `execution_id = payload.get("id")`, `transcript = payload.get("transcript")`, `extracted_data = payload.get("extracted_data") or {}`, `telephony = payload.get("telephony_data") or {}`, `recording_url = telephony.get("recording_url")`, `phone = telephony.get("from_number") or telephony.get("to_number")`.
    - If a complaint was already created mid-call via tool, attach `call_logs` (`transcript`, `recording_url`, `execution_id`). Otherwise create the complaint from `extracted_data`.
  - `POST /api/webhooks/bolna-outbound`:
    - Only process when `status == "completed"`.
    - Parse `is_fixed` & `feedback` from `extracted_data`:
      - `is_fixed == True` → `status = "Verified"`, `citizen_verified = True`.
      - `is_fixed == False` → `status = "Reopened"`, `escalation_level += 1`, log `StatusHistory`.
- **Demo Safety Net:**
  - `POST /api/demo/simulate-call` → Simulates an inbound Telugu/Hindi/English complaint + transcript (and/or outbound verification response) without touching telephony.

### 3. Intelligence Service (`backend/services/intelligence.py`)
Keep it **fast and deterministic** (optional LLM fallback later):
- **Classification:** Keyword map for `Water Supply`, `Sanitation`, `Roads`, `Streetlights` (English + transliterated Hindi/Telugu terms).
- **Severity:** Rules based on keywords (`flooded`, `burst`, `no water`, `hospital`, `danger`, `2 days`, `accident` → `High`/`Critical`).
- **Duplicate Detection:** Open complaints with same `ward` + `category` within 48h → assign shared `duplicate_group_id` (e.g., `INC-W12-WATER`).
- **Department Routing & SLA:** `(category, ward)` → `department_id` + SLA (`Critical`: 6h, `High`: 24h, `Medium`: 48h, `Low`: 72h).

---

## Person 2: Frontend (`frontend/`)

### 1. Citizen Voice-First Portal (`/`)
- **Language Selector:** English, हिन्दी, తెలుగు, தமிழ்.
- **Talk to JanSahayak Card:**
  - Primary: Browser **Voice Call button** using `@bolna/web-call` (calling `POST /api/bolna/web-call-session`) — or drop-in `<bolna-widget variant="pill">` if short on time.
  - Secondary: `tel:` link if a Bolna phone number is provisioned + **"Simulate Voice Call"** button for backup demoing.
- **Quick Complaint Tracker:** Lookup by Complaint ID (`JSA-2026-001`) or Phone Number → clean status timeline.

### 2. Municipal Admin Command Center (`/admin`)
- **KPI Strip:** Total, Resolved (%), Pending, High Priority.
- **Auto-Refresh:** Poll `GET /api/complaints` and `GET /api/analytics/summary` every **5 seconds**.
- **AI Insights Panel:** Duplicate clusters (*"3 Water Supply complaints in Ward 12 linked to INC-W12-WATER"*) & SLA alerts.
- **Complaints Table:** Filter by Status, Category, Ward; badges for Duplicate & Escalation level.

### 3. Complaint Detail Drawer & Ward View
- **Drawer:** Original voice transcript (`call_logs`), optional audio recording link (`recording_url`), AI-extracted fields, `status_history` timeline, and action buttons:
  - *Assign / Change Priority* (`PATCH /api/complaints/{id}/status`)
  - *Mark Resolved & Trigger Verification Call* (`POST /api/complaints/{id}/verify-call`)
  - *Simulate Citizen Reply: Not Fixed / Fixed* (backup toggle for demo reliability)
- **Ward View:** Clean **Ward Cluster Grid** (color-coded severity cards for Wards 3, 5, 8, 12) — upgrade to Leaflet map *only* if ahead of schedule at T+2:15.

---

## Tight 3-Hour Execution Timeline

| Time | Person 1 (Backend + Bolna.ai) | Person 2 (Frontend) |
| :--- | :--- | :--- |
| **0:00 – 0:20** | Phase 0 on `main`: `database.py`, `models.py`, `seed.py`, ngrok tunnel, Bolna API key check. | Phase 0 on `main`: Scaffold Vite + React + Tailwind + Lucide + `client.js` (mock mode). |
| **0:20 – 0:55** | Build `intelligence.py`, core REST endpoints (`GET/POST/PATCH /complaints`, `/analytics/summary`), and `POST /api/demo/simulate-call`. | Build Admin Dashboard (KPI strip, filterable table, AI Insights panel) against mock JSON. |
| **0:55 – 1:30** | Configure **Bolna Agent 1** (Inbound, ISO lang codes, Sarvam STT/TTS) + `POST /api/tools/register-complaint` + `POST /api/webhooks/bolna` (`status == "completed"`) + `/api/bolna/web-call-session`. | Build Complaint Detail Drawer (transcript, timeline, action buttons) + Citizen Voice-First Portal with `@bolna/web-call` button & tracker. |
| **1:30 – 1:40** | **Checkpoint 1:** Merge both branches to `main`. Verify live CORS + endpoints. | **Checkpoint 1:** Switch `client.js` from mock data to `http://localhost:8000/api`. |
| **1:40 – 2:15** | Configure **Bolna Agent 2** (Outbound) + `POST /api/complaints/{id}/verify-call` + `POST /api/webhooks/bolna-outbound`. Test one real inbound web call → DB. | Add Ward Cluster Grid + 5s live polling + wire "Mark Resolved & Verify" button. (Optional: Leaflet map if done early.) |
| **2:15 – 2:45** | **End-to-End Integration:** Fix webhook/extraction edge cases. Verify full flow: Voice → Mid-call ID → Live Dashboard → Outbound Verify → Reopen/Verify. | Polish loading/empty/error states, projector readability, and wire Simulate Voice fallback modal. |
| **2:45 – 3:00** | **Checkpoint 2 & Dry Run:** Final merge to `main`. Rehearse the 5-minute demo script twice (live + fallback path). | Same — keep Admin Dashboard open on main projector screen during live voice call. |

---

## 5-Minute Judge Demo Script (End-to-End)
1. **Speak (Browser Web Call or Phone):** Report a water leak in Ward 12 in Telugu/Hindi/English.
2. **Mid-Call AI Action:** Agent calls `POST /api/tools/register-complaint`, detects duplicate `INC-W12-WATER`, and **speaks back the real Complaint ID** live.
3. **Live Dashboard:** Admin screen auto-updates within 5 seconds showing the new complaint, duplicate badge, transcript, and department assignment.
4. **Accountability Loop:** Click **Mark Resolved & Verify** → Agent 2 calls citizen (or use Simulate fallback if carrier drops) → citizen says *"Still leaking"* → status auto-switches to **Reopened** and `escalation_level` increments.
