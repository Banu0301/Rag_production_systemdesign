<p align="center">
  <img src="assets/bp-rag-banner.svg" alt="BP RAG Project Library — Enterprise RAG" width="100%" />
</p>
<h1 align="center">BP | RAG PROJECT LIBRARY</h1>
<p align="center"><strong>ONE APPLICATION. TWO FLOWS. SIX PRODUCTION LAYERS.</strong></p>
<p align="center">
  <img src="https://img.shields.io/badge/AI-ENGINEERING-FFD600?style=for-the-badge&labelColor=000000" alt="AI Engineering" />
  <img src="https://img.shields.io/badge/RAG-ENTERPRISE-1455D9?style=for-the-badge&labelColor=FFD600" alt="Enterprise RAG" />
  <img src="https://img.shields.io/badge/PYTHON-FASTAPI-000000?style=for-the-badge&labelColor=FFD600" alt="Python FastAPI" />
</p>
<p align="center">
  <strong>System Design · Retrieval-Augmented Generation · Backend Engineering · Production Architecture</strong>
</p>
---
BP — Project Overview
By Banu Priya P | AI Engineer
An internal enterprise AI assistant that answers employee questions using approved company documents, provides citations to source material, and restricts each user to documents their group is allowed to access.
The project is built around two core flows:
FLOW	PURPOSE
<strong>INGEST</strong>	Upload documents, extract content, chunk text, generate embeddings, and index the content.
<strong>ASK</strong>	Authenticate the user, retrieve permitted context, rerank results, and generate a cited answer.
> **Design goal:** Give employees useful answers grounded in company documents — or clearly say “I don't know” when the available evidence is insufficient.
01 — What It Solves
The problem
Employees lose time searching policies, invoices, manuals, and internal documents. Keyword search can miss meaning, while a general-purpose chatbot may produce answers that are not supported by company sources.
The approach
Ask questions in natural language.
Retrieve relevant information from approved documents.
Enforce group permissions during retrieval.
Generate answers with source citations.
Return an honest fallback when confidence is too low.
Keep an audit trail for investigation and review.
02 — System Architecture: Six Layers
Each layer has a defined responsibility.
LAYER	TECHNOLOGY	RESPONSIBILITY
01 · Edge	Nginx	TLS termination, per-IP rate limiting, request-size limits, security headers.
02 · Application	FastAPI	JWT authentication, per-user limits, answer cache, audit logging, load shedding.
03 · Retrieval	Qdrant	BM25 keyword retrieval and HNSW vector retrieval with permission filters.
04 · State	Redis + PostgreSQL	Cache, rate counters, job queue, users, audit records, and feedback.
05 · Async processing	Ingest worker	Document processing, chunking, embedding, and indexing.
06 · Observability	Prometheus + Grafana	Latency, outcomes, metrics, and health monitoring.
Request architecture
```text
                         EMPLOYEE
                            |
                            v
                      NGINX GATEWAY
                            |
                            v
                       FASTAPI APP
                            |
                  +---------+---------+
                  |                   |
                  v                   v
             JWT AUTH            REDIS CACHE
                  |                   |
                  +---------+---------+
                            |
                            v
                    PERMISSION FILTER
                            |
                  +---------+---------+
                  |                   |
                  v                   v
                BM25                HNSW
             KEYWORD SEARCH     VECTOR SEARCH
                  |                   |
                  +---------+---------+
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
                       /       \
                 LOW SCORE   GOOD SCORE
                    |            |
                    v            v
               I DON'T KNOW    LLM ANSWER
                                  |
                                  v
                          CITATIONS + AUDIT
                                  |
                                  v
                               RESPONSE
```
03 — One Question, Eight Steps
What happens between the employee pressing Send and receiving an answer?
STEP	PROCESS	WHAT HAPPENS
01	Gateway check	Nginx applies per-IP rate limits and request-size limits.
02	Authentication	The API verifies the JWT and checks the user's request limit in Redis. The described limit is 30 requests per minute.
03	Cache lookup	The cache key includes the question, the user's groups, and the corpus version. A valid hit can return immediately.
04	Hybrid search	BM25 and HNSW each retrieve up to 50 candidates, filtered to the user's groups.
05	RRF merge	Reciprocal Rank Fusion combines result lists by rank rather than comparing scores from different search systems.
06	Reranking	A cross-encoder evaluates the question and each candidate chunk together, retaining the best five.
07	Confidence gate	If the top score is below the configured 0.3 threshold, the system returns “I don't know” and skips LLM generation.
08	LLM answer	The model answers from retrieved context with numbered citations. The response is cached, audited, and measured.
04 — Why These Engineering Decisions?
BM25 + HNSW — Two retrieval methods
BM25 is useful for exact terms, identifiers, names, and codes such as `INV-2045`.
HNSW supports semantic similarity, such as matching “money-back rules” with “refund policy”.
Combining both helps retrieve results that either method might miss alone.
Permission filter inside retrieval — Security by design
The user's group permissions are applied in the search query. Restricted chunks should never enter the prompt context. Filtering only after retrieval is too late.
Group-aware cache — Prevent cross-team answers
The cache key includes the question, group context, and corpus version. This prevents a response generated for one access group from being reused for another group. New document uploads must invalidate or version affected cache entries.
Confidence threshold — Fail safely
A low-confidence retrieval result should not be turned into a confident answer. The configured threshold is 0.3; this value must be calibrated against evaluation data rather than assumed to work for every model or dataset.
Semaphore — Load shedding
When the application is under heavy concurrent load, excess requests should receive HTTP 503 with a `Retry-After` header rather than exhausting resources.
Stable IDs — Idempotent ingestion
Stable document and chunk identifiers help prevent duplicate records when the same document is uploaded more than once.
05 — Build It in the Right Order
STAGE	IMPLEMENTATION	WHY IT MATTERS
01	Chunk and index	Split documents into pieces of approximately 900 characters so they can be searched efficiently.
02	Search two ways	Use BM25 for exact terms and HNSW for semantic similarity.
03	Merge with RRF	Combine rankings without treating incomparable BM25 and vector scores as the same scale.
04	Rerank	Use a cross-encoder to select the five most relevant chunks.
05	Confidence gate	Avoid generating answers when retrieval evidence is weak.
06	Answer with citations	Ground the response in retrieved chunks and identify the supporting sources.
07	Enforce permissions	Filter by the user's group during retrieval, before context reaches the model.
08	Cache and rate-limit	Reduce repeated work, control request volume, and isolate group-specific responses.
09	Evaluate	Test against known questions and measure Recall@k and faithfulness.
06 — What Is a Citation?
A citation connects a statement in the generated answer to the exact document chunk that supports it.
Example response
```text
Q: How many paid leaves do I get?

A: You get 18 paid leaves per year [1].
   Up to 6 unused days carry forward [1].

Sources:
[1] hr/leave.md (chunk 0, score 0.93)
```
Why citations matter
Employees can verify an answer against its source.
Developers can investigate incorrect answers.
Reviewers can trace claims to document chunks.
Unsupported claims are easier to spot.
Citation implementation
`build_context` numbers retrieved chunks as `[1]`, `[2]`, and so on.
Each context entry retains its source file information.
The system prompt instructs the model to cite supporting chunks.
The API returns a sources list containing the citation number, file, chunk, and score.
07 — Codebase Structure
```text
BP-RAG/
│
├── core/
│   ├── rag.py          # Hybrid search, reranking, and LLM flow
│   ├── ingest.py       # Chunking, embeddings, and indexing
│   ├── api.py          # API endpoints, limits, and cache integration
│   ├── auth.py         # Scrypt password hashing and JWT
│   ├── cache.py        # Redis cache and rate limiter
│   ├── db.py           # PostgreSQL tables and database access
│   └── tasks.py        # Background ingestion worker
│
├── scripts/
│   └── create_user.py  # User creation utility
│
├── nginx/              # Gateway configuration
├── prometheus/         # Metrics configuration
├── grafana/            # Dashboards and monitoring
├── tests/              # Automated tests
├── eval.py             # Evaluation runner
├── golden.jsonl        # Golden evaluation questions
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```
08 — Run the Project
Prerequisites
Docker Engine
Docker Compose
Git
Credentials for the configured LLM provider, if required by the implementation
Step 1 — Clone the repository
```bash
git clone <YOUR_REPOSITORY_URL>
cd BP-RAG
```
Replace `<YOUR_REPOSITORY_URL>` with the actual repository URL.
Step 2 — Configure environment variables
```bash
cp .env.example .env
```
Open `.env` and provide all required configuration values and secrets. Never commit `.env` or production credentials to GitHub.
Step 3 — Start the stack
```bash
docker compose up -d --build
```
The first startup may take longer while images and models are downloaded and services initialize.
Step 4 — Create an admin user
```bash
docker compose exec api python \
  scripts/create_user.py admin --role admin --groups hr
```
This example creates an admin user associated with the `hr` group. Use the actual arguments supported by the script in your repository.
Step 5 — Log in
```bash
curl localhost/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"YOUR_PASSWORD"}'
```
Use the access token returned by the login endpoint in the next request.
Step 6 — Ask a question
```bash
curl localhost/api/ask \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"question":"How many paid leaves?"}'
```
Step 7 — Ingest documents
Upload documents through the ingestion workflow provided by the application. In the described design, the folder name represents the access group:
FOLDER	ACCESS INTENT
`hr`	HR group
`finance`	Finance group
`public`	Everyone, according to the application's public-group rule
Confirm the actual upload endpoint and file format from the implementation before using this workflow.
09 — Production Readiness
Included in the described codebase
RAG implementation and system design
Evaluation script and tests
Docker Compose configuration
Monitoring configuration
Before real company deployment
Configure and validate a production TLS certificate.
Integrate company SSO.
Define audit-log retention and access policies.
Validate permission isolation and cache isolation.
Run complete end-to-end tests under realistic load.
Not yet implemented or verified
Streaming answers.
Document deletion endpoint.
Full end-to-end execution of the complete stack has not yet been verified.
> **Honest status:** Having source code and deployment configuration does not prove that the entire system has been successfully run end to end. Verify the complete workflow before describing it as production-ready.
10 — Technology Stack
<p align="left">
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Qdrant-DC382D?style=for-the-badge" alt="Qdrant" />
  <img src="https://img.shields.io/badge/Redis-000000?style=for-the-badge&logo=redis&logoColor=FFD600" alt="Redis" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white" alt="Nginx" />
  <img src="https://img.shields.io/badge/Prometheus-E6522C?style=for-the-badge&logo=prometheus&logoColor=white" alt="Prometheus" />
  <img src="https://img.shields.io/badge/Grafana-F46800?style=for-the-badge&logo=grafana&logoColor=white" alt="Grafana" />
</p>
11 — Engineering Principles
PRINCIPLE	ENGINEERING INTENT
Accuracy	Retrieve relevant evidence before generation.
Security	Enforce group access at retrieval time.
Reliability	Fail safely when evidence is insufficient.
Performance	Cache appropriate responses and control concurrency.
Traceability	Return citations and maintain audit records.
Scalability	Separate ingestion from question answering.
Observability	Measure latency, errors, and service health.
About the Author
Banu Priya P — AI Engineer
Working on AI applications, backend systems, RAG pipelines, and agentic workflows.
GitHub: Banu0301
Focus: AI Engineering · Backend Development · RAG · LLM Systems
---
<p align="center">
  <strong>BUILT WITH ENGINEERING DISCIPLINE.</strong><br />
  <sub>From document ingestion to secure, cited answers.</sub>
</p>
