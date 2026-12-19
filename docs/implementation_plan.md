# JanSahayak AI — Deep Technical Implementation Plan

This plan is structured for **2 builders** in a **3-hour hackathon**:
- **Phase 0 (0:00 – 0:25):** Basic code, database, and Bolna MCP setup (done together / on `main` before branching).
- **Phase 1–3 (0:25 – 3:00):** Strict zero-collision split where **Person 1** owns `backend/` + Bolna.ai telephony/webhooks, and **Person 2** owns `frontend/` + UI/UX.

---

## Phase 0: Basic Code & DB Setup (Must Be Ready First)

Before splitting into separate branches, complete these 4 foundational steps on `main`:

### 1. Database Schema (`backend/models.py` — SQLite + SQLAlchemy)
Create 5 core tables in `backend/jansahayak.db`:
- `citizens`: `id`, `name`, `phone`, `preferred_language` (`en`, `hi`, `te`, `ta`)
- `departments`: `id`, `name` (Water Supply, Sanitation, Roads, Streetlights), `ward`, `contact_number`
- `complaints`: `id` (e.g. `JSA-2026-001`), `citizen_id`, `category`, `description`, `ward`, `severity` (`Low`, `Medium`, `High`, `Critical`), `status` (`Open`, `In Progress`, `Resolved - Pending Verification`, `Verified`, `Reopened`, `Escalated`), `department_id`, `duplicate_group_id` (nullable), `sla_deadline`, `escalation_level` (int), `citizen_verified` (bool), `created_at`
- `status_history`: `id`, `complaint_id`, `old_status`, `new_status`, `remarks`, `timestamp`
- `call_logs`: `id`, `execution_id` (Bolna ID), `complaint_id`, `direction` (`inbound` | `outbound`), `language`, `transcript` (JSON), `outcome`, `created_at`

### 2. Backend Skeleton & Seed Data (`backend/`)
- `backend/database.py`: SQLAlchemy engine (`sqlite:///./jansahayak.db`) + `SessionLocal` + `get_db()`.
- `backend/seed.py`: Seeds 4 departments and 10–12 realistic sample complaints across Wards 3, 5, 8, and 12 so the dashboard is immediately populated.
- `backend/main.py`: FastAPI app with `CORSMiddleware(allow_origins=["*"])` and `GET /api/health`.

### 3. Frontend Skeleton (`frontend/`)
- Scaffold Vite + React + Tailwind CSS in `frontend/`.
- Create `frontend/src/api/client.js` with `BASE_URL = "http://localhost:8000/api"` and stubbed functions matching the API contract.

### 4. Bolna.ai MCP & Tunnel Setup
Connect Bolna's hosted MCP server (`https://mcp.bolna.ai/api/mcp`) to your AI coding client so you can create, inspect, and test agents in natural language:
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
Start a public tunnel for local webhook testing:
```bash
ngrok http 8000
# Copy the https://<id>.ngrok-free.app URL for Bolna webhook configuration
```

---

## Work Split: Person 1 vs Person 2 (Zero-Collision)

| Aspect | Person 1 (Backend-Heavy + Bolna.ai) | Person 2 (Frontend + UI/UX + Demo) |
| :--- | :--- | :--- |
| **Directory** | `backend/` | `frontend/` |
| **Git Branch** | `feat/backend-bolna` | `feat/frontend-ui` |
| **Core Focus** | FastAPI, SQLite, Bolna MCP/API, Inbound/Outbound Calling, AI Logic | Citizen Voice Portal, Admin Command Center, Detail Drawer, Ward Map |
| **Integration** | Exposes REST JSON + Webhooks on `:8000` | Consumes `:8000/api/*` (uses mock JSON until T+1h30m) |

---

## Person 1: Deep Technical Implementation (`backend/` + Bolna.ai)

### 1. Mobile-to-App Inbound Calling Flow
1. **Phone Number Mapping:** In Bolna Dashboard (or via Bolna MCP), link a Bolna/Twilio/Plivo/Vobiz phone number to **Agent 1 (Inbound Grievance & Tracker)**.
2. **Agent 1 Configuration:**
   - **Languages / STT & TTS:** Multilingual (English, Hindi, Telugu, Tamil) using Sarvam AI / Bolna supported STT & TTS.
   - **System Prompt:** Greet citizen, detect language, collect `description`, `ward` (e.g., Ward 12), `category`, `severity`, and `citizen_name`.
   - **Webhook URL:** Set Agent 1's Webhook URL to `https://<ngrok-url>/api/webhooks/bolna`.
3. **Webhook Handler (`POST /api/webhooks/bolna`):**
   - Receives Bolna `execution.terminal` payload (`execution_id`, `status`, `transcript`, `extracted_data`, `user_number`).
   - Runs **AI Classification & Severity Engine** (`backend/services/intelligence.py`) to normalize `category` and `severity`.
   - Runs **Duplicate Detection**: checks open complaints in the same `ward` + `category` within the last 48 hours; if found, links `duplicate_group_id`.
   - Runs **Department Routing**: maps `(category, ward)` → `department_id` and sets `sla_deadline`.
   - Persists `Complaint`, `StatusHistory`, and `CallLog` in SQLite.

### 2. App-to-Mobile Outbound Callback Flow (Status, Feedback & Verification)
1. **Trigger Endpoint (`POST /api/complaints/{id}/verify-call`):**
   - Called when an admin clicks **"Mark Resolved & Verify"** or **"Call Citizen for Feedback/Status"**.
   - Updates complaint status to `Resolved - Pending Verification` (if resolving) and logs `StatusHistory`.
   - Calls Bolna Outbound REST API (`https://api.bolna.ai/call`):
     ```python
     httpx.post(
         "https://api.bolna.ai/call",
         headers={"Authorization": f"Bearer {BOLNA_API_KEY}"},
         json={
             "agent_id": BOLNA_OUTBOUND_AGENT_ID,
             "recipient_phone_number": citizen.phone,
             "user_data": {
                 "complaint_id": complaint.id,
                 "citizen_name": citizen.name,
                 "issue": complaint.description,
                 "ward": complaint.ward,
                 "call_purpose": "resolution_verification" # or "status_update" / "feedback"
             }
         }
     )
     ```
2. **Outbound Agent 2 Webhook (`POST /api/webhooks/bolna-outbound`):**
   - Bolna calls the citizen's mobile, asks if the issue is fixed (or shares status/collects feedback).
   - When the call ends, Bolna posts `extracted_data` (e.g., `{"is_fixed": false, "feedback": "Water is still leaking"}`) to `/api/webhooks/bolna-outbound`.
   - FastAPI updates the complaint:
     - `is_fixed == True` → `status = "Verified"`, `citizen_verified = True`.
     - `is_fixed == False` → `status = "Reopened"`, `escalation_level += 1`, logs `StatusHistory`.

### 3. Core REST Endpoints for Frontend
- `GET /api/complaints` (filter by `status`, `category`, `ward`, `search`)
- `GET /api/complaints/{id}` (returns complaint + `status_history` + `call_logs`)
- `POST /api/complaints` (manual/demo fallback creation)
- `PATCH /api/complaints/{id}/status` (admin status/priority/department update)
- `POST /api/complaints/{id}/verify-call` (triggers outbound call)
- `GET /api/analytics/summary` (KPIs, category breakdown, ward counts, AI insights)

---

## Person 2: Deep Technical Implementation (`frontend/`)

### 1. Citizen Voice-First Portal (`/`)
- **Language Selector:** English, हिन्दी, తెలుగు, தமிழ் (updates UI labels/prompts).
- **Voice Call CTA:** "Call JanSahayak" card displaying the live Bolna inbound phone number (with `tel:` link for mobile) + a **"Simulate / Test Voice Intake"** modal for quick demoing.
- **Quick Complaint Tracker:** Input Complaint ID (e.g. `JSA-2026-001`) or Phone Number → displays live status timeline.

### 2. Municipal Admin Command Center (`/admin`)
- **KPI Strip:** Total Complaints, Resolved (%), Pending, High Priority.
- **Live Polling:** Auto-refreshes `GET /api/complaints` and `GET /api/analytics/summary` every 5 seconds so new inbound voice calls appear live on screen.
- **AI Insights Panel:** Highlights duplicate clusters (e.g., *"3 Water Supply complaints in Ward 12 linked to common incident"*) and SLA breaches.
- **Complaints Table:** Filterable by Status, Category, and Ward; shows Duplicate badge and Escalation level.

### 3. Complaint Detail Drawer & Admin Actions
- Displays original **voice transcript** (from `call_logs`), AI-extracted fields, `status_history` timeline, and citizen verification status.
- **Action Buttons:**
  - *Assign Department / Change Priority* (`PATCH /api/complaints/{id}/status`)
  - *Mark Resolved & Trigger Verification Call* (`POST /api/complaints/{id}/verify-call`)
  - *Call Citizen for Status/Feedback* (`POST /api/complaints/{id}/verify-call`)

### 4. Ward Geographic Intelligence (`/admin` tab or section)
- Interactive **Leaflet + OpenStreetMap** (or clean Ward Cluster Grid) showing sample ward coordinates with color-coded severity pins and duplicate cluster counts.

---

## Checkpoints & Merge Schedule
- **T+0:25:** Phase 0 complete on `main`. Both builders create their branches (`feat/backend-bolna`, `feat/frontend-ui`).
- **T+1:30 (Checkpoint 1):** Merge both branches to `main`. Person 2 switches `client.js` from mock data to `http://localhost:8000/api`.
- **T+2:30 (Checkpoint 2):** Final merge to `main`. Test full mobile inbound call → live dashboard → outbound verification call → reopen/verify loop.
- **T+2:45 – 3:00:** Rehearse 5-minute judge demo.
