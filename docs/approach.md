# Technical Approach & 3-Hour Execution Plan (2 Builders)

## 1. Architecture Overview
We separate responsibilities cleanly so both builders can work in parallel without touching each other's files:

```
Citizen / Officer (Phone / Browser)
        │
        ▼
  Bolna.ai Voice Platform
  ├── Agent 1: Inbound Registration & Status Tracker
  └── Agent 2: Outbound Follow-up & Resolution Verification
        │  (Webhooks / Tool APIs)
        ▼
  FastAPI Backend (backend/) ──► SQLite (jansahayak.db)
  ├── Complaint Extraction & Classification
  ├── Severity & Duplicate Detection
  ├── Department Routing & SLA Status
  └── Outbound Call Trigger
        ▲  (REST API - JSON)
        │
  React + Vite Frontend (frontend/)
  ├── Citizen Voice-First Portal
  └── Municipal Admin Command Center + Ward Map
```

---

## 2. Repository & Ownership Split (Zero-Collision Setup)
Initialize one GitHub repository with two isolated top-level directories and a shared contract:

| Area | Owner | Directory / Branch |
| :--- | :--- | :--- |
| **Backend + Bolna.ai + DB** | **Builder A** | `backend/` · branch `feat/backend-bolna` |
| **Frontend (Citizen + Admin UI)** | **Builder B** | `frontend/` · branch `feat/frontend-ui` |
| **Shared API Contract** | Both (frozen at T+15m) | `docs/api-contract.md` (or agreed JSON schema below) |

### Collision-Free Rules
1. **Never edit outside your folder** (`backend/` vs `frontend/`) during the first 2 hours.
2. **Freeze the API contract in the first 15 minutes** so Builder B can build against mock JSON immediately while Builder A builds FastAPI + Bolna.
3. **CORS enabled from minute 1** in FastAPI (`allow_origins=["*"]`) so `localhost:5173` talks to `localhost:8000` without friction.
4. **Merge to `main` only at checkpoints** (T+1h30m and T+2h30m).

---

## 3. Shared API Contract (Freeze at T+15m)

Base URL: `http://localhost:8000/api`

- `GET /health` → `{"status": "ok"}`
- `GET /complaints` → List of complaints (supports `?status=`, `?category=`, `?ward=`)
- `GET /complaints/{id}` → Full complaint detail + `status_history` + `call_logs`
- `POST /complaints` → Create complaint (used by Bolna webhook/tool & demo trigger)
  ```json
  {
    "citizen_name": "Ramesh",
    "phone": "+919876543210",
    "language": "te",
    "description": "Drinking water pipe leaking for 2 days in Ward 12",
    "ward": "Ward 12",
    "category": "Water Supply",
    "severity": "High"
  }
  ```
- `PATCH /complaints/{id}/status` → Update status (`In Progress`, `Resolved - Pending Verification`, `Verified`, `Reopened`, `Escalated`) + `remarks`
- `POST /complaints/{id}/verify-call` → Triggers Bolna outbound verification call
- `GET /analytics/summary` → Totals (`total`, `resolved`, `pending`, `high_priority`, `by_category`, `by_ward`, `ai_insights`)

---

## 4. 3-Hour Parallel Execution Plan

### Phase 1: Setup & Core Foundation (0:00 – 1:00)
*Goal: Both stacks running independently; Bolna inbound agent configured.*

| Time | Builder A (Backend + Bolna) | Builder B (Frontend) |
| :--- | :--- | :--- |
| **0:00 – 0:15** | Init GitHub repo, create `backend/`, FastAPI skeleton + SQLite schema (`complaints`, `status_history`, `call_logs`). | Clone repo, scaffold `frontend/` with Vite + React + Tailwind CSS + Lucide icons. |
| **0:15 – 0:45** | Build `POST /complaints`, `GET /complaints`, `GET /complaints/{id}`, `PATCH /complaints/{id}/status`, and seed 10–15 realistic sample complaints. | Build **Municipal Admin Dashboard** layout: KPI cards (Total, Resolved, Pending, High Priority) + Complaints Table with status/priority badges using mock data matching the contract. |
| **0:45 – 1:00** | Configure **Bolna.ai Agent 1 (Inbound)** in Agent Studio (multilingual STT/TTS, structured extraction prompt, webhook/API tool pointing to ngrok/public FastAPI URL). | Build **Complaint Detail Drawer/Page** (transcript, AI-extracted fields, status history, admin action buttons). |

---

### Phase 2: Intelligence, UI Polish & First Integration (1:00 – 2:00)
*Goal: Real backend connected to real frontend; AI features working.*

| Time | Builder A (Backend + Bolna) | Builder B (Frontend) |
| :--- | :--- | :--- |
| **1:00 – 1:30** | Add AI intelligence in FastAPI: auto-classification, severity scoring, **duplicate detection** (same ward + category), and department routing + `GET /analytics/summary`. | Build **Citizen Voice-First Portal** (language selector: EN/HI/TE/TA, "Talk to JanSahayak" CTA, quick track complaint input, recent complaint card). |
| **1:30 – 1:45** | **Checkpoint 1 (Integration):** Merge `feat/backend-bolna` & `feat/frontend-ui` to `main`. | **Checkpoint 1 (Integration):** Swap mock data for live `http://localhost:8000/api` calls. |
| **1:45 – 2:00** | Configure **Bolna.ai Agent 2 (Outbound Verification)** + `POST /complaints/{id}/verify-call` endpoint. | Add **Ward Geographic View** (Leaflet/OpenStreetMap or clean SVG/ward cluster cards) + AI Insights panel on Dashboard. |

---

### Phase 3: End-to-End Flow, Verification & Demo Prep (2:00 – 3:00)
*Goal: Complete 5-minute judge demo working end-to-end without mocks.*

| Time | Builder A (Backend + Bolna) | Builder B (Frontend) |
| :--- | :--- | :--- |
| **2:00 – 2:30** | Test full **Inbound Call → DB → Dashboard** and **Mark Resolved → Outbound Verification Call → Reopen/Verify** flow. Fix webhook payload edge cases. | Wire Admin "Mark Resolved & Verify" button to `POST /complaints/{id}/verify-call`; add polling/auto-refresh so new voice complaints appear live on screen. |
| **2:30 – 2:45** | **Final Merge to `main`:** Lock features. Add a fallback "Simulate Voice Webhook" button/script in case venue Wi-Fi/telephony drops. | **Final Merge to `main`:** Polish UI states, loading spinners, and verify responsive layout for projector. |
| **2:45 – 3:00** | **Dry Run:** Rehearse the 5-minute demo script (Telugu/Hindi call → Duplicate detection → Dashboard → Outbound verification reopen). | **Dry Run:** Verify live dashboard updates during the call and prepare 2-slide pitch summary if needed. |
