import assert from 'node:assert/strict';
import { getMemorySnapshot } from '@/utils/memory-monitor.js';
import {
  generateQueryEmbedding,
  getEmbeddingRuntimeStatus,
  EmbeddingUnavailableError,
} from '@/services/embedding.service.js';

async function runMemoryResilienceTests() {
  console.log('\n--- 🧠 PujaCircle Memory & Model Resilience Tests ---');

  // 1. Memory snapshot validity
  console.log('✔ Test 1: getMemorySnapshot reports finite process memory metrics');
  const snap = getMemorySnapshot();
  assert.ok(Number.isFinite(snap.rssMB) && snap.rssMB > 0);
  assert.ok(Number.isFinite(snap.heapUsedMB) && snap.heapUsedMB > 0);
  assert.ok(Number.isFinite(snap.heapTotalMB) && snap.heapTotalMB > 0);
  assert.ok(Number.isFinite(snap.externalMB));
  assert.ok(Number.isFinite(snap.arrayBuffersMB));

  // 2. Lazy loading: importing embedding.service must NOT eagerly initialize ONNX
  console.log('✔ Test 2: Embedding model is NOT eagerly loaded at import/startup time');
  const initialStatus = getEmbeddingRuntimeStatus();
  assert.equal(initialStatus.localModelInitialized, false);
  assert.equal(initialStatus.activeInferences, 0);
  assert.equal(initialStatus.queuedInferences, 0);
  assert.ok(snap.rssMB < 120, `Expected startup RSS < 120MB without ONNX, got ${snap.rssMB}MB`);

  // 3. Graceful degradation when SEMANTIC_SEARCH_ENABLED=false
  console.log('✔ Test 3: Graceful degradation when SEMANTIC_SEARCH_ENABLED=false');
  const prevFlag = process.env.SEMANTIC_SEARCH_ENABLED;
  process.env.SEMANTIC_SEARCH_ENABLED = 'false';
  await assert.rejects(
    () => generateQueryEmbedding('Durga Puja in Salt Lake'),
    (err: unknown) => err instanceof EmbeddingUnavailableError
  );
  if (prevFlag === undefined) delete process.env.SEMANTIC_SEARCH_ENABLED;
  else process.env.SEMANTIC_SEARCH_ENABLED = prevFlag;

  // 4. Empty query validation still throws before touching model
  console.log('✔ Test 4: Empty query rejected before model initialization');
  await assert.rejects(() => generateQueryEmbedding('   '), /cannot be empty/i);
  assert.equal(getEmbeddingRuntimeStatus().localModelInitialized, false);

  console.log('\n🎉 ALL MEMORY & MODEL RESILIENCE TESTS PASSED! (100% OK)');
}

runMemoryResilienceTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
