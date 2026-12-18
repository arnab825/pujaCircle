import React from 'react';
import { Award, Languages, MapPin, RotateCcw, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SearchCopy } from '@/lib/searchCopy';

const POPULAR_LANGUAGES = [
  'All',
  'Sanskrit',
  'Hindi',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Kannada',
  'Tamil',
  'Telugu',
];

const EXPERIENCE_TIERS = [
  { label: 'Any', value: 0 },
  { label: '5+ Yrs', value: 5 },
  { label: '10+ Yrs', value: 10 },
  { label: '15+ Yrs', value: 15 },
  { label: '20+ Yrs', value: 20 },
];

const QUICK_CEREMONY_TAGS = [
  'Griha Pravesh',
  'Satyanarayan Puja',
  'Durga Puja',
  'Rudrabhishek',
  'Navagraha Shanti',
  'Ganapati Havan',
  'Vastu Shanti',
];

interface SearchFiltersProps {
  copy: SearchCopy;
  isOpen: boolean;
  activeServiceName: string;
  activeLanguage: string;
  activeLocationValue: string;
  activeMinExp: number;
  activeMaxPrice?: number;
  activeDate?: string;
  totalResults: number;
  hasActiveFilters: boolean;
  onSelectCeremonyTag: (tag: string) => void;
  onClearCeremony: () => void;
  onSelectLanguage: (lang: string) => void;
  onChangeLocation: (value: string) => void;
  onSelectMinExp: (yrs: number) => void;
  onChangeMaxPrice: (price?: number) => void;
  onChangeDate: (date?: string) => void;
  onResetFilters: () => void;
}

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  copy,
  isOpen,
  activeServiceName,
  activeLanguage,
  activeLocationValue,
  activeMinExp,
  activeMaxPrice,
  activeDate,
  totalResults,
  hasActiveFilters,
  onSelectCeremonyTag,
  onClearCeremony,
  onSelectLanguage,
  onChangeLocation,
  onSelectMinExp,
  onChangeMaxPrice,
  onChangeDate,
  onResetFilters,
}) => {
  return (
    <div className="space-y-3">
      {/* Active Ceremony Filter Badge */}
      {activeServiceName && (
        <div className="flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-950">
          <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
          <span className="flex-1">
            {copy.filteringForCeremony} <strong>{activeServiceName}</strong>
          </span>
          <button
            type="button"
            onClick={onClearCeremony}
            className="text-stone-500 hover:text-stone-800 p-1 rounded-sm cursor-pointer flex items-center gap-1 font-semibold"
          >
            <span>{copy.clear}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Quick Ceremony Suggestion Chips */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mr-1">
          {copy.popularCeremonies}
        </span>
        {QUICK_CEREMONY_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onSelectCeremonyTag(tag)}
            className={cn(
              'px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer',
              activeServiceName.toLowerCase() === tag.toLowerCase()
                ? 'bg-red-800 text-white font-semibold'
                : 'bg-stone-100 hover:bg-amber-100 text-stone-700 border border-stone-200'
            )}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Collapsible Filter Section (6 filters: Ceremony above + Language, Location, Experience, Budget, Date) */}
      {isOpen && (
        <div className="space-y-4 pt-3 border-t border-amber-200">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
              <Languages className="h-3.5 w-3.5 text-red-800" />
              <span>{copy.filterLanguageLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {POPULAR_LANGUAGES.map((lang) => {
                const isSelected = activeLanguage.toLowerCase() === lang.toLowerCase();
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onSelectLanguage(lang)}
                    className={cn(
                      'px-3 py-1 rounded-md text-xs transition-colors cursor-pointer font-medium',
                      isSelected
                        ? 'bg-red-800 text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-amber-100 border border-stone-200'
                    )}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
              <Award className="h-3.5 w-3.5 text-amber-600" />
              <span>{copy.filterExperienceLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {EXPERIENCE_TIERS.map((tier) => {
                const isSelected = activeMinExp === tier.value;
                return (
                  <button
                    key={tier.value}
                    type="button"
                    onClick={() => onSelectMinExp(tier.value)}
                    className={cn(
                      'px-3 py-1 rounded-md text-xs transition-colors cursor-pointer font-medium',
                      isSelected
                        ? 'bg-amber-500 text-stone-950 font-semibold'
                        : 'bg-stone-100 text-stone-700 hover:bg-amber-100 border border-stone-200'
                    )}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 pt-1">
            <label className="flex flex-col gap-1 text-xs font-semibold text-stone-700">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-red-800" />
                {copy.filterLocationLabel}
              </span>
              <input
                type="text"
                value={activeLocationValue}
                onChange={(e) => onChangeLocation(e.target.value)}
                placeholder={copy.filterLocationPlaceholder}
                className="w-44 h-9 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-red-700"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-stone-700">
              <span>{copy.filterBudgetLabel}</span>
              <input
                type="number"
                min={100}
                step={500}
                value={activeMaxPrice ?? ''}
                onChange={(e) =>
                  onChangeMaxPrice(e.target.value ? Number(e.target.value) : undefined)
                }
                placeholder={copy.filterBudgetPlaceholder}
                className="w-32 h-9 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-red-700"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-stone-700">
              <span>{copy.filterDateLabel}</span>
              <input
                type="date"
                value={activeDate ?? ''}
                onChange={(e) => onChangeDate(e.target.value || undefined)}
                className="h-9 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-red-700"
              />
            </label>
          </div>
        </div>
      )}

      {/* Result Count & Reset Search */}
      <div className="flex items-center justify-between pt-2 border-t border-amber-100 text-xs">
        <span className="text-stone-700 font-semibold">
          {totalResults} {totalResults === 1 ? copy.resultsSingular : copy.resultsPlural}
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-red-800 hover:underline font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{copy.resetSearch}</span>
          </button>
        )}
      </div>
    </div>
  );
};
