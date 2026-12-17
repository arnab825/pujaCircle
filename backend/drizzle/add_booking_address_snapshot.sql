
-- Database-level safeguard: enforce maximum of 2 saved addresses per user
CREATE OR REPLACE FUNCTION check_max_two_addresses()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM addresses WHERE user_id = NEW.user_id) >= 2 THEN
    RAISE EXCEPTION 'A user can have at most 2 saved addresses.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_max_two_addresses ON addresses;
CREATE TRIGGER trg_max_two_addresses
  BEFORE INSERT ON addresses
  FOR EACH ROW
  EXECUTE FUNCTION check_max_two_addresses();
