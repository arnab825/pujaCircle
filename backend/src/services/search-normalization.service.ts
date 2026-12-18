import { DetectedLanguage } from '@/schemas/search-intent.schema.js';

/**
 * [SERVICE] Search Normalization Service
 * Handles language detection (English, Bengali script, Romanized Bengali, mixed),
 * Bengali numeral conversion, inflection/transliteration normalization,
 * canonical catalog & location synonym tables, and semantic residual extraction.
 */

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

export interface LanguageAliasEntry {
  canonical: string;
  patterns: string[];
}

export const LANGUAGE_ALIASES: LanguageAliasEntry[] = [
  { canonical: 'Bengali', patterns: ['bengali', 'bangla', 'bangali', 'বাংলাভাষী', 'বাঙালি', 'বাংলায়', 'বাংলা'] },
  { canonical: 'Hindi', patterns: ['hindi', 'হিন্দিভাষী', 'হিন্দিতে', 'হিন্দি'] },
  { canonical: 'Sanskrit', patterns: ['sanskrit', 'সংস্কৃতভাষী', 'সংস্কৃতে', 'সংস্কৃত'] },
  { canonical: 'Marathi', patterns: ['marathi', 'মারাঠি'] },
  { canonical: 'Gujarati', patterns: ['gujarati', 'গুজরাটি'] },
  { canonical: 'Tamil', patterns: ['tamil', 'তামিল'] },
  { canonical: 'Telugu', patterns: ['telugu', 'তেলেগু'] },
  { canonical: 'Kannada', patterns: ['kannada', 'কন্নড়'] },
  { canonical: 'English', patterns: ['english', 'ইংরেজি'] },
];

export interface CeremonySynonymEntry {
  canonical: string;
  /** Matched against normalized text (stems & inflections included) */
  patterns: string[];
  /** Multilingual aliases appended to service embeddings for cross-lingual E5 retrieval */
  embeddingAliases: string[];
}

export const CEREMONY_ALIASES: CeremonySynonymEntry[] = [
  {
    canonical: 'Durga Puja',
    patterns: [
      'durga puja', 'durga pujo', 'durga pujor', 'durgapuja', 'durgapujo', 'durgapujor',
      'durgotsav', 'দুর্গাপূজার', 'দুর্গাপূজা', 'দুর্গা পূজার', 'দুর্গা পূজা', 'দুর্গাপুজোর', 'দুর্গাপুজো',
    ],
    embeddingAliases: ['Durga Puja', 'Durga Pujo', 'দুর্গাপূজা', 'Durgotsav'],
  },
  {
    canonical: 'Satyanarayan Puja',
    patterns: [
      'satyanarayan puja', 'satyanarayan pujo', 'satyanarayan pujor', 'satyanarayan katha',
      'satyanarayan', 'সত্যনারায়ণ পূজার', 'সত্যনারায়ণ পূজা', 'সত্যনারায়ণ', 'সত্যনারায়ন',
    ],
    embeddingAliases: ['Satyanarayan Puja', 'Satyanarayan Katha', 'সত্যনারায়ণ পূজা'],
  },
  {
    canonical: 'Griha Pravesh',
    patterns: [
      'griha pravesh', 'grihoprobesh', 'griho probesh', 'griha probesh', 'ghore otha',
      'গৃহপ্রবেশের', 'গৃহপ্রবেশ', 'গৃহ প্রবেশের', 'গৃহ প্রবেশ',
    ],
    embeddingAliases: ['Griha Pravesh', 'Grihoprobesh', 'গৃহপ্রবেশ'],
  },
  {
    canonical: 'Lakshmi Puja',
    patterns: [
      'lakshmi puja', 'lakshmi pujo', 'lokkhi puja', 'lokkhi pujo', 'lokkhi pujor', 'kojagari',
      'লক্ষ্মী পূজার', 'লক্ষ্মী পূজা', 'লক্ষ্মী পুজোর', 'লক্ষ্মী পুজো', 'কোজাগরী',
    ],
    embeddingAliases: ['Lakshmi Puja', 'Lokkhi Pujo', 'লক্ষ্মী পূজা'],
  },
  {
    canonical: 'Saraswati Puja',
    patterns: [
      'saraswati puja', 'saraswati pujo', 'saraswati pujor', 'saraswati',
      'সরস্বতী পূজার', 'সরস্বতী পূজা', 'সরস্বতী পুজোর', 'সরস্বতী পুজো',
    ],
    embeddingAliases: ['Saraswati Puja', 'Saraswati Pujo', 'সরস্বতী পূজা'],
  },
  {
    canonical: 'Rudrabhishek',
    patterns: [
      'rudrabhishek', 'rudrabhishekam', 'shiva puja', 'shiv pujo',
      'রুদ্রাভিষেকের', 'রুদ্রাভিষেক', 'শিব পূজার', 'শিব পূজা',
    ],
    embeddingAliases: ['Rudrabhishek', 'Shiva Puja', 'রুদ্রাভিষেক'],
  },
  {
    canonical: 'Navagraha Shanti',
    patterns: ['navagraha shanti', 'navagraha', 'nobogroho', 'নবগ্রহ শান্তি', 'নবগ্রহ'],
    embeddingAliases: ['Navagraha Shanti', 'Nobogroho', 'নবগ্রহ শান্তি'],
  },
  {
    canonical: 'Ganapati Havan',
    patterns: [
      'ganapati havan', 'ganesh puja', 'ganesh pujo', 'ganapati puja',
      'গণেশ পূজার', 'গণেশ পূজা', 'গণপতি',
    ],
    embeddingAliases: ['Ganapati Havan', 'Ganesh Puja', 'গণেশ পূজা'],
  },
  {
    canonical: 'Vastu Shanti',
    patterns: ['vastu shanti', 'vastu puja', 'bastu puja', 'bastu pujo', 'বাস্তু শান্তি', 'বাস্তু পূজা'],
    embeddingAliases: ['Vastu Shanti', 'Bastu Pujo', 'বাস্তু শান্তি'],
  },
  {
    canonical: 'Annaprashan',
    patterns: ['annaprashan', 'onhoprashon', 'mukhe bhat', 'mukhebhat', 'অন্নপ্রাশনের', 'অন্নপ্রাশন', 'মুখেভাত'],
    embeddingAliases: ['Annaprashan', 'Mukhe Bhat', 'অন্নপ্রাশন'],
  },
  {
    canonical: 'Vivaha',
    patterns: ['vivaha', 'biye', 'biyer', 'wedding puja', 'marriage puja', 'বিবাহের', 'বিবাহ', 'বিয়ের', 'বিয়ে'],
    embeddingAliases: ['Vivaha', 'Biye', 'বিবাহ'],
  },
  {
    canonical: 'Shraddha',
    patterns: ['shraddha', 'shradh', 'sraddho', 'শ্রাদ্ধের', 'শ্রাদ্ধ'],
    embeddingAliases: ['Shraddha', 'Sraddho', 'শ্রাদ্ধ'],
  },
];

export interface LocationAliasEntry {
  canonical: string;
  type: 'area' | 'city' | 'district';
  city?: string;
  district?: string;
  state: string;
  patterns: string[];
}

export const LOCATION_ALIASES: LocationAliasEntry[] = [
  {
    canonical: 'Salt Lake',
    type: 'area',
    city: 'Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    patterns: ['salt lake', 'saltlake', 'bidhannagar', 'সল্ট লেকে', 'সল্টলেকে', 'সল্ট লেক', 'সল্টলেক', 'বিধাননগর'],
  },
  {
    canonical: 'Jadavpur',
    type: 'area',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    patterns: ['jadavpur', 'jadabpur', 'যাদবপুরে', 'যাদবপুর'],
  },
  {
    canonical: 'Kolkata',
    type: 'city',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    patterns: ['kolkata', 'calcutta', 'কলকাতায়', 'কলকাতাতে', 'কলকাতা'],
  },
  {
    canonical: 'New Town',
    type: 'area',
    city: 'Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    patterns: ['new town', 'newtown', 'rajarhat', 'নিউ টাউনে', 'নিউটাউনে', 'নিউ টাউন', 'নিউটাউন', 'রাজারহাট'],
  },
  {
    canonical: 'Ballygunge',
    type: 'area',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    patterns: ['ballygunge', 'baligunge', 'বালিগঞ্জে', 'বালিগঞ্জ'],
  },
  {
    canonical: 'Howrah',
    type: 'city',
    city: 'Howrah',
    district: 'Howrah',
    state: 'West Bengal',
    patterns: ['howrah', 'haora', 'হাওড়ায়', 'হাওড়াতে', 'হাওড়া'],
  },
  {
    canonical: 'Beleghata',
    type: 'area',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    patterns: ['beleghata', 'beliaghata', 'বেলেঘাটায়', 'বেলেঘাটা'],
  },
  {
    canonical: 'Dum Dum',
    type: 'area',
    city: 'Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    patterns: ['dum dum', 'dumdum', 'দমদমে', 'দমদম'],
  },
  {
    canonical: 'Tollygunge',
    type: 'area',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    patterns: ['tollygunge', 'taliganj', 'টালিগঞ্জে', 'টালিগঞ্জ'],
  },
  {
    canonical: 'Garia',
    type: 'area',
    city: 'Kolkata',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    patterns: ['garia', 'গড়িয়ায়', 'গড়িয়া'],
  },
  {
    canonical: 'Bardhaman',
    type: 'city',
    city: 'Bardhaman',
    district: 'Purba Bardhaman',
    state: 'West Bengal',
    patterns: ['bardhaman', 'burdwan', 'বর্ধমানে', 'বর্ধমান'],
  },
  {
    canonical: 'Durgapur',
    type: 'city',
    city: 'Durgapur',
    district: 'Paschim Bardhaman',
    state: 'West Bengal',
    patterns: ['durgapur', 'দুর্গাপুরে', 'দুর্গাপুর'],
  },
  {
    canonical: 'Asansol',
    type: 'city',
    city: 'Asansol',
    district: 'Paschim Bardhaman',
    state: 'West Bengal',
    patterns: ['asansol', 'আসানসোলে', 'আসানসোল'],
  },
  {
    canonical: 'Siliguri',
    type: 'city',
    city: 'Siliguri',
    district: 'Darjeeling',
    state: 'West Bengal',
    patterns: ['siliguri', 'শিলিগুড়িতে', 'শিলিগুড়ি'],
  },
  {
    canonical: 'Hooghly',
    type: 'district',
    district: 'Hooghly',
    state: 'West Bengal',
    patterns: ['hooghly', 'hugli', 'হুগলিতে', 'হুগলি'],
  },
  {
    canonical: 'Nadia',
    type: 'district',
    district: 'Nadia',
    state: 'West Bengal',
    patterns: ['nadia', 'নদিয়ায়', 'নদিয়া'],
  },
  {
    canonical: 'South 24 Parganas',
    type: 'district',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    patterns: ['south 24 parganas', 'দক্ষিণ ২৪ পরগনা'],
  },
  {
    canonical: 'North 24 Parganas',
    type: 'district',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    patterns: ['north 24 parganas', 'উত্তর ২৪ পরগনা'],
  },
];

export const MONTHS: Record<string, string> = {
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

const ROMANIZED_BN_MARKERS = [
  'pujo', 'pujor', 'purohit', 'chai', 'dorkar', 'lagbe', 'moddhe', 'taka', 'takar',
  'kache', 'bhashi', 'bhasha', 'probesh', 'grihoprobesh', 'lokkhi', 'biye', 'obhigg',
  'te', 'er', 'jonno', 'amar', 'ekjon', 'barir', 'bari',
];

const ENGLISH_MARKERS = [
  'find', 'priest', 'for', 'near', 'under', 'below', 'within', 'speaking', 'show',
  'any', 'home', 'experienced', 'search', 'actually', 'need', 'want', 'looking',
];

const FILLER_WORDS = [
  'i need', 'i want', 'looking for', 'find me', 'find', 'search', 'show', 'priests', 'priest',
  'a', 'an', 'the', 'purohit', 'acharya', 'pandit', 'for', 'near', 'around', 'in', 'on',
  'at', 'with', 'and', 'my', 'is', 'prefer', 'speaking', 'experienced', 'years', 'yrs',
  'actually', 'instead', 'rather', 'any', 'puja', 'pujo',
  'ami', 'amar', 'ekjon', 'pujari', 'chai', 'dorkar', 'lagbe', 'kache', 'er', 'te', 'e', 'jonno',
  'moddhe', 'niche', 'kom', 'takar', 'taka', 'bhashi', 'bhasha', 'bolte', 'pare', 'obhigg',
  'আমি', 'আমার', 'একজন', 'পুরোহিত', 'পণ্ডিত', 'আচার্য', 'চাই', 'দরকার', 'লাগবে',
  'কাছে', 'জন্য', 'মধ্যে', 'নিচে', 'কম', 'টাকার', 'টাকা', 'বাজেট', 'ভাষা', 'বলতে', 'পারে', 'অভিজ্ঞ',
];

/**
 * Detects English, Bengali script, and Romanized Bengali tokens in a query.
 */
export function detectQueryLanguages(rawQuery: string): {
  detectedLanguages: DetectedLanguage[];
  isMixedLanguage: boolean;
} {
  if (!rawQuery || !rawQuery.trim()) {
    return { detectedLanguages: [], isMixedLanguage: false };
  }

  const detected = new Set<DetectedLanguage>();
  if (/[\u0980-\u09FF]/.test(rawQuery)) {
    detected.add('bn');
  }

  const asciiWords = rawQuery
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  if (asciiWords.length > 0) {
    const hasRomanBn = asciiWords.some((w) => ROMANIZED_BN_MARKERS.includes(w));
    const hasEnglish = asciiWords.some((w) => ENGLISH_MARKERS.includes(w));

    if (hasRomanBn) detected.add('roman_bn');
    if (hasEnglish || (!hasRomanBn && asciiWords.some((w) => /[a-z]/.test(w)))) {
      detected.add('en');
    }
  }

  const list = Array.from(detected);
  return {
    detectedLanguages: list,
    isMixedLanguage: list.length > 1,
  };
}

/**
 * Converts Bengali digits to ASCII and normalizes whitespace & case.
 */
export function normalizeSearchText(raw: string): string {
  if (!raw) return '';
  const asciiDigits = raw.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] ?? d);
  return asciiDigits.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Looks up multilingual aliases for a canonical ceremony name (used in embedding enrichment).
 */
export function getCeremonyEmbeddingAliases(ceremonyName: string): string[] {
  const lower = ceremonyName.trim().toLowerCase();
  const entry = CEREMONY_ALIASES.find(
    (c) =>
      c.canonical.toLowerCase() === lower ||
      c.patterns.some((p) => p === lower)
  );
  return entry ? entry.embeddingAliases : [];
}

/**
 * Strips matched structured phrases and filler words from the normalized query,
 * preserving remaining semantic requirements.
 */
export function stripStructuredPhrases(
  normalizedText: string,
  matchedPhrases: string[]
): string {
  let cleaned = normalizedText;

  cleaned = cleaned.replace(
    /(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?|moddhe|niche|kom)\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\s*(?:takar|taka|rs\.?|inr|টাকার|টাকা))?/gi,
    ' '
  );
  cleaned = cleaned.replace(/[\d,]+\s*(?:takar|taka|টাকার|টাকা)\s*(?:moddhe|niche|kom|মধ্যে|নিচে)?/gi, ' ');
  cleaned = cleaned.replace(/₹\s*[\d,]+/g, ' ');
  cleaned = cleaned.replace(/\b\d+\s*\+?\s*(?:years?|yrs?|bochor)\b/gi, ' ');
  cleaned = cleaned.replace(/\b\d{6}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{1,2}\s+[a-z]+\s+\d{4}\b/gi, ' ');

  const sortedPhrases = [...matchedPhrases].sort((a, b) => b.length - a.length);
  for (const phrase of sortedPhrases) {
    if (!phrase) continue;
    cleaned = cleaned.replace(new RegExp(`${escapeRegExp(phrase)}(?:-speaking)?`, 'gi'), ' ');
  }

  const sortedFillers = [...FILLER_WORDS].sort((a, b) => b.length - a.length);
  for (const filler of sortedFillers) {
    cleaned = cleaned.replace(new RegExp(`(^|\\s)${escapeRegExp(filler)}(?=\\s|$)`, 'gi'), ' ');
  }

  return cleaned.replace(/[.,!?।]+/g, ' ').replace(/\s+/g, ' ').trim();
}
