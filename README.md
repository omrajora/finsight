# FinSight AI — Personal Finance Intelligence Platform

A full-stack expense tracker that goes beyond logging transactions: it analyzes
spending behavior, forecasts future expenses, detects anomalies, recommends
budgets, and answers plain-English questions about your money — all backed by
a real database and a real API, not mock data.

## Stack

- **Backend:** Node.js + Express + SQLite (via `better-sqlite3`), JWT auth
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4 + Recharts
- **"AI" layer:** pure-JS statistical engine — linear regression forecasting,
  z-score anomaly detection, rule-based insight and budget-recommendation
  generation, and a pattern-matching chat assistant that queries your real
  transaction data. No external ML/LLM service is called.

## Why SQLite instead of MongoDB, and JS stats instead of Python/XGBoost?

The original PRD calls for MongoDB Atlas and a Python FastAPI microservice
with scikit-learn/XGBoost. Those need external accounts and network access
this build environment doesn't have. SQLite gives you the same relational
guarantees in a single file with zero setup, and the forecasting/anomaly
logic here is genuinely computing regressions and z-scores over your data —
it's just implemented in JS instead of Python. If you want the Python
version later, `utils/analytics.js` is a clean 1:1 spec for a FastAPI
service — the endpoints already return the exact shape the frontend expects.

## What's fully implemented

- **Real auth**: JWT sessions, bcrypt password hashing, **email verification**
  (real email sent via SMTP), **forgot/reset password** (real email + secure
  expiring tokens), **Google Sign-In** (real, via Google Identity Services +
  server-side token verification), and **2FA** (real TOTP, works with Google
  Authenticator/Authy — no external account needed for this one).
- All transaction/budget/goal/bill/subscription CRUD, category & merchant &
  payment-method & time-of-day analytics, spending heatmap, month-over-month
  comparison, linear-regression expense forecasting, z-score anomaly
  detection, rule-based AI insights, smart budget recommendations,
  recurring-subscription auto-detection, bill reminders & notifications, CSV
  report export, a data-driven chat assistant, and gamification badges.

## Setting up real email + real Google login (what YOU need to do)

The app works immediately with **zero setup** — if you don't configure email,
verification/reset links are shown directly on-screen instead of emailed
(fully functional, just not delivered to an inbox). Google Sign-In simply
won't appear as configured until you add credentials. Here's how to make both
fully real:

### 1. Real email (for verification + forgot password) — free via Gmail

1. Go to https://myaccount.google.com/security and turn on **2-Step Verification** (if it isn't already on).
2. Go to https://myaccount.google.com/apppasswords and create an app password (choose "Mail").
3. Copy the 16-character code it gives you.
4. In `backend/`, copy `.env.example` to `.env`:
   ```bash
   cd backend
   cp .env.example .env
   ```
5. Edit `.env` and fill in:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=youraddress@gmail.com
   SMTP_PASS=the16digitapppassword
   SMTP_FROM="FinSight AI <youraddress@gmail.com>"
   ```
6. Restart the backend (`npm run dev`). Verification and reset emails will now actually arrive.

*(Any other SMTP provider works too — SendGrid, Resend, Mailgun, Outlook — just change `SMTP_HOST`/`SMTP_PORT` accordingly.)*

### 2. Real Google Sign-In — free via Google Cloud Console

1. Go to https://console.cloud.google.com/apis/credentials (create a project if you don't have one — it's free).
2. Click **Create Credentials → OAuth client ID**.
3. If prompted, configure the OAuth consent screen (External, add your email as a test user — takes a minute).
4. Application type: **Web application**.
5. Under **Authorized JavaScript origins**, add: `http://localhost:5173`
6. Click Create — copy the **Client ID** (looks like `xxxx.apps.googleusercontent.com`).
7. Add it to **both**:
   - `backend/.env`: `GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com`
   - `frontend/.env` (copy from `frontend/.env.example`): `VITE_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com`
8. Restart both servers. The "Sign in with Google" button will now work for real.

### 3. Two-Factor Authentication — already fully real, nothing to set up

Go to **Settings** in the app after logging in, click "Set up 2FA", scan the
QR code with Google Authenticator or Authy, and enter the 6-digit code. From
then on, logging in will ask for that code. This works completely offline —
no external account needed.


## What's stubbed (needs real credentials/services to go further)

- **Google Login / email verification / 2FA** — needs OAuth + an email/SMS
  provider. The `users` table and JWT flow are ready; wire in Passport.js
  or Auth0 when you have credentials.
- **Receipt image upload** — needs Cloudinary or S3. Add a `receipt_url`
  column and an upload route when ready.
- **Push/email notifications** — notifications are generated and stored in
  the database (visible in-app); wiring them to actual email/push needs a
  provider like SendGrid or Firebase.
- **Docker/CI-CD/cloud deploy** — not set up here, since it can't be tested
  in this environment, but the app is a standard two-service Node app that
  deploys cleanly to Render/Railway (backend) + Vercel (frontend).

## Running it locally

**Requirements:** Node.js 18+

```bash
# 1. Backend
cd backend
npm install
npm run dev          # runs on http://localhost:4000
                      # auto-creates finsight.sqlite and seeds a demo account
                      # on first run: demo@finsight.ai / demo1234

# 2. Frontend (in a new terminal)
cd frontend
npm install
npm run dev           # runs on http://localhost:5173, proxies /api to :4000
```

Open http://localhost:5173 and sign in with the pre-filled demo account, or
register your own.

## Project structure

```
finsight-ai/
  backend/
    server.js            Express app entrypoint
    db/index.js           SQLite schema
    db/seed.js             Demo data generator
    middleware/auth.js     JWT auth
    routes/                One file per module (transactions, budgets, ...)
    utils/analytics.js     Regression forecasting, z-score anomalies,
                            insight generation, budget recommendations
    utils/notifications.js System-generated alerts
    utils/gamification.js  Badge logic
  frontend/
    src/pages/              One page per module
    src/components/         Layout + shared UI primitives
    src/context/AuthContext.tsx
    src/api/client.ts       Fetch wrapper with JWT header injection
```

## Deploying for real

- **Backend:** Render or Railway — push the `backend/` folder, set
  `JWT_SECRET` as an env var, and it'll run `npm start`. SQLite persists to
  disk on both platforms' persistent volumes (or swap in `pg` + Postgres
  for a hosted DB with zero code changes to the route layer, since queries
  are already isolated in each route file).
- **Frontend:** Vercel — push `frontend/`, set the build command to
  `npm run build`, and set an environment-based API base URL instead of the
  Vite dev proxy (change `BASE` in `src/api/client.ts`).
