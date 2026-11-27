# VenueMate AI — Agentic Event & Venue Booking Platform

> **An enterprise-grade, full-stack, Agentic AI-powered platform for searching, discovering, quoting, and reserving extraordinary event venues.**

VenueMate AI pairs **conversational AI agent orchestration (LangGraph + Gemini)** with **deterministic ACID transactional safety (FastAPI + PostgreSQL)** and **hybrid semantic vector search (ChromaDB)**, safeguarded by a **mandatory Human-in-the-Loop (HITL) approval gate**.

---

## 🏛️ Master System Architecture

VenueMate AI is structured into three strictly decoupled layers:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             PRESENTATION LAYER                              │
│   React 19 + TypeScript 6 + Tailwind CSS 4 + Vite Single-Page Application   │
├───────────────────┬────────────────────┬─────────────────┬──────────────────┤
│ Customer Explorer │ AI Concierge Chat  │  Host Portal    │   Admin Audit    │
│  - Vibe Filters   │  - Streaming Flow  │  - Slot Manager │   - Volume KPIs  │
│  - Slot Calendar  │  - Reasoning Pills │  - Request Reg. │   - Audit Trail  │
│  - Instant Quotes │  - Interactive HITL│  - ACID Confirm │   - Telemetry    │
└───────────────────┴─────────▲──────────┴─────────────────┴──────────────────┘
                              │ HTTP / JSON (via Nginx / Vite Proxy)
┌─────────────────────────────▼───────────────────────────────────────────────┐
│                             BACKEND ENGINE                                  │
│                FastAPI + Python 3.12/3.14 + Pydantic v2                     │
├───────────────────┬────────────────────┬─────────────────┬──────────────────┤
│ REST Endpoints    │ Deterministic Svc  │ Pydantic Guards │ Concurrency Lock │
│  - /venues        │  - Quote Calculator│  - Schemas      │  - SELECT FOR    │
│  - /bookings      │  - Slot Validator  │  - Input Sanit. │    UPDATE        │
│  - /chat          │  - Booking Engine  │  - Type Bounds  │  - Zero Overlap  │
└─────────▲─────────┴─────────▲──────────┴─────────────────┴────────▲─────────┘
          │                   │                                     │
┌─────────▼───────────────────▼──────────┐              ┌───────────▼─────────┐
│           AGENTIC AI SWARM             │              │  PERSISTENCE TIER   │
│   LangGraph 0.2 + Google Gemini API    │              │  Relational + Vector│
├────────────────────────────────────────┤              ├─────────────────────┤
│ 1. Intent & Spec Extraction Node       │              │ PostgreSQL 16       │
│ 2. Semantic Discovery Node (ChromaDB)  │              │ - Venues & Amenities│
│ 3. Deterministic Quotation Node (Tool) │              │ - Availability Slots│
│ 4. Tentative Draft Reservation Node    │              │ - Confirmed Bookings│
│ 5. Human-in-the-Loop Gate (interrupt)  ├──────────────┤ ChromaDB Server     │
│ 6. ACID Finalize Booking Node (Resume) │              │ - venues_semantic   │
│ 7. Conversational Response Synthesizer │              │ - 128-Dim Cosine    │
└────────────────────────────────────────┘              └─────────────────────┘
```

---

## ⚡ Core Architectural Guarantees

1. **Zero Hallucinated Pricing & Availability**:
   - The AI agent **never calculates prices** or mutates booking records directly.
   - All financial figures and calendar availability checks are delegated to pure, deterministic backend Python services via structured tool calls.
2. **Mandatory Human-in-the-Loop (HITL) Gate**:
   - The LangGraph state graph **halts on an `interrupt()`** before any reservation is finalized.
   - The user must explicitly inspect the itemized draft proposal card and approve or reject it before the graph resumes and commits the database transaction.
3. **Pessimistic Concurrency Locking**:
   - Prevents double-booking race conditions by executing `SELECT ... FOR UPDATE` over availability slots within an ACID PostgreSQL transaction.
4. **Hybrid Semantic + Relational Search**:
   - Combines vector embeddings (semantic vibe similarity) with relational filters (city, guest capacity range, max hourly rate) in a single query.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript 6 (Verbatim Module Syntax), Tailwind CSS 4, Vite 8, Lucide React |
| **Backend** | FastAPI, Python 3.12/3.14, SQLAlchemy 2.0 (Asyncio), Alembic, Pydantic v2 |
| **Agentic AI** | LangGraph 0.2+, LangChain 1.5+, Google Gemini 2.0, `text-embedding-004` |
| **Databases** | PostgreSQL 16 (Relational Source of Truth), ChromaDB (Semantic Vector Store) |
| **Infrastructure** | Docker, Multi-Stage Dockerfiles, Nginx 1.27 Alpine, Docker Compose |

---

## 🤖 Multi-Agent Workflow State Diagram

```
                 User Event Request
                         │
                         ▼
             [extract_requirements]
            (Extracts specs, vibes)
                         │
                         ▼
                    [discovery]
           (ChromaDB semantic search)
                         │
                         ▼
                      [quote]
         (Deterministic calculation tool)
                         │
                         ▼
                  [prepare_draft]
         (Creates draft: PENDING_APPROVAL)
                         │
                         ▼
              [human_approval_gate]
             ══════════════════════════
             ⏸️ HALTS ON interrupt()
             Awaiting Human Decision
             ══════════════════════════
                         │
        ┌────────────────┴────────────────┐
        │ Decision: "approved"            │ Decision: "rejected"
        ▼                                 ▼
[finalize_booking]                [finalize_booking]
(Pessimistic DB lock,             (Cancels draft,
 status: CONFIRMED)                releases slot)
        │                                 │
        └────────────────┬────────────────┘
                         ▼
               [synthesize_response]
             (Outputs ticket & code)
                         │
                         ▼
                     [  END  ]
```

---

## 🗄️ Database Entity-Relationship (ER) Design

```
┌─────────────────────────┐         ┌─────────────────────────┐
│         venues          │         │        amenities        │
├─────────────────────────┤         ├─────────────────────────┤
│ id (UUID, PK)           │◄────┐   │ id (UUID, PK)           │◄────┐
│ name (VARCHAR)          │     │   │ name (VARCHAR)          │     │
│ slug (VARCHAR, UNIQUE)  │     │   │ slug (VARCHAR, UNIQUE)  │     │
│ city, state, postal     │     │   │ category, icon          │     │
│ capacity_min, max       │     │   └─────────────────────────┘     │
│ price_per_hour          │     │                                   │
│ base_booking_fee        │     │   ┌─────────────────────────┐     │
│ cleaning_fee            │     │   │     venue_amenities     │     │
│ rating, reviews_count   │     │   ├─────────────────────────┤     │
│ is_active (BOOLEAN)     │     └───┤ venue_id (FK)           │     │
└───────────┬─────────────┘         │ amenity_id (FK)         │─────┘
            │ 1:N                   └─────────────────────────┘
            │
            ├─────────────────────────────────────────┐
            │ 1:N                                     │ 1:N
┌───────────▼─────────────┐               ┌───────────▼─────────────┐
│   availability_slots    │               │        bookings         │
├─────────────────────────┤               ├─────────────────────────┤
│ id (UUID, PK)           │               │ id (UUID, PK)           │
│ venue_id (FK)           │               │ venue_id (FK)           │
│ date (DATE)             │               │ booking_code (UNIQUE)   │
│ start_time (TIME)       │               │ status (ENUM)           │
│ end_time (TIME)         │               │ user_email, user_name   │
│ is_available (BOOLEAN)  │               │ booking_date, window    │
└─────────────────────────┘               │ total_amount, fees      │
                                          │ notes, created_at       │
                                          └─────────────────────────┘
```

---

## 🚀 Quickstart & Deployment

### Option A: One-Command Production Docker Deployment

Ensure Docker Desktop is running, then run:

```bash
docker-compose up --build
```

This starts all 4 containerized services:
- **Frontend SPA**: [http://localhost:3000](http://localhost:3000) (or port 80)
- **FastAPI OpenAPI Swagger**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ChromaDB Vector Store**: [http://localhost:8001](http://localhost:8001)
- **PostgreSQL Database**: `localhost:5432`

---

### Option B: Local Development Setup

#### 1. Start Database Containers
```bash
docker-compose up -d postgres chromadb
```

#### 2. Backend Setup
```bash
cd backend
python -m venv .venv

# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt

# Run migrations and seed data (6 venues + 30-day availability)
python -m app.seed
python -m scripts.seed_vector_store

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```

#### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🧪 Testing & Verification Suite

The repository includes automated verification scripts for every phase:

| Verification Script | Scope Tested | Status |
|---|---|---|
| `scripts/verify_phase1.ps1` | Environment, FastAPI health endpoints, React Vite build | ✅ PASSED |
| `scripts/verify_phase2.ps1` | Relational DB models, Quotes, ACID Locking, Overlap 409 rejection | ✅ PASSED |
| `scripts/verify_phase3.ps1` | ChromaDB vector store, 128-dim embeddings, hybrid semantic queries | ✅ PASSED |
| `scripts/verify_phase4.ps1` | LangGraph agent graph, HITL interrupt gate, checkpoint state resume | ✅ PASSED |
| `scripts/verify_phase5.ps1` | React 19 SPA build, Vite reverse proxy, Customer & Concierge UI | ✅ PASSED |
| `scripts/verify_phase6.ps1` | Multi-container Docker Compose config, 17/17 tests, full E2E smoke journey | ✅ PASSED |

To run the complete test suite:
```bash
# Full Pytest Suite (17 tests)
pytest -c backend/pytest.ini -v

# Frontend TypeScript & Vite Production Compile
cd frontend && npm run build
```

---

## 📡 API Reference

### Health & Telemetry
- `GET /api/v1/health` — Application health status
- `GET /api/v1/health/db` — Live database connectivity ping

### Venues & Discovery
- `GET /api/v1/venues` — List and filter venues (city, capacity, price, amenities)
- `GET /api/v1/venues/{id}` — Full venue details, rules, and photo gallery
- `GET /api/v1/venues/{id}/slots` — Operational availability slots
- `POST /api/v1/venues/search/semantic` — Hybrid vector semantic search with ChromaDB

### Deterministic Bookings
- `POST /api/v1/bookings/quote` — Compute exact deterministic pricing schedule
- `POST /api/v1/bookings/draft` — Create tentative draft (`PENDING_APPROVAL`)
- `POST /api/v1/bookings/{id}/confirm` — ACID confirm booking with pessimistic lock
- `POST /api/v1/bookings/{id}/cancel` — Cancel reservation and release slot
- `GET /api/v1/bookings` — List all reservations with status filters

### Agentic AI Concierge & HITL
- `POST /api/v1/chat/message` — Send message to LangGraph supervisor agent
- `POST /api/v1/chat/{thread_id}/resume` — Resume interrupted graph with decision (`approved` / `rejected`)
- `GET /api/v1/chat/{thread_id}/state` — Fetch thread checkpoint state snapshot

---

## 🔒 Security & Concurrency Design

- **SQL Injection Prevention**: 100% async parameterized queries via SQLAlchemy 2.0 ORM.
- **Race Condition Prevention**: Pessimistic `SELECT ... FOR UPDATE` row-level locks on availability slots ensure zero double-booking under concurrent load.
- **Input Validation**: Strict Pydantic v2 schemas across all HTTP inputs.
- **Container Isolation**: Non-root container users (`venuemate` / `appuser`), minimal Alpine/Debian slim base images, and least privilege Nginx configurations.

---

## 📄 License
MIT © VenueMate AI Team.
