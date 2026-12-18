import assert from 'node:assert/strict';
import {
  fetchHuggingFaceEmbedding,
  HostedEmbeddingError,
  parseFeatureExtractionOutput,
  HF_ROUTER_BASE_URL,
} from '@/services/huggingface-embedding.provider.js';
import {
  getEmbeddingRuntimeStatus,
  clearEmbeddingCache,
  EMBEDDING_DIMENSIONS,
} from '@/services/embedding.service.js';

function make384Vector(seed = 1): number[] {
  return Array.from({ length: EMBEDDING_DIMENSIONS }, (_, i) => ((i + seed) % 10) + 1);
}

function l2Norm(vec: number[]): number {
  return Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
}

async function runHuggingFaceEmbeddingTests() {
  console.log('\n--- 🤗 PujaCircle Hosted Hugging Face Embedding Tests ---');
  clearEmbeddingCache();

  // 1. Hosted endpoint, Bearer auth, 384-d output & L2 normalization
  console.log('✔ Test 1: Hosted HF Router endpoint, Bearer auth, 384-d L2-normalized vector');
  let capturedUrl = '';
  let capturedAuth = '';
  let capturedBody = '';
  const mockFetchOk = (async (url: any, init: any) => {
    capturedUrl = String(url);
    capturedAuth = init?.headers?.Authorization || '';
    capturedBody = init?.body || '';
    return new Response(JSON.stringify(make384Vector(1)), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as unknown as typeof fetch;

  const vec1 = await fetchHuggingFaceEmbedding('query: Durga Puja in Salt Lake', {
    token: 'hf_test_token_123',
    model: 'intfloat/multilingual-e5-small',
    fetchImpl: mockFetchOk,
    maxRetries: 0,
  });
  assert.equal(
    capturedUrl,
    `${HF_ROUTER_BASE_URL}/intfloat/multilingual-e5-small/pipeline/feature-extraction`
  );
  assert.equal(capturedAuth, 'Bearer hf_test_token_123');
  assert.ok(capturedBody.includes('query: Durga Puja in Salt Lake'));
  assert.equal(vec1.length, 384);
  assert.ok(Math.abs(l2Norm(vec1) - 1) < 1e-6, 'Vector must be L2-normalized');

  // 2. Token-level 2D output mean-pooling & E5 passage prefix + Bengali / Romanized Bengali
  console.log('✔ Test 2: 2D token matrix mean-pooling + passage prefix + BN / Romanized BN');
  const tokenMatrix = [make384Vector(1), make384Vector(3)];
  const pooled = parseFeatureExtractionOutput(tokenMatrix);
  assert.equal(pooled.length, 384);
  assert.ok(Math.abs(l2Norm(pooled) - 1) < 1e-6);

  const bnVec = await fetchHuggingFaceEmbedding('query: সল্টলেকে দুর্গাপূজার পুরোহিত চাই', {
    token: 'hf_test_token_123',
    fetchImpl: mockFetchOk,
    maxRetries: 0,
  });
  assert.equal(bnVec.length, 384);
  assert.ok(capturedBody.includes('query: সল্টলেকে দুর্গাপূজার পুরোহিত চাই'));

  const romanVec = await fetchHuggingFaceEmbedding('passage: Durga Pujor purohit Salt Lake e', {
    token: 'hf_test_token_123',
    fetchImpl: mockFetchOk,
    maxRetries: 0,
  });
  assert.equal(romanVec.length, 384);
  assert.ok(capturedBody.includes('passage: Durga Pujor purohit Salt Lake e'));

  // 3. Missing HF_TOKEN fails immediately without fetch
  console.log('✔ Test 3: Missing HF_TOKEN throws non-retryable HostedEmbeddingError');
  await assert.rejects(
    () => fetchHuggingFaceEmbedding('query: test', { token: '', fetchImpl: mockFetchOk }),
    (err: unknown) => err instanceof HostedEmbeddingError && !err.retryable
  );

  // 4. Auth failure (401) does NOT retry
  console.log('✔ Test 4: HTTP 401 authentication failure is non-retryable');
  let authAttempts = 0;
  const mockFetch401 = (async () => {
    authAttempts++;
    return new Response('Unauthorized', { status: 401 });
  }) as unknown as typeof fetch;
  await assert.rejects(
    () =>
      fetchHuggingFaceEmbedding('query: test', {
        token: 'hf_bad_token',
        fetchImpl: mockFetch401,
        maxRetries: 2,
      }),
    (err: unknown) =>
      err instanceof HostedEmbeddingError && err.statusCode === 401 && !err.retryable
  );
  assert.equal(authAttempts, 1);

  // 5. Rate limit (429) retries and succeeds on 2nd attempt
  console.log('✔ Test 5: HTTP 429 rate limit retries with backoff and recovers');
  let rateAttempts = 0;
  const mockFetch429ThenOk = (async () => {
    rateAttempts++;
    if (rateAttempts === 1) {
      return new Response('Rate limited', { status: 429 });
    }
    return new Response(JSON.stringify(make384Vector(2)), { status: 200 });
  }) as unknown as typeof fetch;
  const recovered = await fetchHuggingFaceEmbedding('query: test', {
    token: 'hf_test',
    fetchImpl: mockFetch429ThenOk,
    maxRetries: 2,
  });
  assert.equal(rateAttempts, 2);
  assert.equal(recovered.length, 384);

  // 6. Provider unavailable (503) exhausts bounded retries
  console.log('✔ Test 6: HTTP 503 provider unavailable exhausts bounded retries');
  let unavailableAttempts = 0;
  const mockFetch503 = (async () => {
    unavailableAttempts++;
    return new Response('Service Unavailable', { status: 503 });
  }) as unknown as typeof fetch;
  await assert.rejects(
    () =>
      fetchHuggingFaceEmbedding('query: test', {
        token: 'hf_test',
        fetchImpl: mockFetch503,
        maxRetries: 2,
      }),
    (err: unknown) => err instanceof HostedEmbeddingError && err.statusCode === 503
  );
  assert.equal(unavailableAttempts, 3); // initial + 2 retries

  // 7. Timeout error retries boundedly and fails cleanly
  console.log('✔ Test 7: TimeoutError triggers bounded retries and fails cleanly');
  let timeoutAttempts = 0;
  const mockFetchTimeout = (async () => {
    timeoutAttempts++;
    const err = new Error('The operation timed out');
    err.name = 'TimeoutError';
    throw err;
  }) as unknown as typeof fetch;
  await assert.rejects(
    () =>
      fetchHuggingFaceEmbedding('query: test', {
        token: 'hf_test',
        fetchImpl: mockFetchTimeout,
        timeoutMs: 1000,
        maxRetries: 1,
      }),
    (err: unknown) => err instanceof HostedEmbeddingError && /timed out/i.test(err.message)
  );
  assert.equal(timeoutAttempts, 2);

  // 8. Malformed responses rejected
  console.log('✔ Test 8: Malformed / wrong-dimension responses rejected');
  assert.throws(
    () => parseFeatureExtractionOutput([1, 2, 3]),
    (err: unknown) => err instanceof HostedEmbeddingError && /384-dimensional/i.test(err.message)
  );
  assert.throws(
    () => parseFeatureExtractionOutput([]),
    (err: unknown) => err instanceof HostedEmbeddingError
  );

  // 9. EMBEDDING_PROVIDER=huggingface never initializes local Transformers
  console.log('✔ Test 9: EMBEDDING_PROVIDER=huggingface keeps localModelInitialized=false');
  const prevProv = process.env.EMBEDDING_PROVIDER;
  process.env.EMBEDDING_PROVIDER = 'huggingface';
  const status = getEmbeddingRuntimeStatus();
  assert.equal(status.provider, 'huggingface');
  assert.equal(status.localModelInitialized, false);
  if (prevProv === undefined) delete process.env.EMBEDDING_PROVIDER;
  else process.env.EMBEDDING_PROVIDER = prevProv;

  console.log('\n🎉 ALL HOSTED HUGGING FACE EMBEDDING TESTS PASSED! (100% OK)');
}

runHuggingFaceEmbeddingTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
