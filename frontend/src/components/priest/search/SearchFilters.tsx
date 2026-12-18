import React from 'react';
import { Award, Languages, RotateCcw, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';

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
  { label: 'Any Exp', value: 0 },
  { label: '5+ Yrs', value: 5 },
  { label: '10+ Yrs', value: 10 },
  { label: '15+ Yrs', value: 15 },
  { label: '20+ Yrs Acharyas', value: 20 },
];

const QUICK_CEREMONY_TAGS = [
  'Griha Pravesh',
  'Satyanarayan Puja',
  'Rudrabhishek',
  'Navagraha Shanti',
  'Ganapati Havan',
  'Vastu Shanti',
  'Durga Puja',
];

interface SearchFiltersProps {
  isOpen: boolean;
  activeServiceName: string;
  activeLanguage: string;
  activeMinExp: number;
  activeMaxPrice?: number;
  activeDate?: string;
  totalResults: number;
  hasActiveFilters: boolean;
  onSelectCeremonyTag: (tag: string) => void;
  onClearCeremony: () => void;
  onSelectLanguage: (lang: string) => void;
  onSelectMinExp: (yrs: number) => void;
  onChangeMaxPrice: (price?: number) => void;
  onChangeDate: (date?: string) => void;
  onResetFilters: () => void;
}

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  isOpen,
  activeServiceName,
  activeLanguage,
  activeMinExp,
  activeMaxPrice,
  activeDate,
  totalResults,
  hasActiveFilters,
  onSelectCeremonyTag,
  onClearCeremony,
  onSelectLanguage,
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
            Filtering priests for ceremony: <strong>{activeServiceName}</strong>
          </span>
          <button
            type="button"
            onClick={onClearCeremony}
            className="text-stone-500 hover:text-stone-800 p-1 rounded-sm cursor-pointer flex items-center gap-1 font-semibold"
          >
            <span>Clear</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Quick Ceremony Suggestion Chips */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-bold text-stone-600 uppercase tracking-wider mr-1">
          Popular:
        </span>
        {QUICK_CEREMONY_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onSelectCeremonyTag(tag)}
            className={cn(
              'px-2.5 py-1 rounded-sm text-xs transition-colors cursor-pointer',
              activeServiceName.toLowerCase() === tag.toLowerCase()
                ? 'bg-red-700 text-white font-bold'
                : 'bg-stone-100 hover:bg-amber-100 text-stone-700 border border-stone-200'
            )}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Collapsible Filter Tray */}
      {isOpen && (
        <div className="space-y-4 pt-3 border-t border-amber-200">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
              <Languages className="h-3.5 w-3.5 text-red-700" />
              <span>Preferred Vedic / Regional Language</span>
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
                      'px-3 py-1 rounded-sm text-xs transition-all cursor-pointer select-none font-semibold',
                      isSelected
                        ? 'bg-red-700 text-white shadow-xs'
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
              <span>Minimum Shastric Experience</span>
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
                      'px-3 py-1 rounded-sm text-xs transition-all cursor-pointer select-none font-semibold',
                      isSelected
                        ? 'bg-amber-500 text-stone-950 shadow-xs'
                        : 'bg-stone-100 text-stone-700 hover:bg-amber-100 border border-stone-200'
                    )}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700">
              <span>Max Budget (₹):</span>
              <input
                type="number"
                min={100}
                step={500}
                value={activeMaxPrice ?? ''}
                onChange={(e) =>
                  onChangeMaxPrice(e.target.value ? Number(e.target.value) : undefined)
                }
                placeholder="Any"
                className="w-28 h-8 px-2.5 rounded border border-amber-300 bg-white text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-red-700"
              />
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700">
              <span>Ceremony Date:</span>
              <input
                type="date"
                value={activeDate ?? ''}
                onChange={(e) => onChangeDate(e.target.value || undefined)}
                className="h-8 px-2.5 rounded border border-amber-300 bg-white text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-red-700"
              />
            </label>
          </div>
        </div>
      )}

      {/* Status Bar */}
      <div className="flex items-center justify-between pt-2 border-t border-amber-100 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-stone-700 font-bold">
            {totalResults}{' '}
            {totalResults === 1 ? 'Verified Purohit available' : 'Verified Purohits available'}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 text-red-700 hover:underline font-bold ml-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
