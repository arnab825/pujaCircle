export interface ParsedPreference {
  key: 'language' | 'ceremony' | 'pincode' | 'location' | 'maxPrice' | 'date';
  label: string;
  value: string | number;
}

const LANGUAGES = [
  'Bengali',
  'Hindi',
  'Sanskrit',
  'Marathi',
  'Gujarati',
  'Tamil',
];

const CEREMONIES = [
  'Durga Puja',
  'Satyanarayan Puja',
  'Satyanarayan Katha',
  'Griha Pravesh',
  'Rudrabhishek',
  'Navagraha Shanti',
  'Ganapati Havan',
  'Vastu Shanti',
  'Lakshmi Puja',
  'Saraswati Puja',
];

const KNOWN_LOCATIONS = [
  'Salt Lake',
  'Jadavpur',
  'Kolkata',
  'Bardhaman',
  'Ballygunge',
  'New Town',
  'Howrah',
  'Beleghata',
  'Dum Dum',
  'Tollygunge',
  'Garia',
  'Durgapur',
  'Asansol',
  'Siliguri',
  'Hooghly',
  'Nadia',
  'South 24 Parganas',
  'North 24 Parganas',
];

const MONTHS: Record<string, string> = {
  january: '01', jan: '01',
  february: '02', feb: '02',
  march: '03', mar: '03',
  april: '04', apr: '04',
  may: '05',
  june: '06', jun: '06',
  july: '07', jul: '07',
  august: '08', aug: '08',
  september: '09', sep: '09', sept: '09',
  october: '10', oct: '10',
  november: '11', nov: '11',
  december: '12', dec: '12',
};

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

function findFuzzyLocation(text: string, locations: string[]): string | undefined {
  const exact = locations.find((loc) => text.includes(loc.toLowerCase()));
  if (exact) return exact;

  const words = text.split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
  for (const loc of locations) {
    const locLower = loc.toLowerCase();
    if (locLower.length < 5) continue;
    const maxDist = locLower.length >= 8 ? 2 : 1;
    if (words.some((w) => editDistance(w, locLower) <= maxDist)) {
      return loc;
    }
  }
  return undefined;
}

/**
 * Parses a natural-language puja requirement sentence into structured preferences.
 * Uses simple keyword matching and regular expressions (no AI/NLP).
 */
export function parsePreferences(
  rawText: string,
  dynamicLocations: string[] = []
): ParsedPreference[] {
  if (!rawText || !rawText.trim()) return [];

  const text = rawText.trim().toLowerCase().replace(/\s+/g, ' ');
  const results: ParsedPreference[] = [];

  // 1. Language
  const matchedLang = LANGUAGES.find((lang) => text.includes(lang.toLowerCase()));
  if (matchedLang) {
    results.push({ key: 'language', label: 'Language', value: matchedLang });
  }

  // 2. Ceremony
  const matchedCeremony = CEREMONIES.find((c) => text.includes(c.toLowerCase()));
  if (matchedCeremony) {
    results.push({ key: 'ceremony', label: 'Ceremony', value: matchedCeremony });
  }

  // 3. Location (6-digit pincode first, otherwise dynamic + known locations longest-first)
  const pincodeMatch = text.match(/\b\d{6}\b/);
  if (pincodeMatch) {
    results.push({ key: 'pincode', label: 'Pincode', value: pincodeMatch[0] });
  } else {
    const allLocations = Array.from(
      new Set([...dynamicLocations, ...KNOWN_LOCATIONS].map((l) => l.trim()).filter(Boolean))
    ).sort((a, b) => b.length - a.length);
    const matchedLocation = findFuzzyLocation(text, allLocations);
    if (matchedLocation) {
      results.push({ key: 'location', label: 'Location', value: matchedLocation });
    }
  }

  // 4. Budget (e.g. "under ₹5,000", "within 5000", "budget is ₹5,000")
  const budgetMatch =
    text.match(/(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?)\s*₹?\s*([\d,]+)/) ||
    text.match(/₹\s*([\d,]+)/);
  if (budgetMatch) {
    const amount = Number(budgetMatch[1].replace(/,/g, ''));
    if (!Number.isNaN(amount) && amount > 0) {
      results.push({ key: 'maxPrice', label: 'Maximum Budget', value: amount });
    }
  }

  // 5. Full Date (e.g. "10 December 2026" or "2026-12-10" — ignores incomplete dates)
  const isoDateMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const textDateMatch = text.match(/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/);

  if (isoDateMatch) {
    const parsed = new Date(isoDateMatch[1]);
    if (!Number.isNaN(parsed.getTime())) {
      results.push({ key: 'date', label: 'Date', value: isoDateMatch[1] });
    }
  } else if (textDateMatch) {
    const day = textDateMatch[1].padStart(2, '0');
    const month = MONTHS[textDateMatch[2]];
    const year = textDateMatch[3];
    if (month) {
      const iso = `${year}-${month}-${day}`;
      const parsed = new Date(iso);
      if (!Number.isNaN(parsed.getTime())) {
        results.push({ key: 'date', label: 'Date', value: iso });
      }
    }
  }

  return results;
}

/**
 * Extracts the remaining ritual/service description for semantic embedding
 * by removing structured filter phrases (budget, pincode, date, location, language, filler words).
 */
export function extractSemanticQuery(rawText: string): string {
  if (!rawText || !rawText.trim()) return '';

  let cleaned = rawText.trim();

  // Remove budget phrases
  cleaned = cleaned.replace(
    /\b(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?)\s*₹?\s*[\d,]+/gi,
    ' '
  );
  cleaned = cleaned.replace(/₹\s*[\d,]+/g, ' ');

  // Remove 6-digit pincodes and full dates
  cleaned = cleaned.replace(/\b\d{6}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{1,2}\s+[a-z]+\s+\d{4}\b/gi, ' ');

  // Remove known languages & locations
  for (const lang of LANGUAGES) {
    cleaned = cleaned.replace(new RegExp(`\\b${lang}(?:-speaking)?\\b`, 'gi'), ' ');
  }
  for (const loc of KNOWN_LOCATIONS) {
    cleaned = cleaned.replace(new RegExp(`\\b${loc}\\b`, 'gi'), ' ');
  }

  // Remove common filler words
  cleaned = cleaned.replace(
    /\b(i need|i want|find|looking for|a|an|the|priest|purohit|for|near|in|on|at|with|and|my|is|prefer|speaking)\b/gi,
    ' '
  );

  return cleaned.replace(/[.,!?]+/g, ' ').replace(/\s+/g, ' ').trim();
}
