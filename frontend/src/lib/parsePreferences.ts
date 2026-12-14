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
  'Ballygunge',
  'New Town',
  'Howrah',
  'Beleghata',
  'Dum Dum',
  'Tollygunge',
  'Garia',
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

/**
 * Parses a natural-language puja requirement sentence into structured preferences.
 * Uses simple keyword matching and regular expressions (no AI/NLP).
 */
export function parsePreferences(rawText: string): ParsedPreference[] {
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

  // 3. Location (6-digit pincode first, otherwise known locality/city)
  const pincodeMatch = text.match(/\b\d{6}\b/);
  if (pincodeMatch) {
    results.push({ key: 'pincode', label: 'Pincode', value: pincodeMatch[0] });
  } else {
    const matchedLocation = KNOWN_LOCATIONS.find((loc) => text.includes(loc.toLowerCase()));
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
