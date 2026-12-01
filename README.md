# CogniPlan AI — Adaptive Goal Planning & Execution Platform

> **Production Fullstack AI SaaS & Industrial Training Capstone**  
> **Author:** Madhav Arora | **Branch:** B.Tech CSE (2023 – 2027)  
> **Deployment:** Vercel Serverless (`sin1` Singapore) + TiDB Cloud MySQL 8 (TLSv1.2) + Groq Cloud LPUs (`openai/gpt-oss-120b`)

---

## Overview

**CogniPlan AI** bridges the gap between aspirational goal creation and daily operational execution. Rather than acting as a passive text chatbot, the platform connects structured LLM planning directly to persistent relational state with **Human-in-the-Loop** proposal review, **ACID-transactional scheduling**, deterministic schedule deviation monitoring, **3-column drag-and-drop Kanban execution**, **Pomodoro focus logging**, and **1-click PDF roadmap exports**.

---

## System Architecture

```mermaid
flowchart TD
    User["Browser Client (React 19 + Vite 8)"]
    API["Express 5 API Gateway (Vercel Serverless - sin1)"]
    Auth["JWT + Bcrypt Auth Middleware"]
    AI["AI Adapter (Groq LPU: openai/gpt-oss-120b)"]
    Dev["Deterministic Deviation & Gamification Engines"]
    DB[("Cloud MySQL 8 / TiDB Serverless (TLSv1.2 + ACID Pool)")]

    User -- "HTTPS + Bearer JWT" --> API
    API --> Auth
    Auth --> AI
    Auth --> Dev
    AI -- "Strict JSON Schema" --> API
    Dev --> DB
    API -- "Prepared Statements & Transactions" --> DB
```

---

## Key Features

1. **AI Goal Decomposition & Live Streaming Runner**
   - Uses `openai/gpt-oss-120b` on Groq Cloud LPUs (`response_format: json_object`) to synthesize 2–8 progressive milestone phases and calibrated tasks.
   - Real-time **AI Plan Streaming Runner** (`AIGenerationLoader.jsx`) with elapsed timer and pipeline stage updates.
   - **Human-in-the-Loop Staging:** Edit task titles, adjust durations, or add/remove items before committing to the database.
2. **ACID-Transactional Persistence & Dual-Driver DB**
   - Custom `withTransaction()` engine wraps multi-step AI plan approvals and adaptive replans in atomic `COMMIT` / `ROLLBACK` blocks.
   - Dual-driver support (`DB_DRIVER=mysql` | `sqlite`) with `mysql2` connection pooling, `TLSv1.2` SSL, and composite performance indexes.
3. **Interactive Kanban Board & Pomodoro Focus Timer**
   - HTML5 3-column Drag & Drop (`Pending` -> `In Progress` -> `Completed`) with **Optimistic UI (0ms feedback)** and Kanban/List view toggle.
   - Built-in **Pomodoro Focus Timer** (`FocusTimerModal.jsx`) logging `actual_minutes` directly to `progress_logs`.
4. **7-Day Execution Velocity & Direct PDF Export**
   - Custom zero-bloat **7-Day Velocity Bar Chart** aggregating daily focus minutes and completed sessions.
   - Lazy-loaded (`jsPDF`) **1-Click & Auto-Download PDF Roadmap Export** (`pdfExporter.js`) with zero initial bundle overhead.
5. **Deterministic Deviation Monitoring & Gamification**
   - Flags overdue tasks and velocity slippage; generates adaptive reschedule & task-split proposals.
   - Idempotent XP engine (`+30` Goal, `+40` Plan Approval, `+20` Task, `+50` Milestone, `+100` Goal Complete), streaks, and achievement badges.

---

## Engineering Decisions & Trade-Offs

- **Modular Monolith over Microservices:** Keeps ACID transactions across goals, milestones, tasks, and XP atomic with zero inter-service network latency.
- **Prepared Statements (`mysql2`) over Heavy ORMs:** Eliminates ~30–50MB ORM binary cold starts on Vercel Serverless, avoids N+1 queries, and guarantees SQL injection safety.
- **In-House Adapter Pattern (`aiAdapter.js`) over LangChain:** Avoids framework bloat and enforces deterministic JSON schema outputs with sub-7s LPU latency.
- **Vercel `sin1` Region + 1-Query Fast-Path DB Init:** Aligns serverless compute to the same Singapore AWS region as TiDB Cloud, reducing query round-trips from ~250ms to <2ms.
- **Code-Split Dynamic PDF Export:** Lazy-loads `jsPDF` on demand so the initial client bundle stays lightweight.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Vanilla CSS3 (Glassmorphic Design System), Lucide React |
| **Backend** | Node.js, Express 5 (`server.js` Serverless + Local HTTP), `bcryptjs`, `jsonwebtoken` |
| **Database** | Cloud MySQL 8 (TiDB Serverless with `TLSv1.2`), `mysql2` Connection Pool, SQLite3 fallback |
| **AI Inference** | Groq Cloud LPUs (`openai/gpt-oss-120b`), Ollama local fallback, Heuristic fallback |
| **Deployment** | Vercel (`sin1` region, `@vercel/node` + `@vercel/static-build`) |

---

## Local Setup & Verification

1. **Backend:**
   ```bash
   cd backend
   cp .env.example .env   # Fill DB & GROQ_API_KEY credentials
   npm install
   npm run dev            # Runs on http://localhost:5000
   ```
2. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev            # Runs on http://localhost:5173
   ```
3. **Database Transaction & Rollback Test:**
   ```bash
   cd backend
   node tests/test_transactions.js
   ```
