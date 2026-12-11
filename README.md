# Agentic Support AI

A full-stack, multi-agent customer support system built with **LangGraph**, **FastAPI**, **Next.js (TypeScript)**, **Qdrant RAG**, **Groq LLM**, and **PostgreSQL (NeonDB)**.

Every support ticket is processed through a stateful multi-agent pipeline—analyzing intent, planning resolution steps, retrieving grounded knowledge, executing tools, and running quality/guardrail evaluations—with real-time workflow trace visualization in the UI.

---

## Architecture

### Backend (`app/`)
- **Multi-Agent Orchestration (`app/graphs/ticket_flow.py`, `app/agents/`)**:
  - `analyzer.py`: Classifies category, urgency, sentiment, and tool requirements.
  - `planner.py`: Formulates simple, moderate, or complex resolution strategies.
  - `supervisor.py`: Reviews plans, delegates tasks, and handles reflection/iteration.
  - `retriever.py`: Queries Qdrant vector storage for grounded support context.
  - `decision.py`: Routes between `auto_resolve`, `use_tools`, and `escalate`.
  - `responder.py`: Drafts responses with tool execution (`check_account_status`, `search_knowledge`, payment/refund tools).
  - `evaluation.py`: Runs quality scoring and guardrail checks before delivery.
- **API Layer (`app/api/`)**:
  - `auth.py`: JWT authentication (`POST /auth/signup`, `POST /auth/login`, `POST /auth/google`).
  - `tickets.py`: Ticket creation & agent execution (`POST /tickets/`), paginated history (`GET /tickets/`), and ticket details (`GET /tickets/{ticket_id}`).
- **Data & Embeddings (`app/core/`, `app/models/`)**:
  - **PostgreSQL (NeonDB)** via SQLAlchemy ORM (`users` and `tickets` tables).
  - **Qdrant Cloud** for RAG vector search (`knowledge_base` collection, 384-dim).
  - **Configurable Embeddings** (`EMBEDDING_PROVIDER` env var):
    - `fastembed` *(default)*: Lightweight ONNX Runtime (`BAAI/bge-small-en-v1.5`), optimized for 512 MB RAM environments like Render Free Tier.
    - `sentence-transformers`: Optional PyTorch encoder (`all-MiniLM-L6-v2`).

### Frontend (`frontend/`)
- **Next.js App Router + TypeScript + Tailwind CSS**
- **Authentication**:
  - Responsive split-screen `/login` and `/signup` pages with client-side validation and password strength meter.
  - **Google Social Login** powered by [`social-auth-kit`](https://www.npmjs.com/package/social-auth-kit) (`verifyGoogleToken` in `/api/auth/google`), exchanged for a backend JWT.
- **Support Dashboard (`/dashboard`)**:
  - Collapsible, paginated ticket history sidebar backed by NeonDB (`GET /tickets/`).
  - Sequential **Workflow Trace** cards (`01 · Analyzer` → `02 · Planner & Supervisor` → `03 · Decision & Tools` → `04 · Evaluator`) with expandable metadata dropdowns and a **Workflow: On/Off** toggle.
  - Toast notifications via `sonner`.

---

## Project Structure

```text
Agentic-Support-AI/
├── app/
│   ├── agents/          # Analyzer, Planner, Supervisor, Retriever, Decision, Responder
│   ├── api/             # FastAPI routers (auth, tickets)
│   ├── core/            # LLM, Qdrant, Security, Evaluation, Tools, Logger
│   ├── db/              # SQLAlchemy session & dependencies
│   ├── graphs/          # LangGraph state machine (ticket_flow.py)
│   ├── models/          # User & Ticket ORM models
│   ├── schemas/         # Pydantic request/response schemas
│   └── main.py          # FastAPI app, lifespan, CORS, health & system info
├── frontend/            # Next.js 16 + TypeScript + Tailwind CSS UI
├── tests/               # Pytest API test suite
├── Dockerfile           # Python 3.11 container image
├── docker-compose.yml   # Local API + PostgreSQL + Qdrant stack
├── ruff.toml            # Ruff linter configuration
└── requirements.txt     # Python dependencies
```

---

## Local Setup & Run

### 1. Backend
```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

Create `.env` in the root directory:
```env
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
QDRANT_URL=https://your-qdrant-cluster-url
QDRANT_API_KEY=your_qdrant_api_key
GROQ_API_KEY=your_groq_api_key
JWT_SECRET_KEY=your_jwt_secret_key
# Optional: "fastembed" (default, low-RAM) or "sentence-transformers"
EMBEDDING_PROVIDER=fastembed
```

Start the API server:
```powershell
uvicorn app.main:app --reload
```
- Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 2. Frontend
```powershell
cd frontend
npm install
```

Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

Start the Next.js dev server:
```powershell
npm run dev
```
- App URL: `http://localhost:3000`

### 3. Docker Compose (All-in-One Local Stack)
```powershell
docker compose up --build
```

---

## Testing & CI/CD

### Linting & Formatting (Ruff)
```powershell
ruff check .
ruff format --check .
```

### Backend Tests (Pytest)
```powershell
pytest -v
```

### Frontend Build & Typecheck
```powershell
cd frontend
npm run build
```

---

## Deployment
- **Backend (Render)**:
  - Build: `pip install -r requirements.txt`
  - Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  - Env Vars: `DATABASE_URL`, `QDRANT_URL`, `QDRANT_API_KEY`, `GROQ_API_KEY`, `JWT_SECRET_KEY`
- **Frontend (Vercel)**:
  - Root Directory: `frontend`
  - Env Vars: `NEXT_PUBLIC_API_URL` (Render URL), `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_ID`
