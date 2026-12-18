# Hosted Hugging Face Embedding Migration Report

**Branch:** `fix/render-memory-limit`  
**Model:** `intfloat/multilingual-e5-small` (384-d)  
**Hosted Endpoint:** `https://router.huggingface.co/hf-inference/models/intfloat/multilingual-e5-small/pipeline/feature-extraction`

---

## 1. Files Changed & Created
- **Created:**
  - `backend/src/services/huggingface-embedding.provider.ts` — Hosted Hugging Face Router client with `AbortSignal.timeout`, bounded exponential-backoff + jitter retries, 1D/2D token mean-pooling, and L2 normalization.
  - `backend/src/tests/huggingface-embedding.test.ts` — 9 unit tests covering hosted endpoint, auth, rate limits, 503, timeouts, malformed responses, E5 prefixes, BN/Romanized-BN inputs, and zero local ONNX loading.
  - `docs/HOSTED_EMBEDDING_MIGRATION_REPORT.md` — This report.
- **Modified:**
  - `backend/src/config/env.ts` — Added `EMBEDDING_PROVIDER`, `HF_TOKEN`, `HF_EMBEDDING_MODEL`, `HF_EMBEDDING_TIMEOUT_MS`, `HF_EMBEDDING_MAX_RETRIES`.
  - `backend/src/services/embedding.service.ts` — Unified provider facade (`huggingface` vs `local`), bounded 200-entry TTL embedding cache, and bounded concurrency queue.
  - `backend/src/services/priest-search.service.ts` — Updated `syncServiceEmbedding` model name resolution to align with `HF_EMBEDDING_MODEL`.
  - `backend/src/tests/memory-resilience.test.ts` — Updated for `localModelInitialized` status field.
  - `backend/package.json` — Added `huggingface-embedding.test.ts` to `npm test`.

---

## 2. Hosted API Implementation & Model Verification
- Verified via Hugging Face documentation that the legacy `api-inference.huggingface.co` domain is decommissioned and replaced by **`router.huggingface.co/hf-inference/models/{model}/pipeline/feature-extraction`**, which supports `intfloat/multilingual-e5-small` for `feature-extraction`.
- Uses Node.js native `fetch` + `Authorization: Bearer <HF_TOKEN>` (server-side only; never logged or exposed).
- Retries **only** retryable failures (`429`, `5xx`, network/timeout errors) up to `HF_EMBEDDING_MAX_RETRIES` (default `2`) with exponential backoff + jitter; fails fast on `401`/`403` and missing `HF_TOKEN`.

---

## 3. Embedding Compatibility
- Preserves **`intfloat/multilingual-e5-small`** (same underlying weights as `Xenova/multilingual-e5-small`), **384 dimensions**, `query: ` / `passage: ` prefixes, `pgvector` cosine distance (`<=>`), and **L2 normalization** (`l2Normalize` in TypeScript) so remote vectors are mathematically compatible with existing `priest_services.embedding` rows without requiring re-indexing.

---

## 4. Memory Usage Before vs. After
- **Before (Local `fp32` ONNX):** **1,531–1,540 MB RSS** (OOM on Render Free 512 MB).
- **After (`EMBEDDING_PROVIDER=huggingface`):** Local `@huggingface/transformers` is **never imported or initialized** (`localModelInitialized: false`). Baseline Node.js RSS remains **~37–60 MB** (leaving >450 MB headroom on Render Free).

---

## 5. API Limitations & Costs
- Hugging Face Inference Providers (`router.huggingface.co`) enforce rate limits and may require paid monthly credits beyond the free tier.
- Mitigations implemented:
  1. **Bounded 200-entry / 15-min TTL cache** in `embedding.service.ts` to avoid repeat calls for identical queries.
  2. **Bounded concurrency (`EMBEDDING_CONCURRENCY=1`, `EMBEDDING_MAX_QUEUE=10`)** and `HF_EMBEDDING_TIMEOUT_MS=20000`.
  3. **Independent SQL fallback:** On `429`, `503`, timeout, or `SEMANTIC_SEARCH_ENABLED=false`, `PriestSearchService` degrades cleanly to SQL keyword/structured search without crashing or fabricating AI scores.

---

## 6. Tests Executed & Results
- `cd backend && npm run typecheck && npm run build && npm test`: **PASSED** — `tsc --noEmit`, `tsc && tsc-alias`, and **6 test suites (51/51 unit tests)** passed (`huggingface-embedding.test.ts` uses mocked `fetch`).
- **Live HF Router HTTP call with a real `HF_TOKEN` & Render deployment:** **NOT RUN** locally (no `HF_TOKEN` configured in local `.env` and sandbox has no external network access).

---

## 7. Render Environment Variables & Rollback
```env
NODE_ENV=production
EMBEDDING_PROVIDER=huggingface
HF_TOKEN=<your_server_side_hf_token>
HF_EMBEDDING_MODEL=intfloat/multilingual-e5-small
HF_EMBEDDING_TIMEOUT_MS=20000
HF_EMBEDDING_MAX_RETRIES=2
EMBEDDING_CONCURRENCY=1
EMBEDDING_MAX_QUEUE=10
PG_POOL_MAX=5
```
- **Rollback:** Set `EMBEDDING_PROVIDER=local` (with `EMBEDDING_DTYPE=q8` and `EMBEDDING_MAX_RSS_MB=420`) or set `SEMANTIC_SEARCH_ENABLED=false` to run SQL-only search with zero AI inference overhead.
