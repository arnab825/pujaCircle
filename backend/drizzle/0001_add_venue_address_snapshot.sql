-- Add immutable JSONB venue address snapshot to bookings
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS venue_address_snapshot jsonb;
