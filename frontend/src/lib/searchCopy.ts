export type SearchUILanguage = 'en' | 'bn';

export interface SearchCopy {
  heading: string;
  subtitle: string;
  searchPlaceholder: string;
  findButton: string;
  filtersButton: string;
  resetSearch: string;
  tryExamples: string;
  examples: string[];
  understoodLabel: string;
  smartMatchFallback: string;
  clarificationTitle: string;
  activeLocationLabel: string;
  tempOverrideBadge: string;
  savedAddressNote: (pin: string) => string;
  savedLocationLabel: string;
  defaultBadge: string;
  changeLocation: string;
  useSavedAddress: string;
  clearLocation: string;
  searchAnotherArea: string;
  manageAddresses: string;
  addPujaLocation: string;
  addLocationPrompt: string;
  locationPlaceholder: string;
  apply: string;
  cancel: string;
  popularCeremonies: string;
  filteringForCeremony: string;
  clear: string;
  filterLanguageLabel: string;
  filterLocationLabel: string;
  filterLocationPlaceholder: string;
  filterExperienceLabel: string;
  filterBudgetLabel: string;
  filterBudgetPlaceholder: string;
  filterDateLabel: string;
  resultsSingular: string;
  resultsPlural: string;
  loadingInitial: string;
  updatingResults: string;
  errorTitle: string;
  errorFallback: string;
  tryAgain: string;
  emptyTitleDefault: string;
  emptyTitleLocation: (loc: string) => string;
  emptyDescDefault: string;
  emptyDescLocation: (loc: string) => string;
}

export const SEARCH_COPY: Record<SearchUILanguage, SearchCopy> = {
  en: {
    heading: 'Find an Accredited Priest for Your Puja',
    subtitle:
      'Search by ceremony, locality, PIN code, language, or describe what you need in English, Bengali, or Romanized Bengali.',
    searchPlaceholder:
      'e.g. "Bengali priest for Durga Puja in Salt Lake under 5000" or "Satyanarayan Puja"',
    findButton: 'Find Matching Priests',
    filtersButton: 'Filters',
    resetSearch: 'Reset Search',
    tryExamples: 'Try:',
    examples: [
      'Find a Bengali priest for Durga Puja in Salt Lake under 5000.',
      'Hindi-speaking priest for Griha Pravesh in Kolkata.',
      'Salt Lake e 5000 takar modhye Durga Pujor purohit chai.',
    ],
    understoodLabel: 'Understood:',
    smartMatchFallback: 'Searching using semantic and keyword matching for your description.',
    clarificationTitle: 'Clarification needed:',
    activeLocationLabel: 'Search location:',
    tempOverrideBadge: 'Temporary override',
    savedAddressNote: (pin) => `Your saved default address (PIN ${pin}) has not been changed.`,
    savedLocationLabel: 'Matching Purohits serving PIN:',
    defaultBadge: 'Default',
    changeLocation: 'Change',
    useSavedAddress: 'Use saved address',
    clearLocation: 'Clear location',
    searchAnotherArea: 'Search another area',
    manageAddresses: 'Manage Addresses',
    addPujaLocation: '+ Add Puja Location',
    addLocationPrompt:
      'Save your puja venue address to automatically match verified Purohits serving your PIN code.',
    locationPlaceholder: 'Area or 6-digit PIN',
    apply: 'Apply',
    cancel: 'Cancel',
    popularCeremonies: 'Popular:',
    filteringForCeremony: 'Filtering priests for ceremony:',
    clear: 'Clear',
    filterLanguageLabel: 'Preferred Language',
    filterLocationLabel: 'Area / City / PIN Code',
    filterLocationPlaceholder: 'e.g. Salt Lake or 700091',
    filterExperienceLabel: 'Minimum Experience',
    filterBudgetLabel: 'Max Budget (₹)',
    filterBudgetPlaceholder: 'Any',
    filterDateLabel: 'Preferred Date',
    resultsSingular: 'Verified Purohit available',
    resultsPlural: 'Verified Purohits available',
    loadingInitial: 'Connecting to Vedic scholar directory...',
    updatingResults: 'Updating results...',
    errorTitle: 'Unable to Load Priests',
    errorFallback: 'Could not fetch priests. Please try again.',
    tryAgain: 'Try Again',
    emptyTitleDefault: 'No Priests Found',
    emptyTitleLocation: (loc) => `No Purohits Found for ${loc}`,
    emptyDescDefault:
      'No verified priests matched your search criteria. Try selecting another ceremony or resetting your search.',
    emptyDescLocation: (loc) =>
      `No verified Acharyas matched your active criteria in ${loc}. Your saved address was not used as a silent fallback.`,
  },
  bn: {
    heading: 'আপনার পূজার জন্য উপযুক্ত পুরোহিত খুঁজুন',
    subtitle:
      'পূজার নাম, এলাকা, পিন কোড, ভাষা লিখে অথবা বাংলা, ইংরেজি বা রোমানাইজড বাংলায় আপনার প্রয়োজন জানান।',
    searchPlaceholder:
      'যেমন: "সল্টলেকে ৫০০০ টাকার মধ্যে দুর্গাপূজার পুরোহিত চাই" বা "সত্যনারায়ণ পূজা"',
    findButton: 'উপযুক্ত পুরোহিত খুঁজুন',
    filtersButton: 'ফিল্টার',
    resetSearch: 'রিসেট করুন',
    tryExamples: 'উদাহরণ:',
    examples: [
      'সল্টলেকে ৫০০০ টাকার মধ্যে দুর্গাপূজার পুরোহিত চাই।',
      'কলকাতায় হিন্দিভাষী গৃহপ্রবেশের পুরোহিত চাই।',
      'হাওড়ায় অভিজ্ঞ পুরোহিত চাই।',
    ],
    understoodLabel: 'বোঝা গেছে:',
    smartMatchFallback: 'আপনার বিবরণ অনুযায়ী অর্থগত ও কীওয়ার্ড মিলিয়ে খোঁজা হচ্ছে।',
    clarificationTitle: 'আরও স্পষ্ট তথ্য প্রয়োজন:',
    activeLocationLabel: 'খোঁজার এলাকা:',
    tempOverrideBadge: 'অস্থায়ী পরিবর্তন',
    savedAddressNote: (pin) => `আপনার সংরক্ষিত ঠিকানা (পিন ${pin}) পরিবর্তন করা হয়নি।`,
    savedLocationLabel: 'আপনার এলাকার পিন অনুযায়ী পুরোহিত:',
    defaultBadge: 'ডিফল্ট',
    changeLocation: 'পরিবর্তন',
    useSavedAddress: 'সংরক্ষিত ঠিকানা ব্যবহার করুন',
    clearLocation: 'এলাকা মুছুন',
    searchAnotherArea: 'অন্য এলাকা খুঁজুন',
    manageAddresses: 'ঠিকানা পরিচালনা',
    addPujaLocation: '+ ঠিকানা যোগ করুন',
    addLocationPrompt:
      'আপনার এলাকার পিন কোড অনুযায়ী পুরোহিত পেতে পূজার ঠিকানা সংরক্ষণ করুন।',
    locationPlaceholder: 'এলাকা বা ৬-সংখ্যার পিন',
    apply: 'প্রয়োগ',
    cancel: 'বাতিল',
    popularCeremonies: 'জনপ্রিয়:',
    filteringForCeremony: 'নির্বাচিত পূজা:',
    clear: 'মুছুন',
    filterLanguageLabel: 'পছন্দের ভাষা',
    filterLocationLabel: 'এলাকা / শহর / পিন কোড',
    filterLocationPlaceholder: 'যেমন: সল্টলেক বা 700091',
    filterExperienceLabel: 'ন্যূনতম অভিজ্ঞতা',
    filterBudgetLabel: 'সর্বোচ্চ বাজেট (₹)',
    filterBudgetPlaceholder: 'যেকোনো',
    filterDateLabel: 'পছন্দের তারিখ',
    resultsSingular: 'জন যাচাইকৃত পুরোহিত উপলব্ধ',
    resultsPlural: 'জন যাচাইকৃত পুরোহিত উপলব্ধ',
    loadingInitial: 'পুরোহিতদের তালিকা লোড হচ্ছে...',
    updatingResults: 'তালিকা আপডেট হচ্ছে...',
    errorTitle: 'পুরোহিতদের তথ্য লোড করা যায়নি',
    errorFallback: 'অনুসন্ধান ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    tryAgain: 'আবার চেষ্টা করুন',
    emptyTitleDefault: 'কোনো পুরোহিত পাওয়া যায়নি',
    emptyTitleLocation: (loc) => `${loc}-এ কোনো পুরোহিত পাওয়া যায়নি`,
    emptyDescDefault:
      'আপনার শর্ত অনুযায়ী কোনো পুরোহিত পাওয়া যায়নি। অন্য পূজা নির্বাচন করুন বা ফিল্টার রিসেট করুন।',
    emptyDescLocation: (loc) =>
      `${loc} এলাকায় আপনার শর্ত অনুযায়ী কোনো পুরোহিত পাওয়া যায়নি। সংরক্ষিত ঠিকানায় স্বয়ংক্রিয়ভাবে ফিরে যাওয়া হয়নি।`,
  },
};
