import assert from 'node:assert/strict';
import {
  normalizeSearchText,
  stripStructuredPhrases,
} from '@/services/search-normalization.service.js';
import {
  checkPriestEligibility,
  calculatePriestScoreWithBreakdown,
  rankPriests,
  RankablePriest,
} from '@/services/priest-ranking.service.js';
import { toBookingViewModel } from '@/views/booking.view.js';
import { priestFilterParamsSchema } from '@/schemas/priest.schema.js';

async function runSmartSearchTests() {
  console.log('\n--- 🪔 PujaCircle Smart Priest Matching Unit Tests ---');

  // 1. Bengali numeral & text normalization
  console.log('✔ Test 1: normalizeSearchText handles Bengali digits & whitespace');
  assert.equal(
    normalizeSearchText('  সল্ট লেকে ৫০০০ টাকার মধ্যে দুর্গাপূজা  '),
    'সল্ট লেকে 5000 টাকার মধ্যে দুর্গাপূজা'
  );

  // 2. stripStructuredPhrases preserves semantic ritual intent
  console.log('✔ Test 2: stripStructuredPhrases removes budget/location/language/fillers');
  const residual = stripStructuredPhrases(
    normalizeSearchText('I need a Bengali-speaking priest for Satyanarayan Puja near Salt Lake within ₹5,000'),
    ['bengali', 'salt lake']
  );
  assert.equal(residual, 'satyanarayan');

  const romanizedResidual = stripStructuredPhrases(
    normalizeSearchText('Salt Lake er kache 3000 takar moddhe Griha Pravesh pujo'),
    ['salt lake']
  );
  assert.equal(romanizedResidual, 'griha pravesh');

  // 3. Schema validation for unified search params
  console.log('✔ Test 3: priestFilterParamsSchema validates unified query params');
  const parsed = priestFilterParamsSchema.parse({
    q: 'Bengali priest for Durga Puja',
    pincode: '700091',
    maxPrice: '5000',
    page: '1',
    limit: '20',
  });
  assert.equal(parsed.q, 'Bengali priest for Durga Puja');
  assert.equal(parsed.maxPrice, 5000);
  assert.equal(parsed.page, 1);

  // 4. Eligibility checks (catalogId OR serviceName, budget, rating, date)
  console.log('✔ Test 4: checkPriestEligibility handles ceremony, budget, rating & date');
  const samplePriest: RankablePriest = {
    id: 'p1',
    pincode: '700091',
    city: 'Kolkata',
    serviceAreas: ['Salt Lake'],
    languages: ['Bengali', 'Sanskrit'],
    rating: 4.8,
    reviewCount: 25,
    experienceYears: 12,
    isAvailableOnDate: true,
    services: [
      {
        pujaCatalogId: '11111111-1111-1111-1111-111111111111',
        serviceName: 'Durga Puja',
        price: 4500,
        isActive: true,
      },
    ],
  };

  assert.equal(
    checkPriestEligibility(samplePriest, {
      catalogId: '11111111-1111-1111-1111-111111111111',
      maxPrice: 5000,
      date: '2026-10-20',
    }),
    true
  );
  assert.equal(
    checkPriestEligibility(samplePriest, {
      catalogId: '11111111-1111-1111-1111-111111111111',
      maxPrice: 3000,
    }),
    false
  );
  assert.equal(
    checkPriestEligibility(
      { ...samplePriest, isAvailableOnDate: false },
      { date: '2026-10-20' }
    ),
    false
  );

  // 5. Ranking & score breakdown (not_specified vs matched, semantic integration)
  console.log('✔ Test 5: calculatePriestScoreWithBreakdown & semanticRelevance');
  const unfiltered = calculatePriestScoreWithBreakdown(samplePriest, {});
  const locFactor = unfiltered.scoreBreakdown.find((f) => f.key === 'location');
  const langFactor = unfiltered.scoreBreakdown.find((f) => f.key === 'language');
  assert.equal(locFactor?.status, 'not_specified');
  assert.equal(langFactor?.status, 'not_specified');

  const semanticScored = calculatePriestScoreWithBreakdown(
    {
      ...samplePriest,
      semanticRelevance: { similarity: 0.9, matchedServices: ['Durga Puja'] },
    },
    { semanticQuery: 'durgotsav', pincode: '700091', language: 'Bengali' }
  );
  const semFactor = semanticScored.scoreBreakdown.find((f) => f.key === 'semantic');
  assert.equal(semFactor?.status, 'matched');
  assert.equal(semFactor?.score, 90);
  // Canonical 30/25/20/15/10 weights remain consistent even when semanticQuery is present
  assert.ok(semanticScored.matchScore >= 80 && semanticScored.matchScore <= 100);

  // 5b. Verify soft language/experience preferences do not exclude priests unless strict
  console.log('✔ Test 5b: Soft preferences rank rather than exclude unless strict');
  const nonBengaliPriest: RankablePriest = {
    ...samplePriest,
    id: 'p-non-bn',
    languages: ['Hindi'],
    experienceYears: 2,
  };
  assert.equal(
    checkPriestEligibility(nonBengaliPriest, { language: 'Bengali', minExperience: 5 }),
    true
  );
  assert.equal(
    checkPriestEligibility(nonBengaliPriest, {
      language: 'Bengali',
      strictLanguage: true,
    }),
    false
  );
  assert.equal(
    checkPriestEligibility(nonBengaliPriest, {
      minExperience: 5,
      strictExperience: true,
    }),
    false
  );

  // 5c. Verify LocationResolver explicit_search priority & geo validation
  console.log('✔ Test 5c: resolveSearchLocation validates explicit location & never falls back');
  const { resolveSearchLocation } = await import('@/utils/location-resolver.js');
  const explicitArea = await resolveSearchLocation({ explicitArea: 'Salt Lake' });
  assert.equal(explicitArea.source, 'explicit_search');
  assert.equal(explicitArea.area, 'Salt Lake');
  assert.equal(explicitArea.validated, true);
  assert.equal(explicitArea.isOverride, false);

  const unknownArea = await resolveSearchLocation({ explicitArea: 'Atlantis' });
  assert.equal(unknownArea.source, 'explicit_search');
  assert.equal(unknownArea.validated, false);

  const noLoc = await resolveSearchLocation({});
  assert.equal(noLoc.source, 'not_available');

  // 6. Deterministic ranking order
  console.log('✔ Test 6: rankPriests sorts descending by matchScore');
  const weakerPriest: RankablePriest = {
    ...samplePriest,
    id: 'p2',
    pincode: '700001',
    languages: ['Hindi'],
    rating: 3.5,
  };
  const ranked = rankPriests([weakerPriest, samplePriest], {
    pincode: '700091',
    language: 'Bengali',
  });
  assert.equal(ranked[0].id, 'p1');
  assert.equal(ranked[1].id, 'p2');

  // 7. Booking address snapshot preservation when live address is deleted (null)
  console.log('✔ Test 7: toBookingViewModel preserves venueAddressSnapshot when address is deleted');
  const snapshot = {
    houseNo: 'Flat 4B',
    locality: 'Salt Lake',
    city: 'Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    pincode: '700091',
  };
  const vm = toBookingViewModel({
    id: 'b1',
    bookingReference: 'PC-2026-TEST01',
    serviceName: 'Durga Puja',
    servicePrice: 4500,
    totalPrice: 4500,
    bookingDate: '2026-10-20',
    startTime: '09:00',
    endTime: '11:00',
    status: 'CONFIRMED',
    paymentStatus: 'PENDING',
    address: null,
    venueAddressSnapshot: snapshot,
  });
  assert.deepEqual(vm.venueAddressSnapshot, snapshot);
  assert.deepEqual(vm.address, snapshot);

  console.log('\n🎉 ALL SMART SEARCH & SNAPSHOT TESTS PASSED SUCCESSFULLY! (100% OK)');
}

runSmartSearchTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
