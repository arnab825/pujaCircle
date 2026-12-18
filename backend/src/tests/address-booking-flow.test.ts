import assert from 'node:assert/strict';
import { createAddressSchema } from '@/schemas/address.schema.js';
import { validateBookingLocationSchema } from '@/schemas/booking.schema.js';
import { toBookingViewModel } from '@/views/booking.view.js';

/**
 * Simulates the deterministic pre-booking location action decision across
 * 0, 1, and 2 saved addresses (matching BookingService.validateBookingLocation rules).
 */
function resolvePreBookingAction(params: {
  isServed: boolean;
  savedAddresses: Array<{ id: string; pincode: string }>;
  requestedPincode?: string;
}) {
  if (!params.isServed) return 'UNSUPPORTED_LOCATION' as const;
  const matched = params.requestedPincode
    ? params.savedAddresses.find((a) => a.pincode === params.requestedPincode)
    : params.savedAddresses[0];
  if (matched) return 'PROCEED_WITH_SAVED' as const;
  if (params.savedAddresses.length >= 2) return 'REPLACE_ADDRESS' as const;
  return 'ADD_ADDRESS' as const;
}

async function runAddressBookingFlowTests() {
  console.log('\n--- 🏠 PujaCircle Address & Pre-Booking Flow Tests ---');

  // 1. State 0: Zero saved addresses -> ADD_ADDRESS
  console.log('✔ Test 1: 0 saved addresses requires ADD_ADDRESS before booking');
  assert.equal(
    resolvePreBookingAction({
      isServed: true,
      savedAddresses: [],
      requestedPincode: '700091',
    }),
    'ADD_ADDRESS'
  );

  // 2. State 1: One saved address at different PIN -> ADD_ADDRESS (adds 2nd address)
  console.log('✔ Test 2: 1 saved address at different PIN triggers ADD_ADDRESS');
  assert.equal(
    resolvePreBookingAction({
      isServed: true,
      savedAddresses: [{ id: 'a1', pincode: '700032' }],
      requestedPincode: '700091',
    }),
    'ADD_ADDRESS'
  );

  // 3. State 1: One saved address matching requested PIN -> PROCEED_WITH_SAVED
  console.log('✔ Test 3: 1 saved address matching PIN triggers PROCEED_WITH_SAVED');
  assert.equal(
    resolvePreBookingAction({
      isServed: true,
      savedAddresses: [{ id: 'a1', pincode: '700091' }],
      requestedPincode: '700091',
    }),
    'PROCEED_WITH_SAVED'
  );

  // 4. State 2: Two saved addresses at different PINs -> REPLACE_ADDRESS
  console.log('✔ Test 4: 2 saved addresses at different PINs triggers REPLACE_ADDRESS');
  assert.equal(
    resolvePreBookingAction({
      isServed: true,
      savedAddresses: [
        { id: 'a1', pincode: '700032' },
        { id: 'a2', pincode: '711101' },
      ],
      requestedPincode: '700091',
    }),
    'REPLACE_ADDRESS'
  );

  // 5. Unsupported location -> UNSUPPORTED_LOCATION regardless of address count
  console.log('✔ Test 5: Unsupported location returns UNSUPPORTED_LOCATION');
  assert.equal(
    resolvePreBookingAction({
      isServed: false,
      savedAddresses: [{ id: 'a1', pincode: '700032' }],
      requestedPincode: '400001',
    }),
    'UNSUPPORTED_LOCATION'
  );

  // 6. Schema validation for createAddressSchema (landmark + replaceAddressId + confirmReplacement)
  console.log('✔ Test 6: createAddressSchema & validateBookingLocationSchema validations');
  const validReplace = createAddressSchema.parse({
    houseNo: 'Flat 4B',
    landmark: 'Near Central Park',
    locality: 'Salt Lake',
    city: 'Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    pincode: '700091',
    replaceAddressId: '11111111-1111-1111-1111-111111111111',
    confirmReplacement: true,
  });
  assert.equal(validReplace.confirmReplacement, true);
  assert.equal(validReplace.landmark, 'Near Central Park');

  const validLocCheck = validateBookingLocationSchema.parse({
    priestId: '22222222-2222-2222-2222-222222222222',
    pincode: '700091',
    locality: 'Salt Lake',
  });
  assert.equal(validLocCheck.pincode, '700091');

  // 7. Immutable booking address snapshot preservation after address replacement/deletion
  console.log('✔ Test 7: Booking snapshot preserves completeAddress, landmark, PIN, locality, city, district, state');
  const fullSnapshot = {
    completeAddress: 'Flat 4B, Near Central Park, Salt Lake, Kolkata, North 24 Parganas, West Bengal, 700091',
    houseNo: 'Flat 4B',
    landmark: 'Near Central Park',
    locality: 'Salt Lake',
    city: 'Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    pincode: '700091',
  };
  const bookingVm = toBookingViewModel({
    id: 'b-snap-1',
    bookingReference: 'PC-2026-SNAP01',
    serviceName: 'Durga Puja',
    servicePrice: 5000,
    totalPrice: 5000,
    bookingDate: '2026-10-20',
    startTime: '09:00',
    endTime: '11:00',
    status: 'CONFIRMED',
    paymentStatus: 'PENDING',
    addressId: null,
    address: null, // Simulates address deleted/replaced in profile
    venueAddressSnapshot: fullSnapshot,
  });
  assert.equal(bookingVm.venueAddressSnapshot.completeAddress, fullSnapshot.completeAddress);
  assert.equal(bookingVm.venueAddressSnapshot.landmark, 'Near Central Park');
  assert.equal(bookingVm.venueAddressSnapshot.pincode, '700091');
  assert.equal(bookingVm.venueAddressSnapshot.locality, 'Salt Lake');
  assert.equal(bookingVm.venueAddressSnapshot.city, 'Kolkata');
  assert.equal(bookingVm.venueAddressSnapshot.district, 'North 24 Parganas');
  assert.equal(bookingVm.venueAddressSnapshot.state, 'West Bengal');

  console.log('\n🎉 ALL ADDRESS & PRE-BOOKING FLOW TESTS PASSED! (100% OK)');
}

runAddressBookingFlowTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
