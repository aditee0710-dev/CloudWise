# CloudWise – ABES Cloud Cost Advisor

**Student:** Aditi Tiwari | **Roll Number:** `2500320100075` | **Subject:** Fundamental Cloud Computing (`25VA302`) | **Problem Statement:** 2

---

## 1. Project Overview

CloudWise helps startups select cloud models, compare monthly costs, and simulate elastic traffic scaling.

---

## 2. System Parameters

All pricing and capacity rules live in a single centralized config file: [`backend/config/rateCard.js`](backend/config/rateCard.js). All calculations use the **fictional ABES Cloud rate card** in Indian Rupees (₹). No real AWS, Azure, or GCP pricing is used.

| Parameter | Mandatory Value |
| :--- | :--- |
| Target utilisation | `70%` (`0.70`) |
| Minimum instances | `1` at every hour |
| Scale-up delay | `1 hour` (newly requested instances serve traffic starting the next hour) |
| Billing month | `30 days = 720 hours` |

### ABES Cloud Rate Card

| Service | Configuration | Rate |
| :--- | :--- | :--- |
| **IaaS – Small VM** | 100 req/s nominal (70 req/s @ 70%) | `₹4 / hour` |
| **IaaS – Medium VM** | 200 req/s nominal (140 req/s @ 70%) | `₹8 / hour` |
| **IaaS – Large VM** | 400 req/s nominal (280 req/s @ 70%) | `₹16 / hour` |
| **Reserved IaaS** | Peak-sized commitment, 720 hrs/month | `40% discount` |
| **PaaS – App Instance** | 150 req/s nominal (105 req/s @ 70%), +1 step | `₹6 / hour` |
| **SaaS** | Unlimited compute capacity | `₹150 / user / month` |
| **On-Premise Server** | 400 req/s nominal (280 req/s @ 70%) | `₹2,40,000` amortized over `36 months` + `₹3,000/mo` power & maintenance |
| **Storage** | Block/Object storage | `₹2 / GB-month` |
| **Data Transfer Out** | Outbound internet egress | `₹5 / GB` |

### Core Formulas

```text
requiredInstances = max(1, ceil(requestsPerSecond / (instanceCapacity × 0.70)))
IaaS On-Demand    = sum(hourlyInstances[0..23] × hourlyRate) × 30
Reserved IaaS     = peakInstances × (hourlyRate × 0.60) × 720
PaaS              = sum(hourlyInstances[0..23] × ₹6) × 30
SaaS              = users × ₹150
On-Premise        = servers × ((₹2,40,000 / 36) + ₹3,000)
Storage           = storageGB × ₹2
Data Transfer Out = dataOutGB × ₹5
```

### Billing Assumptions
- Months are normalized to 30 days (720 hours).
- Storage and outbound transfer are added to IaaS On-Demand, Reserved IaaS, PaaS, and On-Premise for apples-to-apples comparison; SaaS bundles compute, storage, and transfer into the `₹150/user/month` fee.
- Reserved IaaS reserves peak hourly required instances for all 720 hours to guarantee zero SLA breaches.
- Elasticity billing reflects running (available) instances each hour, with a 1-hour scale-up delay and immediate scale-down when demand falls.

---

## 3. Technical Architecture

![CloudWise System Architecture](docs/architecture.png)

- **Frontend (`frontend/`)**: React 18 + Vite, Tailwind CSS (Warm Ivory `#FBF8F3`, Deep Navy `#0F2744`, Teal `#0D9488`), React Router v6, Recharts, Lucide React, Axios, and client-side PDF generation (`jsPDF` + `jspdf-autotable`).
- **Backend (`backend/`)**: Node.js + Express.js stateless REST API exposing `/health`, `/api/config`, `/api/estimate`, and MongoDB-backed `/api/scenarios` endpoints.
- **Database**: MongoDB Atlas M0 free tier via Mongoose ODM. Persistent `Scenario` documents store workload inputs, recommendations, full cost breakdowns, elasticity results, and break-even curves.
- **Bonus Features Included**:
  1. **Break-Even Chart** (Month 0–48 cumulative cash outlay vs upfront capex).
  2. **Mixed Reserved + On-Demand Plan** (sweeps every integer reserved base `0..peak` to find the cheapest combination).
  3. **PDF Report Export** (downloads branded report with embedded traffic & cost charts).

---

## 4. Proof of Zero Cost

Every service used to build, host, and run CloudWise operates on a permanent **₹0 free tier** requiring **no credit or debit card**:

| Component | Service & Tier | Cost | Card Required? |
| :--- | :--- | :--- | :--- |
| Source Control & CI/CD | GitHub Public Repository | `₹0 / mo` | No |
| Frontend Hosting | Vercel Hobby Free Tier (100 GB bandwidth) | `₹0 / mo` | No |
| Backend Hosting | Render Free Web Service (750 hrs/mo) | `₹0 / mo` | No |
| Database | MongoDB Atlas M0 Sandbox (512 MB shared) | `₹0 / mo` | No |
| PDF Export & Charts | Client-side `jsPDF` + `Recharts` (no paid APIs) | `₹0 / mo` | No |
| Fonts & Icons | Google Fonts + Lucide React (open source) | `₹0 / mo` | No |
| **Total Monthly Cost** | | **₹0 / month** | **No** |

---

## 5. Scaling to 800 Users

For a realistic **800-user College ERP workload** (sample template in `backend/config/templates.js`):
- **Concurrency & Traffic**: Overnight load drops to `5–18 req/s`, morning logins spike to `320 req/s` (09:00), afternoon exams hit `260 req/s` (14:00), average ≈ `119.5 req/s`.
- **Stateless Horizontal Scaling**: Express API holds zero session state or in-memory scenario caches. Multiple containers can sit behind Render/load-balancer auto-scaling without losing saved scenarios (all state lives in MongoDB Atlas).
- **Database Sizing**: Each saved scenario document is ~`12–18 KB`. Even **1,000+ scenarios** consume less than **20 MB** — under 4% of MongoDB Atlas M0's **512 MB** quota.
- **Compute Cost Behavior**: Using the ABES rate card, elastic scaling cuts idle overnight instance-hours compared to fixed peak provisioning, while Mixed Reserved + On-Demand reduces costs even further by covering base traffic with 40%-discounted reserved instances.
- **Performance Guardrails**: `POST /api/estimate` executes pure deterministic O(24) math in `< 2 ms`, and scenario list responses strip heavy 49-point break-even arrays (`-breakEvenAnalysis.series`) to keep payloads fast on mobile networks.

---

## 6. Setup and API Documentation

### Local Installation

```bash
# 1. Clone repository
git clone https://github.com/<your-username>/CloudWise.git
cd CloudWise

# 2. Install backend & frontend dependencies
npm --prefix backend install
npm --prefix frontend install

# 3. Configure environment variables
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit backend/.env and paste your MongoDB Atlas M0 MONGODB_URI

# 4. Run automated backend tests
npm --prefix backend test

# 5. Start backend (Terminal 1 - http://localhost:5000)
npm --prefix backend run dev

# 6. Start frontend (Terminal 2 - http://localhost:5173)
npm --prefix frontend run dev
```

### Environment Variables

| File | Variable | Purpose |
| :--- | :--- | :--- |
| `backend/.env` | `PORT` | Backend port (default `5000`) |
| `backend/.env` | `MONGODB_URI` | MongoDB Atlas M0 SRV connection string |
| `backend/.env` | `CORS_ORIGINS` | Allowed frontend origins (comma-separated) |
| `backend/.env` | `ALLOW_VERCEL_PREVIEWS` | Set `true` on Render to allow `*.vercel.app` previews |
| `frontend/.env` | `VITE_API_BASE_URL` | Empty locally (Vite proxy); Render URL on Vercel |

### REST API Endpoints

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Returns `status`, `roll_no`, `problem`, real Git `commit`, and DB state | `200` |
| `GET` | `/api/config` | Returns centralized ABES rate card, templates, and decision rules | `200` |
| `POST` | `/api/estimate` | Validates workload JSON & returns recommendations, costs, elasticity, break-even, and mixed plan | `200`, `400` |
| `POST` | `/api/scenarios` | Recomputes server-side and saves scenario in MongoDB Atlas | `201`, `400`, `503` |
| `GET` | `/api/scenarios` | Lists all saved scenarios (newest first) | `200`, `503` |
| `GET` | `/api/scenarios/:id` | Retrieves a single scenario by ObjectId | `200`, `400`, `404`, `503` |
| `DELETE` | `/api/scenarios/:id` | Deletes a scenario by ObjectId | `200`, `400`, `404`, `503` |
| `POST` | `/api/scenarios/compare` | Side-by-side comparison for `{ "idA": "...", "idB": "..." }` | `200`, `400`, `404`, `503` |

#### Example: `GET /health`
```json
{
  "status": "ok",
  "roll_no": "2500320100075",
  "problem": 2,
  "commit": "a1b2c3d",
  "database": { "connected": true, "state": "connected", "configured": true }
}
```

#### Example: `POST /api/estimate` Request
```json
{
  "appName": "ABES Campus ERP",
  "users": 800,
  "workloadType": "campus-portal",
  "traffic": [12,8,6,5,8,18,45,95,210,320,290,240,160,230,260,220,175,130,95,70,55,42,28,16],
  "storageGB": 250,
  "dataOutGB": 400,
  "osControlRequired": false,
  "dataOnCampus": true,
  "isPublicFacing": true,
  "sharedBySimilarOrgs": false,
  "iaasTier": "auto"
}
```

### Deployment (Vercel + Render + MongoDB Atlas)

1. **MongoDB Atlas M0**: Create a free M0 cluster → Database Access (create user) → Network Access (`0.0.0.0/0` for Render dynamic IPs) → Copy SRV URI.
2. **Render (Backend)**: Push repo to GitHub → New Web Service (or Blueprint using `render.yaml`) → Root directory: `backend` → Add `MONGODB_URI` and `CORS_ORIGINS=<your-vercel-url>`.
3. **Vercel (Frontend)**: Import GitHub repo → Root directory: `frontend` → Framework: Vite → Add `VITE_API_BASE_URL=<your-render-url>` → Deploy.

---

## 7. Important Links

- **GitHub Repository:** `https://github.com/<your-username>/CloudWise` *(update after pushing)*
- **Live Frontend (Vercel):** `https://<your-project>.vercel.app` *(update after deploy)*
- **Live Backend API (Render):** `https://<your-service>.onrender.com` *(update after deploy)*
- **Health Check Endpoint:** `https://<your-service>.onrender.com/health`

---

## 8. Declaration and AI Tools Used

I, **Aditi Tiwari** (Roll Number: `2500320100075`), B.Tech CSE 2nd Year student at **ABES Engineering College**, declare that this CloudWise project has been prepared and tested for the Fundamental Cloud Computing (`25VA302`) hackathon submission (Problem Statement 2).

**AI Tools Used:**
- AI coding assistant (**Antigravity / Gemini**) was used to scaffold the full-stack React + Node.js + MongoDB codebase, implement automated unit/API tests, generate the system architecture diagram (`docs/architecture.png`), and draft technical documentation.
- All business logic, ABES Cloud rate card parameters, mandatory calculation formulas, recommendation rules, and test results have been verified against the project specification.
