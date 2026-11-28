
<div align="center">

<img src="assets/bp-rag-banner.svg" width="100%" alt="BP RAG Project Banner"/>

# BP | RAG PROJECT LIBRARY

### Internal RAG: One Application. Six Production Layers.

**SYSTEM DESIGN · RAG · PRODUCTION ENGINEERING**

<img src="https://img.shields.io/badge/AI-ENGINEERING-FFD600?style=for-the-badge&labelColor=000000"/>
<img src="https://img.shields.io/badge/FASTAPI-BACKEND-1455D9?style=for-the-badge&labelColor=000000"/>
<img src="https://img.shields.io/badge/RAG-ARCHITECTURE-FFD600?style=for-the-badge&labelColor=000000"/>

**By Banu Priya P | AI Engineer**

</div>

---

# 01. WHAT IT DOES

An enterprise AI assistant that answers employee questions using approved company documents, provides source citations, and ensures every user can access only the information permitted for their group.

### ONE APPLICATION. TWO FLOWS.

<table>
<tr>
<td width="50%" bgcolor="#1455D9">
<h3 align="center" style="color:white">01. INGEST</h3>
<p align="center" style="color:white">Upload → Process → Chunk → Embed → Index</p>
</td>
<td width="50%" bgcolor="#FFD600">
<h3 align="center">02. ASK</h3>
<p align="center">Authenticate → Retrieve → Rerank → Generate</p>
</td>
</tr>
</table>

## The Problem

Employees lose hours searching through policies, invoices, manuals, and internal documents.

- Keyword search misses semantic meaning.
- General chatbots can generate unsupported answers.
- Sensitive documents require strict access control.
- Organizations need traceable responses.

## The Solution

Ask questions in plain English and receive:

- Context-grounded answers.
- Citations pointing to original document chunks.
- Group-based document permissions.
- An honest "I don't know" when confidence is insufficient.

---

# 02. SYSTEM ARCHITECTURE

## Six Production Layers

Each layer has one responsibility.

| Layer | Technology | Responsibility |
|---|---|---|
| Edge | Nginx | TLS, IP rate limits, request size caps, security headers |
| Application | FastAPI | JWT authentication, user limits, caching, audit logs |
| Retrieval | Qdrant | BM25 + HNSW hybrid search and permission filtering |
| State | Redis + PostgreSQL | Cache, counters, queues, users, audit logs |
| Async | Ingest Worker | Chunking, embeddings, document indexing |
| Observability | Prometheus + Grafana | Latency, metrics, health monitoring |

## Architecture Flow

```text
                  EMPLOYEE
                     |
                     v
                NGINX GATEWAY
                     |
                     v
                FASTAPI SERVER
                     |
             +-------+-------+
             |               |
             v               v
          JWT AUTH       REDIS CACHE
             |               |
             +-------+-------+
                     |
                     v
              HYBRID RETRIEVAL
                     |
              +------+------+
              |             |
              v             v
             BM25          HNSW
              |             |
              +------+------+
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

# 03. ONE QUESTION — EIGHT STEPS

What happens between clicking Send and receiving an answer?

| Step | Component | Operation |
|---|---|---|
| 01 | Gateway | Nginx checks IP rate limits and request size |
| 02 | Authentication | JWT verification and user request limits |
| 03 | Cache | Checks question, user groups, and corpus version |
| 04 | Hybrid Search | BM25 and HNSW retrieve top 50 results each |
| 05 | RRF Merge | Combines both result lists using rank |
| 06 | Reranking | Cross-encoder selects the best 5 chunks |
| 07 | Confidence Gate | Low confidence returns "I don't know" |
| 08 | LLM Answer | Generates a grounded answer with citations |

---

# 04. WHY IT IS BUILT THIS WAY

### BM25 + HNSW — TWO SEARCH ENGINES

BM25 finds exact keywords, codes, and names.

HNSW finds semantic meaning and related concepts.

Both work together to improve retrieval coverage.

### PERMISSION FILTER — SECURITY BY DESIGN

Access restrictions are applied inside the retrieval query.

Unauthorized chunks are never passed into the LLM context.

### GROUP-AWARE CACHE — ISOLATION

Cache keys include the question, user groups, and corpus version.

One team's cached answer is never served to another team.

### CONFIDENCE THRESHOLD — SAFE FAILURE

If the top retrieval score falls below the configured threshold of 0.3, the system skips LLM generation and returns "I don't know".

### SEMAPHORE — LOAD MANAGEMENT

Excessive concurrent requests receive HTTP 503 with Retry-After instead of overwhelming the application.

### STABLE IDS — IDEMPOTENT INGESTION

Uploading the same document twice should not create duplicate indexed records.

---

# 05. BUILD IT IN THE RIGHT ORDER

| Stage | Implementation | Why |
|---|---|---|
| 01 | Chunk and Index | Split documents into searchable pieces of approximately 900 characters |
| 02 | Hybrid Search | Combine keyword and semantic retrieval |
| 03 | RRF Merge | Combine rankings without comparing incompatible scores |
| 04 | Reranking | Select the most relevant five chunks |
| 05 | Confidence Gate | Reject unreliable retrieval results |
| 06 | Cited Generation | Generate answers grounded in retrieved context |
| 07 | Permission Filtering | Prevent unauthorized retrieval |
| 08 | Cache and Rate Limits | Reduce latency and cost |
| 09 | Evaluation | Measure Recall@k and faithfulness |

---

# 06. WHAT IS A CITATION?

A citation connects an answer to the exact document chunk supporting its claim.

### Example

**Question:** How many paid leaves do I get?

**Answer:**

You get 18 paid leaves per year [1].

Up to 6 unused days can be carried forward [1].

**Sources:**

```text
[1] hr/leave.md
    Chunk: 0
    Score: 0.93
```

### Why Citations Matter

- Employees can verify answers quickly.
- Developers can trace incorrect responses.
- Auditors can inspect original sources.
- Unsupported claims become easier to identify.

### How the Code Handles Citations

1. `build_context` numbers every retrieved chunk.
2. Each chunk includes its source filename.
3. The system prompt requires source references.
4. The API returns a sources list containing number, file, chunk, and score.

---

# 07. STAFF ENGINEER'S PERSPECTIVE

<div align="center">

<table>
<tr>
<td bgcolor="#FFD600">

**RETRIEVAL BEATS THE MODEL**

If the correct chunk never reaches the prompt, even the best LLM cannot generate the correct answer.

</td>
</tr>
<tr>
<td bgcolor="#1455D9">

**FAILING SAFELY IS A FEATURE**

"I don't know" is better than a confident but incorrect answer.

</td>
</tr>
<tr>
<td bgcolor="#FFD600">

**SECURITY LIVES IN THE QUERY**

Permission filters, cache isolation, and audit logs must be part of the architecture.

</td>
</tr>
<tr>
<td bgcolor="#1455D9">

**MEASURE BEFORE TUNING**

Evaluate every change against a golden question set. Track Recall@k and faithfulness.

</td>
</tr>
</table>

</div>

---

# 08. PROJECT STRUCTURE

```text
BP-RAG/
│
├── core/
│   ├── rag.py          # Hybrid search, reranking, LLM
│   ├── ingest.py       # Chunking, embeddings, indexing
│   ├── api.py          # API endpoints, limits, cache
│   ├── auth.py         # Scrypt + JWT authentication
│   ├── cache.py        # Redis cache + limiter
│   ├── db.py           # PostgreSQL tables
│   └── tasks.py        # Background worker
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

# 09. RUN THE PROJECT

## Prerequisites

- Python
- Docker
- Docker Compose
- Git
- Required LLM provider credentials

### STEP 01 — Clone Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd BP-RAG
```

### STEP 02 — Configure Environment

```bash
cp .env.example .env
```

Update `.env` with the required credentials and configuration.

Never commit `.env` or production secrets to GitHub.

### STEP 03 — Start the Application

```bash
docker compose up -d --build
```

The first startup may take additional time to download models and initialize services.

### STEP 04 — Create Admin User

```bash
docker compose exec api python \
  scripts/create_user.py admin --role admin --groups hr
```

### STEP 05 — Authenticate

```bash
curl localhost/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"YOUR_PASSWORD"}'
```

Use the returned access token for authenticated requests.

### STEP 06 — Ask a Question

```bash
curl localhost/api/ask \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"question":"How many paid leaves?"}'
```

### STEP 07 — Upload Documents

The folder name represents the access group.

| Folder | Access |
|---|---|
| hr | HR team |
| finance | Finance team |
| public | Everyone |

---

# 10. PRODUCTION READINESS

## Implemented in the Codebase

- Full RAG implementation and system design.
- Hybrid retrieval architecture.
- Evaluation script and tests.
- Docker Compose configuration.
- Monitoring configuration.

## Before Real Enterprise Deployment

- Configure and validate production TLS.
- Integrate company SSO.
- Define audit-log retention policies.
- Complete end-to-end deployment testing.

## Not Yet Implemented

- Streaming answers.
- Document deletion endpoint.
- Verified end-to-end production run.

**Important:** The complete stack has not yet been verified through an end-to-end execution. The presence of code and configuration does not mean every production workflow has been validated.

---

# 11. TECHNOLOGY STACK

<div align="center">

<img src="https://skillicons.dev/icons?i=python,fastapi,docker,postgres,redis,nginx,grafana"/>

<br/><br/>

<img src="https://img.shields.io/badge/Qdrant-Vector%20Database-1455D9?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Prometheus-Monitoring-FFD600?style=for-the-badge&labelColor=000000"/>

</div>

---

# 12. ENGINEERING PRINCIPLES

| Principle | Objective |
|---|---|
| Accuracy | Retrieve relevant context before generation |
| Security | Enforce access control at retrieval time |
| Reliability | Fail safely when confidence is insufficient |
| Performance | Cache responses and control concurrency |
| Traceability | Provide citations and audit records |
| Scalability | Separate ingestion from question answering |
| Observability | Monitor latency, errors, and health |

---

<div align="center">

# BP | BUILT WITH ENGINEERING DISCIPLINE.

### From document ingestion to secure, cited answers.

**Banu Priya P**

AI Engineer · Backend Systems · RAG · LLM Architecture

<img src="https://img.shields.io/badge/BLUE-1455D9-1455D9?style=flat-square"/>
<img src="https://img.shields.io/badge/YELLOW-FFD600-FFD600?style=flat-square"/>
<img src="https://img.shields.io/badge/BLACK-000000-000000?style=flat-square"/>

</div>
