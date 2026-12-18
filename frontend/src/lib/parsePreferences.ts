export interface ParsedPreference {
  key: 'language' | 'ceremony' | 'pincode' | 'location' | 'maxPrice' | 'minExperience' | 'date';
  label: string;
  value: string | number;
}

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

const LANGUAGE_ALIASES: Array<{ canonical: string; patterns: string[] }> = [
  { canonical: 'Bengali', patterns: ['bengali', 'bangla', 'bangali', 'বাংলা', 'বাঙালি', 'বাংলায়'] },
  { canonical: 'Hindi', patterns: ['hindi', 'হিন্দি', 'হিন্দিতে'] },
  { canonical: 'Sanskrit', patterns: ['sanskrit', 'সংস্কৃত', 'সংস্কৃতে'] },
  { canonical: 'Marathi', patterns: ['marathi', 'মারাঠি'] },
  { canonical: 'Gujarati', patterns: ['gujarati', 'গুজরাটি'] },
  { canonical: 'Tamil', patterns: ['tamil', 'তামিল'] },
  { canonical: 'Telugu', patterns: ['telugu', 'তেলেগু'] },
  { canonical: 'Kannada', patterns: ['kannada', 'কন্নড়'] },
  { canonical: 'English', patterns: ['english', 'ইংরেজি'] },
];

const CEREMONY_ALIASES: Array<{ canonical: string; patterns: string[] }> = [
  { canonical: 'Durga Puja', patterns: ['durga puja', 'durga pujo', 'durgapuja', 'durgapujo', 'durgotsav', 'দুর্গাপূজা', 'দুর্গা পূজা', 'দুর্গাপুজো'] },
  { canonical: 'Satyanarayan Puja', patterns: ['satyanarayan puja', 'satyanarayan pujo', 'satyanarayan katha', 'satyanarayan', 'সত্যনারায়ণ', 'সত্যনারায়ন'] },
  { canonical: 'Griha Pravesh', patterns: ['griha pravesh', 'grihoprobesh', 'griho probesh', 'griha probesh', 'ghore otha', 'গৃহপ্রবেশ', 'গৃহ প্রবেশ'] },
  { canonical: 'Lakshmi Puja', patterns: ['lakshmi puja', 'lakshmi pujo', 'lokkhi puja', 'lokkhi pujo', 'kojagari', 'লক্ষ্মী পূজা', 'লক্ষ্মী পুজো', 'কোজাগরী'] },
  { canonical: 'Saraswati Puja', patterns: ['saraswati puja', 'saraswati pujo', 'saraswati', 'সরস্বতী পূজা', 'সরস্বতী পুজো'] },
  { canonical: 'Rudrabhishek', patterns: ['rudrabhishek', 'rudrabhishekam', 'shiva puja', 'shiv pujo', 'রুদ্রাভিষেক', 'শিব পূজা'] },
  { canonical: 'Navagraha Shanti', patterns: ['navagraha shanti', 'navagraha', 'nobogroho', 'নবগ্রহ', 'নবগ্রহ শান্তি'] },
  { canonical: 'Ganapati Havan', patterns: ['ganapati havan', 'ganesh puja', 'ganesh pujo', 'ganapati puja', 'গণেশ পূজা', 'গণপতি'] },
  { canonical: 'Vastu Shanti', patterns: ['vastu shanti', 'vastu puja', 'bastu puja', 'bastu pujo', 'বাস্তু শান্তি', 'বাস্তু পূজা'] },
  { canonical: 'Annaprashan', patterns: ['annaprashan', 'onhoprashon', 'mukhe bhat', 'mukhebhat', 'অন্নপ্রাশন', 'মুখেভাত'] },
  { canonical: 'Vivaha', patterns: ['vivaha', 'biye', 'wedding puja', 'marriage puja', 'বিবাহ', 'বিয়ে'] },
  { canonical: 'Shraddha', patterns: ['shraddha', 'shradh', 'sraddho', 'শ্রাদ্ধ'] },
];

const LOCATION_ALIASES: Array<{ canonical: string; patterns: string[] }> = [
  { canonical: 'Salt Lake', patterns: ['salt lake', 'saltlake', 'bidhannagar', 'সল্ট লেক', 'সল্টলেক', 'বিধাননগর'] },
  { canonical: 'Jadavpur', patterns: ['jadavpur', 'jadabpur', 'যাদবপুর'] },
  { canonical: 'Kolkata', patterns: ['kolkata', 'calcutta', 'কলকাতা'] },
  { canonical: 'New Town', patterns: ['new town', 'newtown', 'rajarhat', 'নিউ টাউন', 'নিউটাউন', 'রাজারহাট'] },
  { canonical: 'Ballygunge', patterns: ['ballygunge', 'baligunge', 'বালিগঞ্জ'] },
  { canonical: 'Howrah', patterns: ['howrah', 'haora', 'হাওড়া'] },
  { canonical: 'Beleghata', patterns: ['beleghata', 'beliaghata', 'বেলেঘাটা'] },
  { canonical: 'Dum Dum', patterns: ['dum dum', 'dumdum', 'দমদম'] },
  { canonical: 'Tollygunge', patterns: ['tollygunge', 'taliganj', 'টালিগঞ্জ'] },
  { canonical: 'Garia', patterns: ['garia', 'গড়িয়া'] },
  { canonical: 'Bardhaman', patterns: ['bardhaman', 'burdwan', 'বর্ধমান'] },
  { canonical: 'Durgapur', patterns: ['durgapur', 'দুর্গাপুর'] },
  { canonical: 'Asansol', patterns: ['asansol', 'আসানসোল'] },
  { canonical: 'Siliguri', patterns: ['siliguri', 'শিলিগুড়ি'] },
  { canonical: 'Hooghly', patterns: ['hooghly', 'hugli', 'হুগলি'] },
  { canonical: 'Nadia', patterns: ['nadia', 'নদিয়া'] },
  { canonical: 'South 24 Parganas', patterns: ['south 24 parganas', 'দক্ষিণ ২৪ পরগনা'] },
  { canonical: 'North 24 Parganas', patterns: ['north 24 parganas', 'উত্তর ২৪ পরগনা'] },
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

function normalizeText(raw: string): string {
  const asciiDigits = raw.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] ?? d);
  return asciiDigits.trim().toLowerCase().replace(/\s+/g, ' ');
}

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

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parses natural-language preferences in English, Bengali, and Romanized Bengali
 * for instant client-side chip preview (mirrored by backend QueryUnderstandingService).
 */
export function parsePreferences(
  rawText: string,
  dynamicLocations: string[] = [],
  dynamicCeremonies: string[] = []
): ParsedPreference[] {
  if (!rawText || !rawText.trim()) return [];

  const text = normalizeText(rawText);
  const results: ParsedPreference[] = [];

  // 1. Language
  for (const lang of LANGUAGE_ALIASES) {
    if (lang.patterns.some((p) => text.includes(p))) {
      results.push({ key: 'language', label: 'Language', value: lang.canonical });
      break;
    }
  }

  // 2. Ceremony (aliases first, then dynamic catalog names)
  let matchedCeremony: string | undefined;
  for (const cer of CEREMONY_ALIASES) {
    if (cer.patterns.some((p) => text.includes(p))) {
      matchedCeremony = cer.canonical;
      break;
    }
  }
  if (!matchedCeremony && dynamicCeremonies.length > 0) {
    const sorted = [...dynamicCeremonies].sort((a, b) => b.length - a.length);
    matchedCeremony = sorted.find((c) => text.includes(c.toLowerCase()));
  }
  if (matchedCeremony) {
    results.push({ key: 'ceremony', label: 'Ceremony', value: matchedCeremony });
  }

  // 3. Location (6-digit pincode -> alias match -> dynamic/fuzzy match)
  const pincodeMatch = text.match(/\b\d{6}\b/);
  if (pincodeMatch) {
    results.push({ key: 'pincode', label: 'Pincode', value: pincodeMatch[0] });
  } else {
    let matchedLocation: string | undefined;
    for (const loc of LOCATION_ALIASES) {
      if (loc.patterns.some((p) => text.includes(p))) {
        matchedLocation = loc.canonical;
        break;
      }
    }
    if (!matchedLocation && dynamicLocations.length > 0) {
      const sortedDyn = Array.from(new Set(dynamicLocations.map((l) => l.trim()).filter(Boolean)))
        .sort((a, b) => b.length - a.length);
      matchedLocation = sortedDyn.find((l) => text.includes(l.toLowerCase()));
    }
    if (!matchedLocation) {
      const asciiWords = text.split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
      for (const loc of LOCATION_ALIASES) {
        const target = loc.canonical.toLowerCase();
        if (target.length < 5 || target.includes(' ')) continue;
        const maxDist = target.length >= 8 ? 2 : 1;
        if (asciiWords.some((w) => editDistance(w, target) <= maxDist)) {
          matchedLocation = loc.canonical;
          break;
        }
      }
    }
    if (matchedLocation) {
      results.push({ key: 'location', label: 'Location', value: matchedLocation });
    }
  }

  // 4. Budget (EN / BN / Romanized BN)
  const budgetMatch =
    text.match(/(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?|moddhe|niche|kom)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/) ||
    text.match(/([\d,]+)\s*(?:taka|takar|টাকা|টাকার)(?:\s*(?:moddhe|niche|kom|মধ্যে|নিচে))?/) ||
    text.match(/₹\s*([\d,]+)/);
  if (budgetMatch) {
    const amount = Number(budgetMatch[1].replace(/,/g, ''));
    if (!Number.isNaN(amount) && amount > 0) {
      results.push({ key: 'maxPrice', label: 'Max Budget', value: amount });
    }
  }

  // 5. Experience
  const expMatch = text.match(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?|bochor)\b/);
  if (expMatch) {
    const yrs = Number(expMatch[1]);
    if (!Number.isNaN(yrs) && yrs > 0 && yrs <= 80) {
      results.push({ key: 'minExperience', label: 'Min Experience', value: yrs });
    }
  }

  // 6. Date
  const isoDateMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const textDateMatch = text.match(/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/);
  if (isoDateMatch && !Number.isNaN(new Date(isoDateMatch[1]).getTime())) {
    results.push({ key: 'date', label: 'Date', value: isoDateMatch[1] });
  } else if (textDateMatch && MONTHS[textDateMatch[2]]) {
    const iso = `${textDateMatch[3]}-${MONTHS[textDateMatch[2]]}-${textDateMatch[1].padStart(2, '0')}`;
    if (!Number.isNaN(new Date(iso).getTime())) {
      results.push({ key: 'date', label: 'Date', value: iso });
    }
  }

  return results;
}

/**
 * Extracts residual semantic ritual intent for E5 embedding search.
 */
export function extractSemanticQuery(rawText: string): string {
  if (!rawText || !rawText.trim()) return '';

  let cleaned = normalizeText(rawText);

  cleaned = cleaned.replace(
    /(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?|moddhe|niche|kom)\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\s*(?:takar|taka|rs\.?|inr|টাকার|টাকা))?/gi,
    ' '
  );
  cleaned = cleaned.replace(/[\d,]+\s*(?:takar|taka|টাকার|টাকা)\s*(?:moddhe|niche|kom|মধ্যে|নিচে)?/gi, ' ');
  cleaned = cleaned.replace(/₹\s*[\d,]+/g, ' ');
  cleaned = cleaned.replace(/\b\d{1,2}\s*\+?\s*(?:years?|yrs?|bochor)\b/gi, ' ');
  cleaned = cleaned.replace(/\b\d{6}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{1,2}\s+[a-z]+\s+\d{4}\b/gi, ' ');

  const allPatterns = [
    ...LANGUAGE_ALIASES.flatMap((l) => l.patterns),
    ...LOCATION_ALIASES.flatMap((l) => l.patterns),
  ].sort((a, b) => b.length - a.length);

  for (const p of allPatterns) {
    cleaned = cleaned.replace(new RegExp(`${escapeRegExp(p)}(?:-speaking)?`, 'gi'), ' ');
  }

  cleaned = cleaned.replace(
    /\b(i need|i want|find me|find|looking for|a|an|the|priest|purohit|acharya|for|near|around|in|on|at|with|and|my|is|prefer|speaking|ami|amar|ekjon|chai|dorkar|kache|er|jonno)\b/gi,
    ' '
  );

  return cleaned.replace(/[.,!?।]+/g, ' ').replace(/\s+/g, ' ').trim();
}
