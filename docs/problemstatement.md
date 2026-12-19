# Problem Statement: JanSahayak AI

**Tagline:** *Your Voice. Your City. Your Solution.*

## 1. The Problem
Urban and semi-urban citizens face significant friction when reporting everyday civic infrastructure issues—such as water leakage, overflowing garbage, damaged roads, drainage blockages, and broken streetlights.

Existing municipal grievance portals fail citizens because they:
- Require navigating complex web/mobile forms and understanding administrative departments.
- Lack accessible **multilingual voice support**, excluding citizens who are more comfortable speaking in regional languages (e.g., Telugu, Hindi, Tamil).
- Offer **no real accountability loop**: complaints are often marked "resolved" by departments without citizen confirmation, and citizens have no easy way to track status or escalate delays.

## 2. Proposed Solution
**JanSahayak AI** is a multilingual, voice-first civic grievance reporting and accountability platform powered by **Bolna.ai**.

Instead of filling out forms, citizens simply speak to an AI voice assistant in their preferred language. The platform:
1. **Understands & Registers:** Extracts issue type, ward/location, severity, and duration from natural conversation, then generates a trackable Complaint ID (e.g., `JSA-2026-001`).
2. **Intelligently Routes & Deduplicates:** Classifies the complaint, assigns it to the right municipal department, and links duplicate reports in the same ward to a common incident.
3. **Monitors & Verifies Resolution:** Tracks SLAs, supports proactive outbound follow-up calls, and **closes the accountability loop** by calling the citizen to verify whether the issue was actually fixed (reopening and escalating if not).

## 3. Hackathon Scope (3-Hour MVP)
To deliver a complete, end-to-end working demo in 3 hours with 2 builders, we focus on **one complete lifecycle**:
- **Voice Inbound (Bolna.ai):** Citizen reports a civic issue (e.g., water leakage in Telugu/Hindi/English) -> webhook/API registers it in the backend.
- **Intelligence Backend (FastAPI + SQLite):** Complaint extraction, classification, severity scoring, duplicate detection, department routing, and status history.
- **Municipal Admin Dashboard (React + Vite):** Live KPIs, complaint table with filters, complaint detail view (transcript, status history, admin actions like *Mark Resolved -> Trigger Verification*), and a ward-level map/cluster view.
- **Voice Outbound Verification (Bolna.ai):** Triggered when an admin marks a complaint resolved; confirms with the citizen and either verifies or reopens/escalates the ticket.

### Out of Scope (Deliberately Excluded)
- Real government department API integrations (simulated department workflow used instead).
- Full authentication / RBAC.
- Custom LLM training or complex LangGraph orchestration on top of Bolna.
- Native mobile apps.
