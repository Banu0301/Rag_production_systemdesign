# Rag_production_systemdesign

BP
RAG Project Library Run it
one app, two flows: ingest and ask
GUIDE
System design · RAG · Production build · 12 min read
Internal RAG: one app, six production layers.
An assistant that answers employee questions from company documents, with citations, and shows each person only what their group may see. Here is the full design, the request flow, and how to run it.
BP
By Banu Priya P, AI Engineer
What it does
The problem
Staff lose hours searching policies, invoices and manuals. Plain keyword search misses meaning, and chat tools make things up.
The answer
Ask in plain words. Get a short answer built only from approved documents, with source citations, or an honest “I don’t know”.
System design: six layers
Each layer has one job. Read it top to bottom, the way a request travels.
Edge: Nginx gateway
TLS, per-IP rate limit, request size cap, security headers.
App: FastAPI
JWT login, per-user rate limit, answer cache, audit log, load shedding.
Retrieval: Qdrant
BM25 keyword index plus HNSW vector index, with the permission filter inside the search.
State: Redis and Postgres
Redis holds cache, rate counters and the job queue. Postgres holds users, audit log and feedback.
Async: ingest worker
Reads uploads from the queue, then chunks, embeds and indexes them.
Ops: Prometheus and Grafana
Latency, outcomes, health probes at /health and /ready.
One question, eight steps
What happens between “Send” and the answer.
Gateway checkPer-IP rate limit and size cap at Nginx.
Auth and user limitVerify the JWT, then count the user’s requests in Redis (30 per minute).
Cache lookupKey = question + the user’s groups + corpus version. A hit returns at once.
Hybrid searchBM25 and HNSW each fetch the top 50, filtered to the user’s groups. Cast a wide net for recall.
RRF mergeCombine both lists by rank, not score. Documents found by both rise to the top.
Cross-encoder rerankRead query and chunk together, keep the best 5. Strict pass for precision.
Confidence gateTop score under 0.3? Answer “I don’t know” and skip the LLM. No guess, no cost.
LLM answerAnswer only from the context, with [1] [2] citations. Cache it, write the audit row, update metrics.
Why it is built this way
BM25 + HNSW
Two searches
BM25 is exact on codes and names. HNSW understands meaning. Each catches what the other misses.
Filter in query
Safe by construction
Restricted chunks are never retrieved, so they can never leak into a prompt.
Cache by group
No cross-team answers
One team’s cached answer is never served to another. Any new upload invalidates the cache.
Threshold
Safe failure
Low confidence means “I don’t know” instead of a confident wrong answer.
Semaphore
Load shedding
Too many heavy requests get a 503 with Retry-After instead of a crash.
Stable IDs
Idempotent ingest
Uploading a document twice never creates duplicates.
Build it in this order
Each step fixes a problem the step before it leaves open. Skip one and you will feel it.
Chunk and index****What: split documents into pieces of about 900 characters and store them.  
Why: a model cannot read 500 pages per question. Small pieces are searchable.
Search two ways****What: keyword search (BM25) plus meaning search (HNSW vectors).  
Why: keywords find exact codes like INV-2045. Meaning finds “money-back rules” for “refund policy”.
Merge with RRF****What: combine both lists by rank position.  
Why: BM25 and vector scores sit on different scales. Ranks can be compared.
Rerank****What: a cross-encoder reads the question and each chunk together, keeps the best 5.  
Why: search is wide for recall. Reranking is strict for precision.
Confidence gate****What: if the best score is low, answer “I don’t know”.  
Why: a confident wrong answer does more harm than no answer, and skipping the LLM saves cost.
Answer with citations****What: the LLM answers only from the 5 chunks and tags each claim.  
Why: readers can check every claim. See the next section.
Permissions inside the search****What: filter by the user’s group during retrieval.  
Why: a chunk that is never retrieved can never leak. Filtering afterwards is too late.
Cache and rate limits****What: Redis cache keyed by question and group, plus per-user limits.  
Why: lower cost and latency, and one team never sees another team’s cached answer.
Measure****What: 50 to 100 real questions with known answers. Track Recall@k and faithfulness.  
Why: without numbers you are guessing whether a change helped.
What is a citation?
A citation is a tag that points from each claim in the answer back to the exact document chunk it came from.
```
Q: How many paid leaves do I get?

A: You get 18 paid leaves per year [1].
   Up to 6 unused days carry forward [1].

Sources
[1] hr/leave.md  (chunk 0, score 0.93)
```
Why it matters
The reader verifies an answer in seconds. You can audit a wrong answer by opening its source. A claim with no tag is a warning sign.
How the code does it
build_context numbers every chunk [n] with its file. The system prompt requires the model to cite. The API returns a sources list with n, file, chunk and score.
Staff-engineer view
Retrieval beats the model
If the right chunk never reaches the prompt, no LLM can save the answer. Fix search first.
Failing safely is a feature
“I don’t know” builds trust. Wrong answers destroy it.
Security lives in the query
Permission filters, cache keys and audit logs are designed in, not added later.
Measure before tuning
Run the golden set on every change. Block the release if recall or faithfulness drops.
The code, file by file
```
# core
rag.py        hybrid search, rerank, LLM
ingest.py     chunk, embed, index
api.py        endpoints, limits, cache
auth.py       scrypt + JWT
cache.py      Redis cache + limiter
db.py         Postgres tables
tasks.py      worker job

# infra
docker-compose.yml  Dockerfile
nginx/  prometheus/  grafana/

# quality
eval.py  golden.jsonl  tests/
```
Run it
Set secretsCopy `.env.example` to `.env` and fill every value.
Start the stackFirst start downloads the models; give it about two minutes.
Create an adminRun the user script inside the api container.
Upload a documentThe folder name is the access group. `public` means everyone.
Ask a questionLog in, then call `/api/ask` with the token.
```
docker compose up -d --build

docker compose exec api python \
  scripts/create_user.py admin --role admin --groups hr

curl localhost/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"..."}'

curl localhost/api/ask \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"question":"How many paid leaves?"}'
```
Honest status
Done
Full code and system design
Eval script and tests
Compose stack with monitoring
Before real company use
Add a TLS certificate
Switch to company SSO
Set audit-log retention
Not built yet
Streaming answers
Document delete endpoint
Full run test: the stack has not been run end to end yet
Internal RAG guide FastAPI · Qdrant · Redis · Postgres · Nginx
