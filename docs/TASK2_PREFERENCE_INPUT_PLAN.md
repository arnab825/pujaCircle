# Task 2 — Build the Preference Input (`PreferenceTextBox.tsx`)

## Objective
Allow devotees to describe their puja requirements in plain text (e.g., *"I need a Bengali-speaking priest for a traditional Durga Puja near Salt Lake. My budget is ₹5,000, and I prefer 18 October."*) instead of manually selecting multiple filters.

> **Scope Note:** Task 2 only builds the **input UI component**. Keyword/regex parsing (Task 3) and detected-preference chips (Task 4) will be added later.

---

## 1. Files Involved
- **New:** `frontend/src/components/priest/PreferenceTextBox.tsx`
- **Existing (integration):** `frontend/src/pages/public/PriestListingPage.tsx`

---

## 2. Component Responsibilities (`PreferenceTextBox.tsx`)
1. **Heading & Description:** Display `"Find your ideal priest"` and a short subtitle.
2. **Controlled Textarea:** Let users type their requirements in their own words.
3. **Clickable Example Prompts (`TRY AN EXAMPLE`):**
   - `"Find a Hindi-speaking priest for Satyanarayan Puja."`
   - `"I need an experienced priest near Jadavpur."`
   - `"Find a priest for Durga Puja within ₹5,000."`
   - Clicking an example fills the textarea with that text.
4. **Submit Button (`Find Matching Priests`):**
   - Calls `onSubmit(text)` to pass the entered text up to `PriestListingPage.tsx`.
   - Does **not** perform scoring or API calls itself.

### Props Interface
```ts
interface PreferenceTextBoxProps {
  onSubmit: (text: string) => void;
}
```

---

## 3. Data Flow
1. User types requirements (or clicks an example prompt) in `PreferenceTextBox.tsx`.
2. User clicks **Find Matching Priests**.
3. `PreferenceTextBox.tsx` calls `onSubmit(text)`.
4. `PriestListingPage.tsx` receives the raw text (ready to be passed to the Task 3 parser).

---

## 4. Completion Checklist
- [ ] Create `frontend/src/components/priest/PreferenceTextBox.tsx`
- [ ] Add a controlled `<textarea>`
- [ ] Add clickable example prompts
- [ ] Add the **Find Matching Priests** submit button
- [ ] Wire `onSubmit` in `PriestListingPage.tsx`
- [ ] Verify typing, clicking examples, and submitting work as expected
