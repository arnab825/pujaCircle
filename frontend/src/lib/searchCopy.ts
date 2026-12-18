export interface SearchCopy {
  heading: string;
  subtitle: string;
  trustLineage: string;
  trustVidhi: string;
  trustZeroAdvance: string;
  heroCta: string;
  simpleTabTitle: string;
  simpleTabSubtitle: string;
  aiTabTitle: string;
  aiTabSubtitle: string;
  simplePlaceholder: string;
  aiPlaceholder: string;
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

export const SEARCH_COPY_EN: SearchCopy = {
  heading: 'Find an Accredited Priest for Your Puja',
  subtitle:
    'Discover verified Gurukul scholars and Acharyas across all Vedic traditions. Transparent dakshina with direct cash payment after puja completion.',
  trustLineage: '100% Lineage Verified',
  trustVidhi: 'Complete Vidhi & Samagri List',
  trustZeroAdvance: 'Zero Online Advance',
  heroCta: 'Find Ideal Priest',
  simpleTabTitle: 'Simple Search',
  simpleTabSubtitle: 'Search by Priest Name or Ritual Name',
  aiTabTitle: 'AI Smart Priest Matching',
  aiTabSubtitle: 'Natural Language AI Matching & Scoring',
  simplePlaceholder: 'Search priest name or ritual (e.g., Griha Pravesh, Satyanarayan)...',
  aiPlaceholder:
    'Describe your requirements... e.g. I need a Bengali priest for Durga Puja in Salt Lake under ₹5000.',
  findButton: 'Search',
  filtersButton: 'Filters',
  resetSearch: 'Reset Search',
  tryExamples: 'Try:',
  examples: [
    'Find a Bengali priest for Durga Puja in Salt Lake under 5000.',
    'সল্টলেকে ৫০০০ টাকার মধ্যে দুর্গাপূজার পুরোহিত চাই।',
    'Salt Lake e 5000 takar modhye Durga Pujor purohit chai.',
  ],
  understoodLabel: 'Understood:',
  smartMatchFallback: 'Searching using semantic and keyword matching for your description.',
  clarificationTitle: 'Clarification needed:',
  activeLocationLabel: 'Search location:',
  tempOverrideBadge: 'Temporary override',
  savedAddressNote: (pin) => `Your saved default address (PIN ${pin}) has not been changed.`,
  savedLocationLabel: 'Matching Purohits serving your location',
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
};
