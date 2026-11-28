
<div align="center" style="background-color:#1455D9; padding:35px; border-radius:12px;">

  <h1 style="color:#FFD600;">BP | RAG PROJECT LIBRARY</h1>

  <h3 style="color:#FFFFFF;">
    Enterprise Retrieval-Augmented Generation
  </h3>

  <p style="color:#FFFFFF;">
    One Application. Two Flows. Six Production Layers.
  </p>

  <p>
    <img src="https://img.shields.io/badge/AI-ENGINEERING-FFD600?style=for-the-badge&labelColor=111111">
    <img src="https://img.shields.io/badge/RAG-PRODUCTION-1455D9?style=for-the-badge&labelColor=FFD600">
  </p>

</div>
 
# BP | RAG Project Library

<p align="center">
  <img src="https://img.shields.io/badge/BP-RAG%20PROJECT-blue?style=for-the-badge" />
  <img src="https://img.shields.io/badge/AI-ENGINEERING-yellow?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Python-FastAPI-black?style=for-the-badge" />
</p>

<h3 align="center">Internal RAG: One Application. Six Production Layers.</h3>

<p align="center">
  <b>System Design · Retrieval-Augmented Generation · Production Engineering</b>
</p>

---

## BP — Project Overview

**By Banu Priya P | AI Engineer**

An internal enterprise AI assistant that answers employee questions using approved company documents, provides source citations, and ensures users can access only the information permitted for their groups.

**One application. Two flows.**

- **INGEST:** Upload, process, chunk, embed, and index documents.
- **ASK:** Authenticate, retrieve relevant information, rerank, and generate cited answers.

The goal is simple: deliver accurate, secure, and auditable answers without hallucinating information.

---

## 01. What It Does

### The Problem

Employees spend hours searching through company policies, invoices, manuals, and internal documents.

- Traditional keyword search misses semantic meaning.
- General-purpose chatbots can generate unsupported answers.
- Sensitive documents require strict access control.
- Teams need traceable and auditable responses.

### The Solution

Ask questions in plain English and receive:

- Short, context-grounded answers.
- Citations pointing to original document chunks.
- Group-based document permissions.
- An honest "I don't know" when confidence is insufficient.

---

## 02. System Architecture — Six Production Layers

Each layer has one responsibility.

| Layer | Technology | Responsibility |
|---|---|---|
| Edge | Nginx | TLS, IP rate limiting, request size limits, security headers |
| Application | FastAPI | JWT authentication, user rate limits, answer cache, audit logging |
| Retrieval | Qdrant | BM25 + HNSW hybrid search with permission filtering |
| State | Redis + PostgreSQL | Cache, counters, queues, users, audit logs, feedback |
| Async Processing | Ingest Worker | Chunking, embeddings, document indexing |
| Observability | Prometheus + Grafana | Latency, health checks, metrics, system monitoring |

### Architecture Flow

```text
                 EMPLOYEE
                    |
                    v
              NGINX GATEWAY
                    |
                    v
              FASTAPI SERVER
                    |
          +---------+---------+
          |                   |
          v                   v
     JWT AUTH             REDIS CACHE
          |                   |
          +---------+---------+
                    |
                    v
             HYBRID RETRIEVAL
                    |
           +--------+--------+
           |                 |
           v                 v
         BM25              HNSW
           |                 |
           +--------+--------+
                    |
                    v
                RRF MERGE
                    |
                    v
             CROSS-ENCODER
                RERANKER
                    |
                    v
             CONFIDENCE GATE
                    |
                    v
               LLM ANSWER
                    |
                    v
           CITATIONS + AUDIT
                    |
                    v
                RESPONSE
```

---

## 03. One Question — Eight Steps

What happens between clicking Send and receiving an answer?

| Step | Component | Operation |
|---|---|---|
| 01 | Gateway | Nginx checks IP rate limits and request size |
| 02 | Authentication | JWT verification and user request limits |
| 03 | Cache | Checks question, user groups, and corpus version |
| 04 | Hybrid Search | BM25 and HNSW retrieve top 50 results each |
| 05 | RRF Merge | Combines search results using reciprocal rank fusion |
| 06 | Reranking | Cross-encoder evaluates candidates and selects the best 5 |
| 07 | Confidence Gate | Low-confidence results return "I don't know" |
| 08 | LLM Answer | Generates a grounded response with [1], [2] citations |

### Why These Decisions?

**BM25 + HNSW — Hybrid Retrieval**

- BM25 identifies exact codes, names, and keywords.
- HNSW identifies semantic meaning and related concepts.
- Combining both improves retrieval coverage.

**Permission Filtering — Security by Design**

Access restrictions are applied inside the retrieval query. Unauthorized chunks are never passed into the LLM context.

**Group-Aware Cache — Isolation**

Cache keys include the user's groups and corpus version. One team's cached response cannot be served to another team.

**Confidence Threshold — Safe Failure**

If the top retrieval score falls below the configured threshold of 0.3, the system skips LLM generation and returns "I don't know".

**Semaphore — Load Management**

Excessive concurrent requests receive HTTP 503 with Retry-After instead of overwhelming the application.

**Stable IDs — Idempotent Ingestion**

Uploading the same document twice should not create duplicate indexed records.

---

## 04. Build It in the Right Order

| Stage | Implementation | Why It Matters |
|---|---|---|
| 01 | Chunk and Index | Split documents into searchable pieces of approximately 900 characters |
| 02 | Hybrid Search | Combine keyword and semantic retrieval |
| 03 | RRF Merge | Combine result rankings without comparing incompatible scores |
| 04 | Reranking | Use a cross-encoder to select the most relevant five chunks |
| 05 | Confidence Gate | Reject unreliable retrieval results |
| 06 | Cited Generation | Generate answers grounded in retrieved context |
| 07 | Permission Filtering | Prevent unauthorized document retrieval |
| 08 | Cache and Rate Limits | Reduce latency, cost, and abuse |
| 09 | Evaluation | Measure Recall@k and faithfulness against known questions |

---

## 05. What Is a Citation?

A citation connects an answer to the exact document chunk supporting its claim.

### Example

**Question:** How many paid leaves do I get?

**Answer:**

You get 18 paid leaves per year [1].

Up to 6 unused days can be carried forward [1].

**Sources:**

- [1] `hr/leave.md` — Chunk 0 — Score: 0.93

### Why Citations Matter

- Employees can verify answers quickly.
- Developers can trace incorrect responses.
- Auditors can inspect the original source.
- Unsupported claims become easier to identify.

### How the Code Handles Citations

1. `build_context` numbers retrieved chunks.
2. Every chunk includes its source filename.
3. The system prompt requires source references.
4. The API returns a structured sources list containing the number, file, chunk, and score.

---

## 06. Staff Engineer's Perspective

### Retrieval Beats the Model

If the correct document chunk never reaches the prompt, even the best LLM cannot generate the correct answer.

### Failing Safely Is a Feature

"I don't know" is better than a confident but incorrect answer.

### Security Lives in the Query

Permission filters, cache isolation, and audit logs must be part of the architecture from the beginning.

### Measure Before Tuning

Evaluate every major change against a golden question set. Track Recall@k and faithfulness before releasing updates.

---

## 07. Project Structure

```text
BP-RAG/
│
├── core/
│   ├── rag.py          # Hybrid search, reranking, LLM
│   ├── ingest.py       # Chunking, embeddings, indexing
│   ├── api.py          # API endpoints, limits, caching
│   ├── auth.py         # Scrypt password hashing + JWT
│   ├── cache.py        # Redis cache + rate limiter
│   ├── db.py           # PostgreSQL tables
│   └── tasks.py        # Background ingestion worker
│
├── scripts/
│   └── create_user.py
│
├── nginx/
├── prometheus/
├── grafana/
│
├── tests/
├── eval.py
├── golden.jsonl
│
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 08. Run the Project

### Prerequisites

- Docker
- Docker Compose
- Git
- API credentials required by the configured LLM provider

### Step 1 — Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd BP-RAG
```

### Step 2 — Configure Environment Variables

```bash
cp .env.example .env
```

Update `.env` with the required credentials and configuration.

Never commit `.env` or production secrets to GitHub.

### Step 3 — Start the Application

```bash
docker compose up -d --build
```

The first startup may take additional time to download models and initialize services.

### Step 4 — Create an Admin User

```bash
docker compose exec api python \
  scripts/create_user.py admin --role admin --groups hr
```

### Step 5 — Authenticate

```bash
curl localhost/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"YOUR_PASSWORD"}'
```

Use the returned access token for authenticated requests.

### Step 6 — Ask a Question

```bash
curl localhost/api/ask \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"question":"How many paid leaves?"}'
```

### Step 7 — Upload Documents

Upload documents through the ingestion flow.

The folder name represents the access group.

- `hr` — HR team documents.
- `finance` — Finance team documents.
- `public` — Documents accessible to everyone.

---

## 09. Production Readiness

### Implemented in the Codebase

- Full RAG implementation and system design
- Hybrid retrieval architecture
- Evaluation script and tests
- Docker Compose stack
- Monitoring configuration

### Before Real Enterprise Deployment

- Configure and validate a production TLS certificate.
- Integrate company SSO.
- Define audit-log retention policies.
- Complete end-to-end deployment testing.

### Not Yet Implemented

- Streaming answers.
- Document deletion endpoint.
- Verified end-to-end production run.

**Important:** The complete stack has not yet been verified through an end-to-end execution. The presence of code and configuration does not mean every production workflow has been validated.

---

## 10. Technology Stack

<p align="center">
  <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Qdrant-DC382D?style=flat-square" />
  <img src="https://img.shields.io/badge/Redis-black?style=flat-square&logo=redis&logoColor=yellow" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/Nginx-009639?style=flat-square&logo=nginx&logoColor=white" />
  <img src="https://img.shields.io/badge/Prometheus-E6522C?style=flat-square&logo=prometheus&logoColor=white" />
  <img src="https://img.shields.io/badge/Grafana-F46800?style=flat-square&logo=grafana&logoColor=white" />
</p>

---

## 11. Engineering Principles

| Principle | Objective |
|---|---|
| Accuracy | Retrieve relevant context before generation |
| Security | Enforce access control at retrieval time |
| Reliability | Fail safely when confidence is insufficient |
| Performance | Cache responses and control concurrency |
| Traceability | Provide citations and audit records |
| Scalability | Separate ingestion from question answering |
| Observability | Monitor latency, errors, and system health |

---

## About

**BP — RAG Project Library**

An engineering-focused implementation of an enterprise Retrieval-Augmented Generation system.

**Author:** Banu Priya P  
**Role:** AI Engineer  
**Focus:** AI Engineering · Backend Systems · RAG · LLM Architecture

---

<p align="center">
  <b>BUILT WITH ENGINEERING DISCIPLINE.</b>
  <br/>
  <sub>From document ingestion to secure, cited answers.</sub>
</p>
