# Free Deployment Guide — Render (Backend) + Vercel (Frontend)

Both platforms have free tiers requiring **no credit card**, giving you permanent HTTPS URLs for your **hackathon submission** and **Bolna.ai agents** (no `ngrok` needed!).

---

## Step 1: Deploy Backend to Render (Free)
1. Go to **https://render.com** and sign in with GitHub.
2. Click **New + → Web Service** (or **Blueprint** to auto-detect [render.yaml](../render.yaml)).
3. Select your GitHub repo: **`Nishanth456/JanSahayakAI-`**.
4. Configure these fields (auto-filled if using Blueprint):
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `python seed.py && uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** `Free`
5. Add these **Environment Variables**:
   | Key | Value |
   | :--- | :--- |
   | `BOLNA_API_KEY` | Your Bolna API key |
   | `BOLNA_INBOUND_AGENT_ID` | Your Agent 1 ID |
   | `BOLNA_OUTBOUND_AGENT_ID` | Your Agent 2 ID |
   | `BOLNA_INBOUND_PHONE` | Optional phone number (blank if web-call only) |
   | `DATABASE_URL` | `sqlite:///./jansahayak.db` |
   | `ENVIRONMENT` | `production` |
6. Click **Create Web Service**. Wait ~2 minutes.
7. Copy your live backend URL: **`https://<your-app>.onrender.com`**
   - Verify: `https://<your-app>.onrender.com/api/health` → `{"status":"ok","service":"jansahayak-ai-backend"}`
   - Swagger UI: `https://<your-app>.onrender.com/docs`

> **Free Render Tip:** Free instances sleep after 15 minutes of inactivity (~30s wake-up on the first request). Open `/api/health` 1 minute before judging so the demo is instant!

---

## Step 2: Deploy Frontend to Vercel (Free)
1. Go to **https://vercel.com** and sign in with GitHub.
2. Click **Add New → Project** → import **`Nishanth456/JanSahayakAI-`**.
3. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variable**:
   - **Name:** `VITE_API_URL`
   - **Value:** `https://<your-app>.onrender.com/api` *(include `/api` at the end!)*
5. Click **Deploy**.
6. Your permanent hackathon submission URL will be **`https://<your-project>.vercel.app`**!

*(SPA routing rewrites are pre-configured in [frontend/vercel.json](../frontend/vercel.json).)*

---

## Step 3: Wire Your Permanent Render URL into Bolna.ai
Replace `<RENDER_URL>` with `https://<your-app>.onrender.com` (never changes even when your laptop is off!):

- **Agent 1 (`JanSahayak Inbound`)**
  - Tool 1 (`register_complaint`): `POST <RENDER_URL>/api/tools/register-complaint`
  - Tool 2 (`check_complaint_status`): `GET <RENDER_URL>/api/tools/complaint-status`
  - Webhook URL: `POST <RENDER_URL>/api/webhooks/bolna`
- **Agent 2 (`JanSahayak Outbound`)**
  - Webhook URL: `POST <RENDER_URL>/api/webhooks/bolna-outbound`

---

## Step 4: Quick Final Verification
1. Open `https://<your-project>.vercel.app` (hard-refresh).
2. Confirm KPI cards & 12 seeded complaints load from Render.
3. Submit a test complaint or click **Simulate Voice Call** → confirm it appears in Admin Dashboard within 5 seconds.
4. Click **Open `https://<your-app>.onrender.com/api/public/config`** → confirm `"web_call_enabled": true`.
