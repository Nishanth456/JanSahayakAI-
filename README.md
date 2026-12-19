# JanSahayak AI

**Your Voice. Your City. Your Solution.**

An autonomous, multilingual AI-powered civic grievance reporting, resolution, and accountability platform powered by **Bolna.ai**, **FastAPI**, and **React**.

## Project Structure
- `docs/` — Problem statement, technical approach, and validated 3-hour execution plan ([implementation_plan.md](docs/implementation_plan.md))
- `backend/` — Python FastAPI intelligence & workflow engine + SQLite (`jansahayak.db`)
- `frontend/` — React + Vite + Tailwind CSS v4 (Citizen Voice Portal & Municipal Admin Dashboard)

---

## 2-Person Branch Split (Zero-Collision Setup)

| Role | Branch | Owns | Do Not Edit |
| :--- | :--- | :--- | :--- |
| **Person 1 (Backend + Bolna.ai)** | `feat/backend-bolna` | `backend/` | `frontend/` |
| **Person 2 (Frontend UI)** | `feat/frontend-ui` | `frontend/` | `backend/` |

### Person 1 — Backend + Bolna.ai
```bash
git fetch origin
git checkout feat/backend-bolna

cd backend
# Windows PowerShell
.\venv\Scripts\activate
python -m pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --port 8000
```
- Configure `backend/.env` from `backend/.env.example` (`BOLNA_API_KEY`, `BOLNA_INBOUND_AGENT_ID`, `BOLNA_OUTBOUND_AGENT_ID`).
- Expose port `8000` with `ngrok http 8000` when testing Bolna mid-call tools and webhooks.

### Person 2 — Frontend UI
```bash
git fetch origin
git checkout feat/frontend-ui

cd frontend
npm install
npm run dev
```
- Runs at `http://localhost:5173`.
- Build against `frontend/src/api/mockData.js` first (`USE_MOCK = true` in `frontend/src/api/client.js`).
- Switch `USE_MOCK` to `false` at **Checkpoint 1 (T+1:30)** after merging both branches to `main`.

### Merge Checkpoints
- **Checkpoint 1 (T+1:30):** Merge `feat/backend-bolna` and `feat/frontend-ui` into `main`, switch `USE_MOCK = false`.
- **Checkpoint 2 (T+2:30):** Final merge to `main`, end-to-end call & verification test, then dry run.
