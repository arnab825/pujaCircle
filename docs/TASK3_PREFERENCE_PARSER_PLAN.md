# Task 3 — Create `parsePreferences.ts` (Natural-Language Preference Parser)

## Objective
Convert a devotee's plain-text sentence (from `PreferenceTextBox.tsx`) into structured preferences using simple **keyword matching**, **regular expressions**, and **text normalization** (no AI/NLP libraries yet).

---

## 1. File Location
- **New:** `frontend/src/lib/parsePreferences.ts`

---

## 2. Supported Categories
| Category | Example Input | Extracted Key | Extracted Value |
|---|---|---|---|
| **Language** | `"Bengali-speaking"` | `language` | `"Bengali"` |
| **Ceremony** | `"Durga Puja"` | `ceremony` | `"Durga Puja"` |
| **Location** | `"700064"` or `"Salt Lake"` | `pincode` / `location` | `"700064"` / `"Salt Lake"` |
| **Budget** | `"within ₹5,000"` | `maxPrice` | `5000` |
| **Date** | `"10 December 2026"` | `date` | `"2026-12-10"` |

> **Important:**
> - **Pincodes** are detected reliably via 6-digit regex (`/\b\d{6}\b/`).
> - **Localities/Cities** are matched against a controlled list of known service areas (not arbitrary words after `"near"`).
> - **Incomplete dates** (e.g. `"tomorrow"`, `"next Sunday"`, `"18 October"` without a year) should not be silently assumed as a confirmed booking date.

---

## 3. Output Structure
```ts
export interface ParsedPreference {
  key: 'language' | 'ceremony' | 'pincode' | 'location' | 'maxPrice' | 'date';
  label: string;
  value: string | number;
}
```
The original raw sentence is preserved separately for future Stage 2 semantic search.

---

## 4. Connection to Other Tasks
1. **Task 2 (`PreferenceTextBox.tsx`):** User enters a sentence.
2. **Task 3 (`parsePreferences.ts`):** Extracts `ParsedPreference[]`.
3. **Task 4 (`UnderstoodChips.tsx`):** Displays extracted preferences as removable chips.
4. **Task 5 (`PriestListingPage.tsx`):** Sends extracted preferences to `GET /api/v1/priests`.

---

## 5. Completion Checklist
- [ ] Create `frontend/src/lib/parsePreferences.ts`
- [ ] Define `ParsedPreference` interface
- [ ] Add language keyword matching
- [ ] Add ceremony keyword matching
- [ ] Extract budget (`maxPrice`) via regex
- [ ] Extract & validate full dates (`YYYY-MM-DD`) via regex
- [ ] Extract 6-digit pincode or known location names
- [ ] Handle missing/unrecognized inputs safely without crashing
