# Smart Priest Matching — Target Architecture

## 1. Design Principles
1. **Single Search Pipeline:** One unified `GET /api/v1/priests` pipeline combining structured filters, multilingual intent extraction, `multilingual-e5-small` + `pgvector` semantic retrieval, batch availability checks, and deterministic ranking.
2. **Backend as Source of Truth:** Canonical ceremony catalog matching, location resolution (`resolveSearchLocation`), and PII stripping happen on the backend—never duplicated in React components.
3. **Immutable Booking History:** `bookings.venue_address_snapshot` (`jsonb`) preserves the exact venue address at booking creation, decoupled from future edits, deletions, or `replaceAddressId` replacements.
4. **Clean Frontend State:** A single `useReducer` / URL-synchronized search state in `PriestListingPage.tsx` with explicit `loading`, `error`, `empty`, and `stale` handling.

---

## 2. End-to-End Request & Data Flow

```
User Input (Unified SearchInput: Keyword or EN/BN/Romanized-BN NL Query)
   │
   ▼
GET /api/v1/priests?q=...&pincode=...&selectedAddressId=...&catalogId=...&language=...&maxPrice=...&date=...
   │
   ▼
[Backend: optionalAuth middleware -> req.user?.id]
   │
   ├──► 1. Query Understanding (QueryUnderstandingService + SearchNormalizationService)
   │       EN / BN / Romanized-BN -> SearchIntent (Zod-validated) + semanticQuery
   ├──► 1. Location Resolution (location-resolver.ts)
   │       explicit (pincode/area/city) > selectedAddressId > user default address > none
   │
   ├──► 2. Candidate Retrieval (priest.service.ts)
   │       ├── SQL Structured Filter Query (status=APPROVED, account=ACTIVE, location, language, minExp, catalog/service)
   │       └── Semantic Vector Query (if semanticQuery / q present)
   │             └── generateQueryEmbedding("query: ...") -> searchSemanticServices(pgvector <=>)
   │       ==> Union candidate priests, then apply mandatory eligibility filters uniformly
   │
   ├──► 3. Batch Availability Check (availability.service.ts)
   │       If `date` provided: batch-fetch exceptions & bookings for candidate IDs (no N+1)
   │
   ├──► 4. Unified Ranking & Explanation (priest-ranking.service.ts)
   │       checkPriestEligibility (ceremony, budget, date)
   │       + calculatePriestScoreWithBreakdown (Location, Rating, Language, Experience, Reviews, Semantic)
   │       (Neutral `not_specified` status when user omitted a preference)
   │
   └──► 5. Public ViewModel Projection (priest.view.ts)
           Strip PII (phoneNumber, email, banReason, rejectionReason) for public callers
           Return { priests, meta: { resolvedLocation, total, appliedFilters } }
```

---

## 3. Component & Module Responsibilities

### 3.1 Multilingual NLP & Query Understanding (Backend-Centralized)
- **Canonical Module:** `backend/src/services/query-understanding.service.ts` + `backend/src/services/search-normalization.service.ts` (validated by `backend/src/schemas/search-intent.schema.ts`)
- **Single Source of Truth:** Client-side `parsePreferences.ts` was removed to eliminate duplicate synonym/normalization tables; the frontend renders `meta.understoodPreferences` returned directly from `GET /api/v1/priests`.
- **Languages Supported:**
  - **English:** `"Bengali-speaking priest for Durga Puja near Salt Lake within ₹5000"`
  - **Bengali (`বাংলা`):** `"সল্ট লেকে ৫০০০ টাকার মধ্যে দুর্গাপূজার জন্য বাঙালি পুরোহিত চাই"`
  - **Romanized Bengali:** `"Salt Lake er kache 5000 takar moddhe Durga pujo er jonno Bangali purohit chai"`
- **Normalization Layer:** Map Bengali numerals (`০-৯` → `0-9`), Bengali/Romanized Bengali ceremony aliases (`দুর্গাপূজা`/`durga pujo` → `Durga Puja`), language aliases (`বাংলা`/`bangla` → `Bengali`), and budget cues (`টাকা`/`taka`/`moddhe`/`kom` → `maxPrice`).
- **Clean Reset:** Every new NL submission resets prior NL-derived structured filters before applying newly extracted intents.

### 3.2 Semantic Embedding Lifecycle (`multilingual-e5-small` + `pgvector`)
- **Write-Time Sync (`priest.service.ts`):**
  - `createPriestService` and `updatePriestService` compute `buildServiceEmbeddingText(service, catalog)` and SHA-256 `embeddingContentHash`.
  - If hash changed (or `embedding` is null), generate 384-d `passage:` vector via `generateDocumentEmbedding` and store `embedding`, `embeddingModel`, `embeddingContentHash` (with graceful non-blocking fallback if model warmup fails, logged for backfill).
- **Read-Time Retrieval (`semantic-search.service.ts`):**
  - Never short-circuit before semantic retrieval when SQL returns 0 rows.
  - Hydrate semantic-only candidate priests with the **exact same** projection (`displayName`, `completedPujas`, `services`) and apply mandatory eligibility/location/language/experience filters.
  - Feed `semanticRelevance.similarity` into `priest-ranking.service.ts` as a weighted/boost factor when `semanticQuery` is active.

### 3.3 Location Resolution & Address Management
- **Search Location (`backend/src/utils/location-resolver.ts`):**
  - Wire `resolveSearchLocation` into `PriestController.searchPriests` using `optionalAuth` middleware.
  - Priority: `explicit_search` (pincode/area/city) → `saved_selected` (`selectedAddressId`) → `saved_default` → `not_available`.
  - Never mutates `addresses` table.
- **Max-2 Address Replacement (`AddressesPage.tsx` + `BookingConfirmationDialog.tsx`):**
  - Expose `replaceAddressId?: string` on `CreateAddressRequest`.
  - When `addresses.length >= 2`, prompt user to pick which saved address to replace and pass `replaceAddressId` to `POST /api/v1/addresses`.

### 3.4 Immutable Booking Address Snapshot
- **Schema (`backend/src/models/booking.model.ts` + Drizzle migration):**
  - Add `venueAddressSnapshot: jsonb('venue_address_snapshot').$type<VenueAddressSnapshot | null>()` to `bookings`.
- **Write Path (`backend/src/services/booking.service.ts`):**
  - Inside `createBooking`, copy `{ houseNo, street, locality, villageTown, city, district, state, pincode }` from the validated `addresses` row into `bookings.venueAddressSnapshot`.
- **Read Path (`backend/src/views/booking.view.ts`):**
  - `venueAddressSnapshot: b.venueAddressSnapshot || b.address || undefined` so historical bookings remain intact even if `addressId` becomes `NULL` or the saved address is edited/replaced.

## 4. Implemented Module Map

### Backend
- **SearchIntentSchema:** `backend/src/schemas/priest.schema.ts` (`priestFilterParamsSchema`)
- **SearchNormalizationService:** `backend/src/services/search-normalization.service.ts`
- **QueryUnderstandingService:** `backend/src/services/query-understanding.service.ts`
- **LocationResolver:** `backend/src/utils/location-resolver.ts` (invoked with `optionalAuth` in `backend/src/routes/priest.routes.ts`)
- **PriestSearchService:** `backend/src/services/priest-search.service.ts` (delegated from `priest.service.ts`, includes `syncServiceEmbedding`)
- **PriestRankingService:** `backend/src/services/priest-ranking.service.ts`
- **Booking Address Snapshot:** `backend/src/models/booking.model.ts`, `backend/drizzle/0001_add_venue_address_snapshot.sql`, `backend/src/services/booking.service.ts`, `backend/src/views/booking.view.ts`

### Frontend
- **UnifiedPriestSearch:** `frontend/src/components/priest/search/UnifiedPriestSearch.tsx`
- **SearchInput:** `frontend/src/components/priest/search/SearchInput.tsx`
- **SearchPreferenceChips:** `frontend/src/components/priest/search/SearchPreferenceChips.tsx`
- **ActiveSearchLocation:** `frontend/src/components/priest/search/ActiveSearchLocation.tsx`
- **SearchFilters:** `frontend/src/components/priest/search/SearchFilters.tsx`
- **PriestResults:** `frontend/src/components/priest/search/PriestResults.tsx`
- **SearchEmptyState:** `frontend/src/components/priest/search/SearchEmptyState.tsx`
- **Address Replacement:** `frontend/src/types/address.types.ts`, `frontend/src/pages/user/AddressesPage.tsx`
