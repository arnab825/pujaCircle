# Smart Priest Matching — Implementation Roadmap

This roadmap sequences the stabilization, refactoring, and completion of Smart Priest Matching into 6 dependency-ordered phases.

---

## Phase 1: Security, PII Hygiene & Booking Address Snapshot (Data Integrity)
**Dependencies:** None (foundational schema & API safety).  
**Scope:**
1. **Strip PII from Public Search:** In `backend/src/services/priest.service.ts` (`searchPriests`), exclude or strip `phoneNumber`, `email`, `banReason`, and `rejectionReason` for public callers (matching `getPriestById` behavior).
2. **Fix Priest Route Ownership (IDOR):** In `backend/src/controllers/priest.controller.ts` / `priest.routes.ts`, verify `resolvePriestProfileId(req.params.id) === resolvePriestProfileId(req.user.id)` (or `ADMIN`) on mutating `/:id/*` endpoints.
3. **Booking Address Snapshot Migration & Persistence:**
   - Add `venueAddressSnapshot` (`jsonb`) to `backend/src/models/booking.model.ts`.
   - Create a proper Drizzle migration SQL file adding `venue_address_snapshot` to `bookings` (and rename/document `add_booking_address_snapshot.sql` clarity).
   - Populate `venueAddressSnapshot` in `booking.service.ts` (`createBooking`) and prefer it in `booking.view.ts` (`toBookingViewModel`).

**Acceptance Criteria:**
- `GET /api/v1/priests` never returns `phoneNumber`, `email`, `banReason`, or `rejectionReason`.
- Updating/deleting an address after booking creation does not alter or erase `booking.venueAddressSnapshot`.
- A priest cannot mutate another priest's profile/services/schedule via `/:id/*`.

---

## Phase 2: Backend Search Pipeline, Embeddings & Location Resolution
**Dependencies:** Phase 1.  
**Scope:**
1. **Optional Auth & Location Resolver Integration:**
   - Add `optionalAuth` middleware to `GET /api/v1/priests` in `backend/src/routes/priest.routes.ts`.
   - Wire `resolveSearchLocation` (`backend/src/utils/location-resolver.ts`) into `PriestController.searchPriests` / `PriestService.searchPriests`.
2. **Fix Hybrid SQL + Semantic Retrieval (`priest.service.ts`):**
   - Remove the early `if (records.length === 0) return [];` before semantic search.
   - Deduplicate the priest query into a shared helper (`fetchFormattedPriestsByIds`) so semantic-only candidates include `displayName`, `completedPujas`, and `services`.
   - Apply mandatory location/language/experience/ceremony/budget filters uniformly to all candidates (including semantic matches).
3. **Write-Time Embedding Sync:**
   - Update `createPriestService` and `updatePriestService` in `priest.service.ts` to compute `embedding`, `embeddingModel`, and `embeddingContentHash` when service text changes.
4. **Batch Availability Filtering:**
   - Replace per-priest `availabilityService.getDaySlots` N+1 calls in `searchPriests` with batch exception/booking queries.
5. **Clean Schema Params:**
   - Either implement or remove unused `ritualSlug`, `minPrice`, `minRating` in `priest.schema.ts` and `priest.service.ts`.

**Acceptance Criteria:**
- A semantic query whose exact keywords are absent in SQL still returns relevant priests via `pgvector` cosine similarity.
- Newly created or updated `priest_services` automatically receive 384-d `multilingual-e5-small` embeddings.
- `resolveSearchLocation` resolves `explicit_search` > `saved_selected` > `saved_default` > `not_available` without modifying saved addresses.

---

## Phase 3: Ranking, Eligibility & Score Explanations
**Dependencies:** Phase 2.  
**Scope:**
1. **Align Catalog Eligibility:** In `backend/src/services/priest-ranking.service.ts` (`checkPriestEligibility`), match `catalogId` via `pujaCatalogId === catalogId` OR matched catalog name/service (consistent with SQL).
2. **Integrate Semantic Relevance into Ranking:** Factor `semanticRelevance.similarity` into `calculatePriestScoreWithBreakdown` when `semanticQuery` is present, and add a `semantic` factor to `scoreBreakdown`.
3. **Neutral `not_specified` Status:** Distinguish `not_specified` (when user did not specify location/language) from `unmatched` (when user specified one and priest doesn't match).

**Acceptance Criteria:**
- Priests matched semantically receive a transparent semantic relevance factor in `scoreBreakdown`.
- Unfiltered browsing does not display misleading red `"Unmatched"` badges for unspecified criteria.

---

## Phase 4: Multilingual NLP Parser (English, Bengali, Romanized Bengali)
**Dependencies:** Phase 2 & 3 (for aligned filter keys).  
**Scope:**
1. **Expand `frontend/src/lib/parsePreferences.ts`:**
   - Normalize Bengali numerals (`০-৯` → `0-9`) and Unicode Bengali text (stop stripping non-ASCII in `findFuzzyLocation` / tokenization).
   - Add Bengali & Romanized Bengali dictionaries for languages (`বাংলা`/`bangla` → `Bengali`, `হিন্দি` → `Hindi`, etc.), ceremonies (`দুর্গাপূজা`/`durga pujo` → `Durga Puja`, `গৃহপ্রবেশ`/`grihoprobesh` → `Griha Pravesh`, `সত্যনারায়ণ`/`satyanarayan`, `অন্নপ্রাশন`/`annaprashan`, `বিবাহ`/`biye`, etc.), and budget cues (`টাকা`/`taka`, `মধ্যে`/`moddhe`, `নিচে`/`niche`/`kom`).
   - Align `LANGUAGES` with `POPULAR_LANGUAGES` (include Kannada, Telugu) and support `minExperience` extraction (e.g., `10+ years`, `experienced`).
   - Accept dynamic catalog ceremony names from `catalogApi` rather than a static 10-item list.
2. **Clean `extractSemanticQuery`:** Strip matched ceremonies, dynamic locations, and Bengali/Romanized Bengali filler words while preserving meaningful ritual intent.

**Acceptance Criteria:**
- English, Bengali (`বাংলা`), and Romanized Bengali queries extract language, ceremony, location/pincode, budget, experience, and date accurately and produce a clean `semanticQuery`.

---

## Phase 5: Frontend Search Consolidation, Address Replacement & UX
**Dependencies:** Phase 2, 3, 4.  
**Scope:**
1. **Consolidate `PriestListingPage.tsx` State:**
   - Replace fragmented `useState` hooks with a single `searchReducer` and URL query-param synchronization.
   - Fix `useEffect` dependencies (include `effectiveLocality`), fix `appliedFiltersCount` / `hasActiveFilters`, and reset prior NL filters on new `PreferenceTextBox` submission.
   - Allow temporary location override directly from the saved-address banner.
2. **Error, Loading & Empty States:**
   - Update `priestApi.getPriests` to propagate errors (except aborts) and render a dedicated error + retry state in `PriestListingPage.tsx`.
   - Update empty-state copy to reflect `parsedPincode` / `parsedLocation` when active.
3. **Frontend `PriestCard.tsx` & Types:**
   - Add `semanticRelevance` and `not_specified` status to `frontend/src/types/priest.types.ts` and render them cleanly in `PriestCard.tsx`.
4. **Max-2 Address Replacement UI:**
   - Add `replaceAddressId` to `CreateAddressRequest` (`frontend/src/types/address.types.ts`).
   - Implement replacement selection in `AddressesPage.tsx` and inline address creation/replacement in `BookingConfirmationDialog.tsx`.

**Acceptance Criteria:**
- Zero stale-filter leaks across consecutive searches.
- Network/API failures display an error banner with retry instead of `"No Priests Found"`.
- Users with 2 saved addresses can replace one seamlessly in both `AddressesPage` and `BookingConfirmationDialog`.

---

## Phase 6: Comprehensive Test Suite & Documentation Sync
**Dependencies:** Phases 1–5.  
**Scope:**
1. **Backend Tests (`backend/src/tests/`):**
   - Unit tests for `priest-ranking.service.ts`, `location-resolver.ts`, `embedding-text.ts`, `semantic-search.service.ts` (mocked DB/vector), `address.service.ts` (max-2 + replacement), and `booking.service.ts` (`venueAddressSnapshot` preservation).
2. **Frontend Tests:**
   - Unit tests for `parsePreferences.ts` (English, Bengali, Romanized Bengali, `extractSemanticQuery`).
3. **Documentation Cleanup:**
   - Update `docs/backend-documentation.md`, `docs/frontend-documentation.md`, and archive/reconcile outdated task summaries (`TASK2`, `TASK3`, `TASK4_TO_TASK7_SUMMARY`).

**Acceptance Criteria:**
- All backend and frontend unit/integration tests pass via `npm test` and `npm run typecheck`.
- Documentation accurately reflects the implemented architecture.
