# Priest Ranking & Eligibility Implementation Plan

## Objective
Segregate **mandatory eligibility checks** (pass/fail) from **weighted scoring factors** (`0%` to `100%`) in the PujaCircle backend so only qualifying priests are ranked and returned to the user.

---

## 1. Schema & Query Parameters (`backend/src/schemas/priest.schema.ts`)
Extend `priestFilterParamsSchema` with optional search/ranking parameters (preserving backwards compatibility for existing `GET /api/v1/priests` callers):

- **Eligibility (Mandatory):**
  - `maxPrice` (`number`, optional): Maximum budget in INR (`priest_services.price`)
  - `date` (`string`, optional, `YYYY-MM-DD`): Requested ceremony date
  - `pujaCatalogId` / `ceremony` (`string`, optional): Required ceremony offering
- **Scoring Preferences (Optional):**
  - `preferredLanguage` (`string`, optional): Preferred language (e.g. `Bengali`)
  - `pincode` / `serviceArea` (`string`, optional): Preferred location
  - `minExperience` (`number`, optional): Preferred minimum years of experience

---

## 2. New Service (`backend/src/services/priest-ranking.service.ts`)

### `checkPriestEligibility(priest, preferences): boolean`
Filters out priests that fail mandatory conditions:
1. **Budget:** If `maxPrice` is provided, the priest's active service price (for the requested ceremony, or minimum active service price) must be `<= maxPrice`.
2. **Availability:** If `date` is provided, the priest must have at least one available slot on that date (checked via `AvailabilityService`, respecting the 12-hour advance buffer, `priest_availability_exceptions`, and existing `CONFIRMED` bookings).
3. **Ceremony:** If `pujaCatalogId` / `ceremony` is provided, the priest must have an active matching entry in `priest_services`.

### `calculatePriestScore(priest, preferences): number`
Computes a weighted match percentage (`0` to `100`, rounded) for eligible priests:
- **Location (`0.30` / 30%):** `1.0` for exact `pincode` match, `0.6` for `service_areas` / `city` match, `0.0` otherwise
- **Rating (`0.25` / 25%):** `priest_profiles.rating / 5`
- **Language (`0.20` / 20%):** `1.0` if `preferredLanguage` is in `priest_profiles.languages`, else `0.0`
- **Experience (`0.15` / 15%):** `min(experience_years / 20, 1.0)`
- **Reviews (`0.10` / 10%):** Normalized `priest_profiles.review_count` (e.g. `min(review_count / 50, 1.0)`)

Final percentage: `Math.round(weightedSum * 100)` (e.g., `87` for `87%`).

### `rankPriests(priests, preferences)`
1. Filter priests using `checkPriestEligibility()`.
2. Score each eligible priest using `calculatePriestScore()`.
3. Sort descending by score.

---

## 3. Integration (`backend/src/services/priest.service.ts`)
Update `searchPriests(params)`:
1. Fetch `APPROVED` priests along with their active `priest_services` (and availability if `date` is provided).
2. Pass the list through `priestRankingService.rankPriests(priests, params)`.
3. Return the sorted `PriestViewModel[]` (optionally including `matchScore`).

---

## 4. Controller & Route (`priest.controller.ts` & `priest.routes.ts`)
- No route changes required: `GET /api/v1/priests` already validates query parameters with `priestFilterParamsSchema` and delegates to `priestService.searchPriests(req.query)`.
