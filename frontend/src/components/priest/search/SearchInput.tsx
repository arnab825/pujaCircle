import React from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { SearchCopy } from '@/lib/searchCopy';

interface SearchInputProps {
  value: string;
  copy: SearchCopy;
  onChange: (value: string) => void;
  onSubmitNaturalLanguage: (query: string) => void;
  onClear: () => void;
  isFiltersOpen: boolean;
  appliedFiltersCount: number;
  onToggleFilters: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  copy,
  onChange,
  onSubmitNaturalLanguage,
  onClear,
  isFiltersOpen,
  appliedFiltersCount,
  onToggleFilters,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSubmitNaturalLanguage(value.trim());
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-stone-500" />
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="pl-10 pr-9 text-sm h-11 rounded-lg border-amber-300 bg-white focus-visible:ring-2 focus-visible:ring-red-700"
            aria-label={copy.searchPlaceholder}
          />
          {value && (
            <button
              type="button"
              onClick={onClear}
              className="absolute right-3 top-3.5 text-stone-400 hover:text-stone-700 cursor-pointer"
              aria-label={copy.clear}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="submit"
            disabled={!value.trim()}
            className="h-11 px-5 text-xs sm:text-sm font-semibold bg-red-800 hover:bg-red-900 text-white rounded-lg cursor-pointer"
          >
            {copy.findButton}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onToggleFilters}
            className={`h-11 text-xs gap-1.5 px-3.5 font-semibold cursor-pointer rounded-lg ${
              isFiltersOpen || appliedFiltersCount > 0
                ? 'border-red-700 bg-amber-50 text-red-900'
                : 'border-amber-300 text-stone-800 hover:bg-amber-50'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{copy.filtersButton}</span>
            {appliedFiltersCount > 0 && (
              <span className="h-4 min-w-4 px-1 rounded-sm bg-red-800 text-white text-[10px] font-bold flex items-center justify-center">
                {appliedFiltersCount}
              </span>
            )}
          </Button>
        </div>
      </form>

      {/* Bilingual Example Queries */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-semibold text-stone-500 mr-1">{copy.tryExamples}</span>
        {copy.examples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              onChange(example);
              onSubmitNaturalLanguage(example);
            }}
            className="px-2.5 py-1 rounded-md bg-[#FFFDF9] border border-amber-200 text-stone-700 hover:bg-amber-50 hover:border-amber-400 hover:text-red-900 transition-colors cursor-pointer text-left"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
};
