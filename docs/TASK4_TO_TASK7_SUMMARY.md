# PujaCircle — Beginner's Guide to Tasks 4 to 7

This document explains **what each task does, why we built it, and how it works** in simple terms.

---

## Task 4 — Showing & Managing "Understood" Preferences (`UnderstoodChips`)

### Concept
When a devotee types a sentence like:
> *"I need a Bengali-speaking priest for Durga Puja near Salt Lake within ₹5,000."*

The parser (Task 3) pulls out `Language: Bengali`, `Ceremony: Durga Puja`, `Location: Salt Lake`, and `Maximum Budget: ₹5,000`.
**Task 4** shows those detected items as **small removable chips** (`×`) on the page so the user can:
1. **See** what the app understood from their sentence.
2. **Remove** any single chip (for example, click `×` on `Location: Salt Lake`) without losing the other filters.
3. **See a helpful message** if the app couldn't detect any specific filters—and automatically fall back to searching with their original words.

### Files Changed
- `frontend/src/components/priest/UnderstoodChips.tsx` — displays the removable chips.
- `frontend/src/pages/public/PriestListingPage.tsx` — connects the text box, parser, chips, and empty-state message.

---

## Task 5 — Preventing Stale Search Results

### Concept
Imagine a user clicks **Filter A**, then 50ms later clicks **Filter B**, and then **Filter C**.
Because network requests take time, the response for **Filter A** might arrive *after* **Filter C** and accidentally overwrite the screen with old results!
**Task 5** verifies that `PriestListingPage.tsx` uses:
- A **250ms debounce** (waits briefly for the user to finish typing/clicking).
- An **`AbortController`** (cancels older in-flight requests so only the **latest** request updates the page).

---

## Task 6 — Smart Priest Ranking & Date Availability

### Concept
Instead of showing priests in a random order, we rank them in **two steps**:

1. **Step 1: Mandatory Eligibility (Pass / Fail)**
   - Does the priest offer the requested **ceremony**?
   - Is their price within the user's **maximum budget**?
   - Are they **available on the requested date** (checking working hours, leaves/blocks, and existing bookings)?
   - *If any answer is No, the priest is excluded.*

2. **Step 2: Weighted Score (`0%` to `100%`)**
   For every eligible priest, we calculate a match percentage using these weights:
   - **Location (30%):** Exact pincode = `100%`, matching city/area = `60%`, otherwise `0%`.
   - **Rating (25%):** Based on the priest's average star rating out of `5`.
   - **Language (20%):** `100%` if they speak the requested language.
   - **Experience (15%):** Years of experience (maxed at `20` years).
   - **Reviews (10%):** Number of reviews (using a smooth log curve so 500 reviews doesn't unfairly crush 30 reviews).

   Finally, priests are sorted from **highest `matchScore` to lowest**.

### Files Changed
- `backend/src/services/priest-ranking.service.ts` — eligibility checks, weighted scoring, and sorting.
- `backend/src/services/priest.service.ts` — checks date availability via `AvailabilityService` and applies pagination *after* ranking.
- `backend/src/views/priest.view.ts` — adds `matchScore` and `isAvailableOnDate` to the API response type.

---

## Task 7 — Showing Match Score & Reasons on `PriestCard`

### Concept
A number like `92%` is helpful, but users also want to know **why** a priest got that score.
**Task 7** sends a `scoreBreakdown` list from the backend and displays it on each `PriestCard`:
- A **Match Score** gauge (`Great Match!`, `Good Match`, or `Partial Match`) with a semi-circular progress arc.
- **Match Breakdown** bars (`Location`, `Rating`, `Language`, `Experience`, `Reviews`) showing each factor's percentage.
- **Reason chips** (`Matched`, `Partial`, `Unmatched`) explaining each factor in plain English.

### Files Changed
- `backend/src/services/priest-ranking.service.ts` & `backend/src/views/priest.view.ts` — generates `scoreBreakdown`.
- `frontend/src/types/priest.types.ts` — adds `MatchStatus`, `PriestMatchFactor`, `matchScore`, and `scoreBreakdown`.
- `frontend/src/components/priest/PriestCard.tsx` — renders the Match Score gauge, breakdown bars, and reason chips.
