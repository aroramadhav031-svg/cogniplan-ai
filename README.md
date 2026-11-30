# Personal Productivity and Goal Planning Management System

> **Six Months Industrial Training Project Prototype (Phase 1)**  
> **Student:** Madhav Arora | **University Roll No:** 2331233  
> **Batch:** 2023 - 2027 | **Branch:** Bachelor of Technology in CSE  
> **Under the Guidance of:** Shivani  
> **Institution:** Global Group of Institutes, Amritsar (July - December, 2026)

---

## 🚀 Overview

**CogniPlan AI** is an AI-assisted personal productivity and goal planning management system designed to bridge the gap between initial plan creation and actual execution reality. Rather than functioning as a standalone text chatbot, the application connects AI recommendations directly to persistent application state with strict **Human-in-the-Loop** verification, deterministic deviation monitoring, and adaptive replanning.

---

## 🌟 Key Features Implemented in Phase 1

### 1. User Authentication & Isolation

- User registration and login with bcrypt password hashing and JSON Web Tokens (JWT).
- Complete workspace isolation ensuring users only access their personal goals and tasks.
- Instant 1-Click Demo Login (`madhav@example.com` / `password123`) for evaluation.

### 2. Goal & Milestone Lifecycle

- High-level goal definition: title, detailed scope, target completion dates, priority levels, and weekly time constraints.
- Hierarchical milestone decomposition dividing objectives into logical, reviewable phases.

### 3. AI Planning Engine & Proposal Review (Human-in-the-Loop)

- Generates structured milestones and executable tasks with realistic effort estimations (minutes) and suggested due dates based on weekly hour budgets.
- Strict JSON schema validation before presenting proposals to the user.
- **Plan Review Dialog**: Allows editing task titles, adjusting time estimates, adding custom tasks, or deleting items before approving.
- Persists only user-approved items into the database within an ACID transaction.

### 4. Task Board & Execution Tracking

- Daily execution board categorized by status: `Pending`, `In Progress`, `Completed`, `Overdue`.
- Direct 1-click status transitions and effort logging.
- **Simulate Overdue Action**: Built specifically for university evaluation and local demonstrations (as documented in Synopsis Chapter 1.15 and 6.6) to test deviation triggers immediately.

### 5. Deterministic Progress & Deviation Engine

- Computes real-time execution velocity, completion ratios, and overdue task counters.
- Deterministic deviation triggers: flags goals where tasks are overdue or progress is lagging behind elapsed schedule time.
- Triggers high-visibility warning banner: **"Execution Deviation Detected — Replan Required"**.

### 6. AI-Assisted Adaptive Replanning

- Analyzes progress friction and overdue workload.
- Generates intelligent reschedule proposals (shifting overdue tasks forward into upcoming available windows).
- Suggests decomposing oversized tasks (>120 minutes) into focused sessions to reduce friction.
- User reviews proposed date shifts and subtask splits with 1-click application.

### 7. Gamification Module

- XP progression system:
  - `+30 XP` for creating a goal
  - `+40 XP` for reviewing and approving an AI plan
  - `+20 XP` for completing each task
  - `+50 XP` for completing a milestone
  - `+100 XP` for completing a full goal
  - `+50 XP` for approving an adaptive replan
- Level formula: $\text{Level} = \lfloor\sqrt{\text{Total XP} / 50}\rfloor + 1$.
- Streak tracker monitoring consecutive active days.
- Unlocked achievement badges: _Architect_, _Action Hero_, _On Fire_, _Agile Mindset_, _Milestone Crusher_.

---

## 🛠️ Technology Stack

| Layer          | Technology                              | Purpose                                                          |
| -------------- | --------------------------------------- | ---------------------------------------------------------------- |
| **Frontend**   | React 18, Vite                          | Component-based interface, responsive dashboard & modals         |
| **Styling**    | Vanilla CSS3 (Custom Design System)     | Glassmorphic dark aesthetic, typography, micro-animations        |
| **Backend**    | Node.js, Express.js                     | Modular REST API, auth middleware, business validation           |
| **Database**   | SQLite (Prototype) / MySQL (Production) | Relational store with foreign keys (`schema.mysql.sql` included) |
| **AI Adapter** | Heuristic Engine + Ollama/LLM ready     | Structured plan proposal generation & adaptive replanning        |
| **Icons**      | Lucide React                            | Modern vector iconography                                        |

---

## 📁 Project Directory Structure

```
c:/Newfolder/
├── backend/
│   ├── .env                   # Configuration for Port, JWT & Ollama (qwen2.5:7b)
│   ├── database/
│   │   ├── schema.mysql.sql   # Exact MySQL schema for college report
│   │   └── productivity.db    # SQLite database file
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js          # Database connection & table setup
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── goalController.js
│   │   │   ├── taskController.js
│   │   │   ├── aiController.js # Handles Ollama plan/replan & status
│   │   │   ├── progressController.js
│   │   │   └── gamificationController.js
│   │   ├── middleware/
│   │   │   └── auth.js        # JWT verification middleware
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── goalRoutes.js
│   │   │   ├── taskRoutes.js
│   │   │   ├── aiRoutes.js    # Routes including /api/ai/status
│   │   │   ├── progressRoutes.js
│   │   │   └── gamificationRoutes.js
│   │   ├── services/
│   │   │   ├── aiAdapter.js   # Local Ollama (Qwen 2.5) with Heuristic Fallback
│   │   │   ├── deviationEngine.js # Deterministic deviation detection
│   │   │   └── gamificationEngine.js # XP, levels, streaks, badges
│   │   └── server.js          # Express app bootstrap (Port 5000)
│   ├── tests/
│   │   └── test_api.js        # Automated end-to-end integration test
│   └── e.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx     # Header & gamification HUD
│   │   │   ├── KPICards.jsx   # Overview metrics
│   │   │   ├── DeviationBanner.jsx # Deviation alert & replan trigger
│   │   │   ├── GoalList.jsx   # Goal cards & plan buttons
│   │   │   ├── TaskBoard.jsx  # Execution Kanban & overdue simulator
│   │   │   ├── GamificationView.jsx # Badges & XP history
│   │   │   ├── CreateGoalModal.jsx # Goal constraint input with AI loader
│   │   │   ├── AIProposalModal.jsx # Human-in-the-loop review with Model badge
│   │   │   ├── ReplanModal.jsx # Adaptive replanning adjustments
│   │   │   └── AuthScreen.jsx # Login, Register & Demo button
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── services/
│   │   │   └── api.js         # Frontend API client
│   │   ├── App.jsx
│   │   ├── index.css          # Custom modern CSS design system
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js         # Configured proxy to backend :5000
│   └── package.json
└── README.md
```

---

## ⚡ How to Run Locally

### 1. Prerequisites

- Node.js (v18 or higher)
- modern desktop web browser (Chrome, Edge, Firefox)

### 2. Start the Backend API Server

```bash
cd backend
npm install
npm start
```

_Backend runs on `http://localhost:5000`._

### 3. Run Automated Integration Tests

In a separate terminal:

```bash
cd backend
npm test
```

_Runs the full 9-step automated test suite (Auth → Goals → AI Planning → Human Approval → Task Execution → Deviation Simulation → AI Adaptive Replan)._

### 4. Start the Frontend Application

```bash
cd frontend
npm install
npm run dev
```

_Frontend runs on `http://localhost:5173`._

---

## 🎯 Step-by-Step Local Demonstration Walkthrough

_(Matching Synopsis Chapter 1.15 & Chapter 6.6)_

1. Open `http://localhost:5173` in your browser.
2. Click **⚡ Instant Demo Login (Madhav Arora)**.
3. On the **Dashboard**, view your active goals, completion rates, and the gamification HUD showing your current level and active streak.
4. Click **+ New Goal**:
   - Title: `Complete 12-Week Full Stack Roadmap`
   - Weekly Hours: `12`
   - Click **Generate AI Plan & Schedule**.
5. Inspect the **AI Plan Proposal Review** modal:
   - Notice the AI breakdown into 4 phases with effort estimates.
   - Edit any task title or estimate to experience **Human-in-the-Loop** control.
   - Click **Approve Plan & Persist Tasks**.
6. Switch to the **Task Board** tab:
   - Click the checkmark on any task to complete it and earn **+20 XP**.
   - Notice your XP counter, streak, and level update in real-time.
7. Click **Simulate Overdue** on another task to simulate falling behind schedule.
8. Switch back to the **Dashboard**:
   - The red/amber **"Execution Deviation Detected"** banner appears!
   - Click **Review AI Adaptive Replan**.
9. In the Replan modal:
   - Review the explanation of why deviation occurred.
   - Review suggested new dates and task decomposition splits.
   - Click **Approve & Apply AI Replan (+50 XP)**.
10. Open the **Gamification & Badges** tab to see your unlocked achievements (_Architect_, _Action Hero_, _Agile Mindset_) and XP event history log.
