# JanSahayak AI — Deep Backend & Bolna.ai Agent Integration Plan

This document is the single source of truth for **Person 1 (`feat/backend-bolna`)**: exact agent design, system prompts, Custom Function JSON schemas, webhook payloads, end-to-end request flows, and the step-by-step checklist to connect **FastAPI ↔ Bolna.ai ↔ React**.

---

## 1. Current Status (Already Built & Running)

| Component | File | Status |
| :--- | :--- | :--- |
| DB Engine | [database.py](../backend/database.py) | Built (SQLite `jansahayak.db`) |
| 4 Lean Tables | [models.py](../backend/models.py) | Built (`departments`, `complaints`, `status_history`, `call_logs`) |
| Pydantic Contract | [schemas.py](../backend/schemas.py) | Built |
| Seed Data | [seed.py](../backend/seed.py) | Seeded (4 depts, 12 complaints, `INC-W12-WATER` duplicates) |
| Intelligence Engine | [services/intelligence.py](../backend/services/intelligence.py) | Built (keyword classifier, severity, 48h dedup, SLA, routing, AI insights) |
| Bolna API Client | [services/bolna.py](../backend/services/bolna.py) | Built (`POST /call`, `POST /web-call/session`, nested `extracted_data` flattener) |
| REST API Router | [routers/complaints.py](../backend/routers/complaints.py) | Built & smoke-tested |
| Bolna Router | [routers/bolna.py](../backend/routers/bolna.py) | Built & smoke-tested (Web-call proxy, tools, webhooks, demo simulator) |
| Entrypoint | [main.py](../backend/main.py) | Running at `http://127.0.0.1:8000` (`/docs` for Swagger UI) |

---

## 2. Exact Agent Architecture (2 Agents Only)

We intentionally use **2 Bolna agents** (not 3) to eliminate setup overhead while covering **registration, status tracking, follow-ups, and resolution verification**.

| Agent | Env Var | Direction | Recommended Stack | Core Job |
| :--- | :--- | :--- | :--- | :--- |
| **Agent 1: JanSahayak Inbound** | `BOLNA_INBOUND_AGENT_ID` | Inbound (Browser Web-Call or Phone) | **STT:** Sarvam (`saaras`) · **TTS:** Sarvam (`bulbul`) · **LLM:** `gpt-4o-mini` / `gpt-4o` | Detect language (`en`/`hi`/`te`/`ta`), collect issue details OR look up complaint status, invoke FastAPI mid-call tools, speak back real `JSA-2026-XXX` ID & duplicate warnings |
| **Agent 2: JanSahayak Outbound** | `BOLNA_OUTBOUND_AGENT_ID` | Outbound (Phone triggered by FastAPI) | **STT:** Sarvam (`saaras`) · **TTS:** Sarvam (`bulbul`) · **LLM:** `gpt-4o-mini` / `gpt-4o` | Call citizen with `user_data` context, ask if the issue is fixed, capture `is_fixed` + `feedback`, send terminal webhook to auto-verify or reopen & escalate |

> **Important Bolna Schema Rule:** Always use plain ISO language codes (`"en"`, `"hi"`, `"te"`, `"ta"`) in Bolna agent config — **not** locale suffixes like `"hi-IN"`.

---

## 3. Complete End-to-End Request Flows

### Flow A — Inbound Complaint Registration (Live Voice → DB → Dashboard)
```mermaid
sequenceDiagram
    participant C as Citizen (Browser / Phone)
    participant FE as React Portal
    participant BE as FastAPI (:8000)
    participant B as Bolna Agent 1 (Inbound)
    participant DB as SQLite (jansahayak.db)

    Note over C,BE: If Browser Web-Call (@bolna/web-call)
    C->>FE: Clicks "Talk to JanSahayak"
    FE->>BE: POST /api/bolna/web-call-session
    BE->>B: POST api.bolna.ai/web-call/session (Bearer BOLNA_API_KEY)
    B-->>FE: Ephemeral WebRTC session token
    C<-->>B: Live multilingual voice conversation

    Note over B,DB: Mid-call Custom Function (<50ms)
    B->>BE: POST /api/tools/register-complaint
    BE->>DB: Classify + Severity + 48h Dedup + Route + Insert Complaint
    BE-->>B: {complaint_id, department, severity, duplicate_count, spoken_confirmation}
    B-->>C: Speaks real ID "JSA-2026-013" & duplicate alert

    Note over B,DB: Post-call Terminal Webhook
    B->>BE: POST /api/webhooks/bolna (status="completed")
    BE->>DB: Attach transcript + recording_url to JSA-2026-013 (idempotent by execution_id)
    FE->>BE: Polls GET /api/complaints every 5s -> Live card appears
```

### Flow B — Inbound Complaint Status Check
```mermaid
sequenceDiagram
    participant C as Citizen
    participant B as Bolna Agent 1
    participant BE as FastAPI (:8000)
    participant DB as SQLite

    C->>B: "What is the status of JSA-2026-001?"
    B->>BE: GET /api/tools/complaint-status?complaint_id=JSA-2026-001
    BE->>DB: Lookup by complaint_id or phone
    BE-->>B: {found: true, status, department, spoken_summary}
    B-->>C: Reads back live status & assigned department
```

### Flow C — Resolution Verification Loop (Accountability Engine)
```mermaid
sequenceDiagram
    participant A as Municipal Admin (React)
    participant BE as FastAPI (:8000)
    participant B as Bolna Agent 2 (Outbound)
    participant C as Citizen Phone
    participant DB as SQLite

    A->>BE: POST /api/complaints/{id}/verify-call
    BE->>DB: Set status = "Resolved - Pending Verification" + log StatusHistory
    BE->>B: POST api.bolna.ai/call (agent_id, recipient_phone_number, user_data)
    B-->>C: Outbound call ("Has the water leak in Ward 12 been fixed?")
    C-->>B: "No, it is still leaking."
    B->>BE: POST /api/webhooks/bolna-outbound (status="completed", extracted_data)
    BE->>DB: is_fixed=false -> status="Reopened", escalation_level+=1, save CallLog
    BE->>DB: is_fixed=true  -> status="Verified", citizen_verified=true, save CallLog
    A->>BE: Next 5s poll shows Reopened/Verified badge + call transcript
```

### Flow D — Demo Simulator Safety Net (Zero-Network Fallback)
- `POST /api/demo/simulate-call` with `mode: "inbound"` creates a full classified, deduplicated complaint with a realistic transcript.
- `POST /api/demo/simulate-call` with `mode: "outbound_verify"` + `complaint_id` + `is_fixed: true/false` executes the exact verify/reopen + escalation logic live.

---

## 4. Exact Bolna Agent Prompts & Tool Schemas (Copy-Paste Ready)

Replace `<NGROK_URL>` with your active `https://<id>.ngrok-free.app` URL from `ngrok http 8000`.

### 4.1 Agent 1 — Inbound Grievance & Status Tracker

#### System Prompt
```text
You are JanSahayak AI, a polite multilingual municipal grievance assistant.
Always disclose briefly that you are an AI assistant.
Respond in the citizen's preferred language (English, Hindi, Telugu, or Tamil).

You help citizens with two tasks:
1. Register a NEW civic complaint (water leakage, garbage/sanitation, roads/potholes, streetlights).
   - Ask concisely for: (a) what the problem is, (b) which ward number/area, (c) their name (optional).
   - As soon as you have the problem description and ward number, call the `register_complaint` tool.
   - Read back the exact `complaint_id` from the tool response, the assigned department, and any duplicate incident warning.
2. Check the STATUS of an existing complaint.
   - Ask for their Complaint ID (e.g., JSA-2026-001) or phone number.
   - Call the `check_complaint_status` tool and speak back `spoken_summary`.

Keep replies short (1–2 sentences) for natural voice pacing.
```

#### Custom Function 1: `register_complaint`
- **URL:** `POST https://<NGROK_URL>/api/tools/register-complaint`
- **Headers:** `Content-Type: application/json`
- **OpenAI Function Schema:**
```json
{
  "name": "register_complaint",
  "description": "Register a new civic grievance complaint in the JanSahayak backend and return the generated Complaint ID, assigned department, severity, and any duplicate incident warning.",
  "parameters": {
    "type": "object",
    "properties": {
      "citizen_name": { "type": "string", "description": "Citizen's name if provided, else Anonymous Citizen" },
      "phone": { "type": "string", "description": "Citizen phone number in E.164 format if known, else +910000000000" },
      "language": { "type": "string", "enum": ["en", "hi", "te", "ta"], "description": "Plain ISO language code" },
      "description": { "type": "string", "description": "Clear English summary of the civic issue including duration/urgency" },
      "ward": { "type": "string", "description": "Ward number e.g. Ward 12" }
    },
    "required": ["description", "ward", "language"]
  }
}
```

#### Custom Function 2: `check_complaint_status`
- **URL:** `GET https://<NGROK_URL>/api/tools/complaint-status`
- **OpenAI Function Schema:**
```json
{
  "name": "check_complaint_status",
  "description": "Look up the live status of an existing civic complaint by complaint_id or phone number.",
  "parameters": {
    "type": "object",
    "properties": {
      "complaint_id": { "type": "string", "description": "Ticket ID like JSA-2026-001" },
      "phone": { "type": "string", "description": "Registered phone number if no complaint ID is given" }
    }
  }
}
```

#### Agent 1 Post-Call Extractions Tab
Configure these extraction fields so the webhook can attach the transcript or create a fallback ticket if the tool didn't fire:
- `complaint_id` (string) — Ticket ID spoken during the call (e.g., `JSA-2026-013`)
- `language` (string) — ISO code (`en`, `hi`, `te`, `ta`)
- `description` (string) — Brief issue summary
- `ward` (string) — Ward number
- `citizen_name` (string) — Citizen's name

#### Agent 1 Webhook URL
- `POST https://<NGROK_URL>/api/webhooks/bolna`

---

### 4.2 Agent 2 — Outbound Resolution Verification & Follow-up

#### System Prompt
```text
You are JanSahayak AI, calling on behalf of the Municipal Grievance Cell.
Greet {{citizen_name}} warmly in language {{language}} (en/hi/te/ta).
State clearly that you are an AI assistant calling to inform them that complaint {{complaint_id}} ("{{issue}}" in {{ward}}) has been marked as RESOLVED by the department.
Ask two quick things:
1. "Has the problem actually been fixed for you?"
2. "How would you rate our resolution from 1 to 5, and do you have any brief feedback?"
- If yes, thank them for their rating and feedback, and close politely.
- If no or partially, apologize, note their feedback briefly, and reassure them that the complaint will be reopened and escalated to a senior officer.
Keep the call under 40 seconds.
```

#### Agent 2 Post-Call Extractions Tab
- `complaint_id` (string) — Complaint ID discussed (e.g., `JSA-2026-001`)
- `is_fixed` (boolean) — `true` only if citizen clearly confirmed it is completely fixed; `false` otherwise
- `rating` (integer) — Citizen rating from `1` to `5` (if given)
- `feedback` (string) — Citizen's exact feedback or reason it is still unresolved

#### Agent 2 Webhook URL
- `POST https://<NGROK_URL>/api/webhooks/bolna-outbound`

---

## 5. Complete FastAPI Endpoint Reference

| Method | Path | Caller | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check | Returns `{"status": "ok"}` |
| `GET` | `/api/public/config` | Frontend Portal | Returns `bolna_inbound_phone`, `web_call_enabled`, `outbound_call_enabled`, `supported_languages` |
| `GET` | `/api/departments` | Frontend | Lists all 4 departments |
| `GET` | `/api/complaints` | Frontend (5s poll) | Filters: `?status=`, `?category=`, `?ward=`, `?search=` |
| `GET` | `/api/complaints/track` | Citizen Portal | Lookup by `?complaint_id=` OR `?phone=` (returns timeline + call logs) |
| `GET` | `/api/complaints/{id}` | Frontend Drawer | Full ticket + `status_history` + `call_logs` |
| `POST` | `/api/complaints` | Website Form / API | Runs intelligence + dedup + routing + saves |
| `PATCH` | `/api/complaints/{id}/status` | Frontend Admin | Updates status; **auto-calls citizen when set to `Resolved`** (`auto_call_on_resolve: true`) |
| `POST` | `/api/complaints/{id}/feedback` | Citizen Portal | Website resolution confirmation + 1–5 `rating` + `feedback` |
| `POST` | `/api/complaints/{id}/verify-call` | Frontend Admin | Marks `Resolved - Pending Verification` + triggers Bolna Agent 2 callback |
| `GET` | `/api/analytics/summary` | Frontend KPIs | Totals, `by_category`, `by_ward`, data-driven `ai_insights` |
| `POST` | `/api/bolna/web-call-session` | Frontend `@bolna/web-call` | Server-side session token proxy (hides `BOLNA_API_KEY`) |
| `POST` | `/api/tools/register-complaint` | Bolna Agent 1 | Mid-call registration + duplicate warning + spoken reply |
| `GET` | `/api/tools/complaint-status` | Bolna Agent 1 | Mid-call lookup by `complaint_id` or `phone` |
| `POST` | `/api/webhooks/bolna` | Bolna Cloud | Inbound terminal webhook (`status == "completed"` only) |
| `POST` | `/api/webhooks/bolna-outbound` | Bolna Cloud | Outbound verification webhook (`Verified` or `Reopened` + escalate) |
| `POST` | `/api/demo/simulate-call` | Frontend Backup | Simulates `inbound` or `outbound_verify` call |

---

## 6. Exact Next Steps Checklist (Connect & Test Live)

1. **Expose local backend via ngrok** (new terminal):
   ```powershell
   ngrok http 8000
   ```
   Copy the `https://<id>.ngrok-free.app` forwarding URL.
2. **Verify Bolna Agents in Dashboard (or via Bolna MCP):**
   - Update **Agent 1** with the prompt, `register_complaint` tool, `check_complaint_status` tool, Extractions tab, and Webhook URL (`/api/webhooks/bolna`).
   - Update **Agent 2** with the outbound prompt, Extractions tab (`is_fixed`, `feedback`, `complaint_id`), and Webhook URL (`/api/webhooks/bolna-outbound`).
   - Double-check `BOLNA_INBOUND_AGENT_ID` and `BOLNA_OUTBOUND_AGENT_ID` in `backend/.env` match those two agents.
3. **Quick Pre-Call Verification (before making a real call):**
   - Open `http://127.0.0.1:8000/docs` in browser.
   - Test `POST /api/tools/register-complaint` with Ward 12 water leak → verify `duplicate_group_id: "INC-W12-WATER"` returns in <50ms.
   - Test `POST /api/bolna/web-call-session` with `{ "user_data": { "language": "te" } }` → verify Bolna returns a session token (confirms `BOLNA_API_KEY` + `BOLNA_INBOUND_AGENT_ID` are valid!).
4. **Live Call Verification:**
   - **Inbound:** Talk to Agent 1 via web-call or phone → confirm agent reads out `JSA-2026-XXX` → check `GET /api/complaints/{id}` shows `call_logs` transcript after call ends.
   - **Outbound:** Call `POST /api/complaints/{id}/verify-call` with `{"phone_override": "<YOUR_PHONE>"}` → answer and say *"No, still leaking"* → confirm ticket flips to `Reopened` with `escalation_level: 1`.
5. **Commit & Push `feat/backend-bolna`**, ready for Checkpoint 1 merge with Person 2 (`feat/frontend-ui`).

---

## 7. Common Failure Modes & Fixes

| Symptom | Root Cause | Fix |
| :--- | :--- | :--- |
| Duplicate complaints created per call | Processing intermediate webhook statuses | Already fixed: webhooks ignore everything except `status == "completed"` and dedup by `execution_id` |
| Bolna tool call times out mid-call | Slow external LLM or ngrok tunnel down | `intelligence.py` is deterministic (<5ms); ensure `ngrok http 8000` is running & URL updated |
| `401` on `POST /api/bolna/web-call-session` | Invalid `BOLNA_API_KEY` or wrong `BOLNA_INBOUND_AGENT_ID` | Regenerate key in Bolna Dashboard → Developers → API Keys; update `backend/.env` & restart uvicorn |
| Outbound webhook returns `400 Missing complaint_id` | `complaint_id` not extracted & not echoed in `user_data` | Add `complaint_id` to Agent 2 Extractions Tab |
| Free ngrok URL changed after restart | Ephemeral ngrok subdomain | Update tool & webhook URLs in both Bolna agents (or use a static ngrok domain) |
