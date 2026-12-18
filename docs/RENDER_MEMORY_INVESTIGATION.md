# Render Production Memory Investigation — `pujacircle-backend`

**Branch:** `fix/render-memory-limit`  
**Target Environment:** Render Free Web Service (512 MB RAM limit)  
**Status:** Local diagnosis, code fixes, and unit/build verification complete; live Render production metrics & `q8` download verification remain incomplete pending deployment/network test.

---

## 1. Root Cause Identified

### Confirmed Primary Cause: Unquantized `fp32` ONNX Model Exceeds 512 MB Limit
`backend/src/services/embedding.service.ts` loaded `Xenova/multilingual-e5-small` via `@huggingface/transformers` (`pipeline('feature-extraction', model, ...)`):
- No `dtype` was specified, causing `@huggingface/transformers` v4 to default to **fp32** (`model.onnx` = **448 MB** on disk).
- No ONNX Runtime thread or memory-arena limits (`intraOpNumThreads`, `enableCpuMemArena`, `enableMemPattern`) were configured.
- **Measured Local RSS:** Loading the default `fp32` model jumped Node.js RSS from **37 MB** (baseline) to **1,531 MB** after model load and **1,540 MB** after 1 inference—**3× Render Free's 512 MB RAM limit**, triggering immediate OOM kills and automatic restarts.

### Confirmed Secondary Contributing Factors
1. **Eager Top-Level Import:** `import { pipeline } from '@huggingface/transformers'` ran at module load time, adding **+45 MB RSS** (37 MB → 82 MB) at server startup even when no semantic search was executed.
2. **Un-resettable Failed Initialization:** If `extractorPromise` rejected, it was never reset to `null`, permanently breaking subsequent semantic searches.
3. **Unlimited Inference Concurrency:** Simultaneous AI search requests could invoke concurrent ONNX `extractor(...)` executions, multiplying native buffer/arena allocation spikes.
4. **Retained Tensor References & Unbounded Caches:** Output tensors were not explicitly `.dispose()`d; `profileIdCache` (`priest.service.ts`) and `lookupCache`/`districtCache` (`geo.service.ts`) lacked max-size eviction bounds; PostgreSQL pool defaulted to `max: 10` even in constrained production.

---

## 2. Evidence Supporting the Diagnosis

Observed locally via `node -e` against `backend/node_modules/@huggingface/transformers/.cache/Xenova/multilingual-e5-small/onnx/model.onnx` (`448M`):
- Baseline Node.js process: `{ rssMB: 37, heapUsedMB: 3, externalMB: 1, arrayBuffersMB: 0 }`
- After `import('@huggingface/transformers')`: `{ rssMB: 82, heapUsedMB: 13, externalMB: 2, arrayBuffersMB: 0 }`
- After default `fp32` `pipeline('feature-extraction', 'Xenova/multilingual-e5-small')`: `{ rssMB: 1531, heapUsedMB: 222, externalMB: 33, arrayBuffersMB: 30 }`
- After 1 inference: `{ rssMB: 1540, heapUsedMB: 221, externalMB: 33, arrayBuffersMB: 30 }`

---

## 3. Files Modified & Created

- **Created:**
  - `backend/src/utils/memory-monitor.ts` — Lightweight `process.memoryUsage()` logger (`logMemory`, `getMemorySnapshot`, `startMemoryMonitor` with 5-min `.unref()` interval; zero PII/query logging).
  - `backend/src/tests/memory-resilience.test.ts` — Unit tests for lazy loading, memory metrics, and graceful degradation.
  - `docs/RENDER_MEMORY_INVESTIGATION.md` — This report.
- **Modified:**
  - `backend/src/services/embedding.service.ts` — Dynamic import, `dtype: 'q8'` default, ONNX single-thread & arena-disabled `session_options`, retryable `extractorPromise`, FIFO concurrency queue (`EMBEDDING_CONCURRENCY=1`, `EMBEDDING_MAX_QUEUE=10`), `EMBEDDING_MAX_RSS_MB` memory guard, `SEMANTIC_SEARCH_ENABLED` toggle, and `output.dispose()` cleanup.
  - `backend/src/services/priest-search.service.ts` — Memory logging around semantic search + clean graceful fallback to SQL keyword/structured search when inference is unavailable.
  - `backend/src/services/priest.service.ts` — Bounded `profileIdCache` (`MAX_PROFILE_CACHE_SIZE = 500`).
  - `backend/src/services/geo.service.ts` — Bounded `lookupCache` & `districtCache` (`MAX_CACHE_ENTRIES = 500`).
  - `backend/src/db/index.ts` — `PG_POOL_MAX` defaulting to `5` in `production`.
  - `backend/src/server.ts` — Startup `logMemory('server_startup')` and `startMemoryMonitor()`.
  - `backend/package.json` — Added `memory-resilience.test.ts` to `npm test`.

---

## 4. Memory Behavior Before & After Changes

| Stage | Before (Observed) | After (Observed / Expected) |
|---|---|---|
| Server startup (no AI search) | ~82 MB RSS (+45 MB eager transformers import) | **< 120 MB RSS** (verified by `memory-resilience.test.ts`; transformers not loaded at startup) |
| Default `fp32` model load | **1,531 MB RSS** (OOM on 512 MB Render Free) | Replaced with `dtype: 'q8'` + `intraOpNumThreads: 1` + `enableCpuMemArena: false` |
| `q8` model load + inference | Not previously used | **NOT RUN locally** (sandbox has no network to download `model_quantized.onnx`; verify on Render/staging) |
| `SEMANTIC_SEARCH_ENABLED=false` or RSS >= `EMBEDDING_MAX_RSS_MB` | Crash / OOM | Skips ONNX safely; SQL keyword & structured search continue working |

---

## 5. Model Initialization Strategy

- **Lazy Singleton:** `@huggingface/transformers` is dynamically imported inside `getExtractor()` only when semantic embedding is actually requested.
- **Shared Promise + Safe Retry:** Concurrent callers await the same `extractorPromise`; on failure, `extractorPromise` is reset to `null` so future requests can recover.
- **Memory Guard:** Before loading or running inference, `assertSafeMemoryBudget()` checks `process.memoryUsage().rss` against `EMBEDDING_MAX_RSS_MB` (when set).

---

## 6. Inference Concurrency Strategy

- **Bounded FIFO Queue:** `acquireInferenceSlot()` / `releaseInferenceSlot()` limits active ONNX inferences to `EMBEDDING_CONCURRENCY` (default `1`) with max queue depth `EMBEDDING_MAX_QUEUE` (default `10`).
- **Overload Handling:** When the queue is full, `EmbeddingUnavailableError` is thrown immediately so `PriestSearchService` falls back to SQL search without stalling or OOMing.

---

## 7. Fallback Behavior

- If `getExtractor()`, `generateQueryEmbedding()`, or `searchSemanticServices()` throws (`EmbeddingUnavailableError`, OOM guard, queue full, or network error), `PriestSearchService` logs a concise warning (without user query text or stack traces in HTTP responses) and proceeds with SQL keyword + structured filtering + `PriestRankingService` without fabricating AI match scores.

---

## 8. Tests Executed & Results

- `cd backend && npm run typecheck`: **PASSED** (`tsc --noEmit`, 0 errors).
- `cd backend && npm run build`: **PASSED** (`tsc && tsc-alias`, 0 errors).
- `cd backend && npm test`: **PASSED** — 5 suites, **42/42** unit tests passed:
  - `availability.test.ts` (8/8)
  - `smart-search.test.ts` (9/9)
  - `query-understanding.test.ts` (14/14)
  - `address-booking-flow.test.ts` (7/7)
  - `memory-resilience.test.ts` (4/4)
- **Live `q8` ONNX download & Render production RSS verification:** **NOT RUN** (sandbox has no network access to fetch `model_quantized.onnx`, and live Render logs/metrics are unavailable locally).

---

## 9. Remaining Production Risks

1. **512 MB Headroom with `q8` Model:** Even quantized `q8` `multilingual-e5-small` (~120 MB weights + ONNX Runtime C++ overhead + Node/Express) can approach 300–450 MB RSS under load on Render Free (512 MB). Setting `EMBEDDING_MAX_RSS_MB=420` prevents OOM crashes by degrading gracefully if RSS nears the ceiling.
2. **Cold-Start Model Download Latency:** On ephemeral Render Free disks, the first semantic search downloads `q8` (~120 MB) unless cached or pre-bundled.

---

## 10. Recommended Render Deployment Configuration

Set these environment variables on Render (`pujacircle-backend`):
```env
NODE_ENV=production
EMBEDDING_DTYPE=q8
EMBEDDING_CONCURRENCY=1
EMBEDDING_MAX_QUEUE=10
EMBEDDING_MAX_RSS_MB=420
PG_POOL_MAX=5
MEMORY_LOG_INTERVAL_MS=300000
# Emergency kill-switch if 512 MB Free tier is still tight under heavy traffic:
# SEMANTIC_SEARCH_ENABLED=false
```
If full semantic vector search is required 24/7 under concurrent traffic without hitting `EMBEDDING_MAX_RSS_MB`, upgrade the Render instance to **Starter (512 MB → 2 GB)** or offload embeddings to an external inference endpoint.
