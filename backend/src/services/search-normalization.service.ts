/**
 * [SERVICE] Search Normalization Service
 * Normalizes English, Bengali (বাংলা), and Romanized Bengali search text
 * into canonical tokens, numerals, languages, ceremonies, locations, and budget cues.
 */

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

export const LANGUAGE_ALIASES: Array<{ canonical: string; patterns: string[] }> = [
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

export const CEREMONY_ALIASES: Array<{ canonical: string; patterns: string[] }> = [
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

export const LOCATION_ALIASES: Array<{ canonical: string; patterns: string[] }> = [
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

const FILLER_WORDS = [
  // English
  'i need', 'i want', 'looking for', 'find me', 'find', 'search', 'a', 'an', 'the',
  'priest', 'purohit', 'acharya', 'pandit', 'for', 'near', 'around', 'in', 'on',
  'at', 'with', 'and', 'my', 'is', 'prefer', 'speaking', 'experienced', 'years', 'yrs',
  // Romanized Bengali
  'ami', 'amar', 'ekjon', 'pujari', 'chai', 'dorkar', 'lagbe', 'kache', 'er', 'jonno',
  'moddhe', 'niche', 'kom', 'taka', 'takar', 'bhasha', 'bolte', 'pare',
  // Bengali
  'আমি', 'আমার', 'একজন', 'পুরোহিত', 'পণ্ডিত', 'আচার্য', 'চাই', 'দরকার', 'লাগবে',
  'কাছে', 'জন্য', 'মধ্যে', 'নিচে', 'কম', 'টাকা', 'টাকার', 'বাজেট', 'ভাষা', 'বলতে', 'পারে',
];

/**
 * Converts Bengali digits to ASCII and normalizes whitespace & case.
 */
export function normalizeSearchText(raw: string): string {
  if (!raw) return '';
  const asciiDigits = raw.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] ?? d);
  return asciiDigits.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Escapes regex metacharacters for safe dynamic pattern matching.
 */
export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Strips matched structured phrases and filler words from the raw query,
 * preserving remaining ritual/intent keywords for semantic embedding search.
 */
export function stripStructuredPhrases(
  normalizedText: string,
  matchedPhrases: string[]
): string {
  let cleaned = normalizedText;

  // Strip budget expressions (EN, BN, Romanized BN)
  cleaned = cleaned.replace(
    /(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?|moddhe|niche|kom)\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\s*(?:takar|taka|rs\.?|inr|টাকার|টাকা))?/gi,
    ' '
  );
  cleaned = cleaned.replace(/[\d,]+\s*(?:takar|taka|টাকার|টাকা)\s*(?:moddhe|niche|kom|মধ্যে|নিচে)?/gi, ' ');
  cleaned = cleaned.replace(/₹\s*[\d,]+/g, ' ');

  // Strip experience expressions
  cleaned = cleaned.replace(/\b\d+\s*\+?\s*(?:years?|yrs?|bochor)\b/gi, ' ');

  // Strip 6-digit pincodes and dates
  cleaned = cleaned.replace(/\b\d{6}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  cleaned = cleaned.replace(/\b\d{1,2}\s+[a-z]+\s+\d{4}\b/gi, ' ');

  // Strip matched entity phrases (longest first)
  const sortedPhrases = [...matchedPhrases].sort((a, b) => b.length - a.length);
  for (const phrase of sortedPhrases) {
    if (!phrase) continue;
    cleaned = cleaned.replace(new RegExp(`${escapeRegExp(phrase)}(?:-speaking)?`, 'gi'), ' ');
  }

  // Strip filler words
  const sortedFillers = [...FILLER_WORDS].sort((a, b) => b.length - a.length);
  for (const filler of sortedFillers) {
    cleaned = cleaned.replace(new RegExp(`(^|\\s)${escapeRegExp(filler)}(?=\\s|$)`, 'gi'), ' ');
  }

  return cleaned.replace(/[.,!?।]+/g, ' ').replace(/\s+/g, ' ').trim();
}
