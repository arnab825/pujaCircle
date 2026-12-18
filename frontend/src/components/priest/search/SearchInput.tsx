import React from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const EXAMPLE_PROMPTS = [
  'Bengali-speaking priest for Durga Puja near Salt Lake within ₹5,000',
  'Satyanarayan Puja near 700032',
  'Salt Lake er kache 3000 takar moddhe Griha Pravesh pujo',
];

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmitNaturalLanguage: (query: string) => void;
  onClear: () => void;
  isFiltersOpen: boolean;
  appliedFiltersCount: number;
  onToggleFilters: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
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
    <div className="space-y-2.5">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-stone-500" />
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Describe your puja (e.g. 'Bengali priest for Durga Puja in Salt Lake under ₹5000') or search by name..."
            className="pl-9 pr-9 text-xs sm:text-sm h-10 rounded-md border-amber-300 focus-visible:ring-2 focus-visible:ring-red-700"
            aria-label="Search priests or describe your puja requirements"
          />
          {value && (
            <button
              type="button"
              onClick={onClear}
              className="absolute right-3 top-3 text-stone-400 hover:text-stone-700 cursor-pointer"
              aria-label="Clear search query"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="submit"
            disabled={!value.trim()}
            className="h-10 px-4 text-xs font-bold bg-gradient-to-r from-red-700 to-amber-600 hover:from-red-800 hover:to-amber-700 text-white rounded-md cursor-pointer gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Smart Match</span>
          </Button>

          <Button
            type="button"
            variant={isFiltersOpen || appliedFiltersCount > 0 ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleFilters}
            className={`h-10 text-xs gap-1.5 px-3.5 font-bold cursor-pointer rounded-md ${
              isFiltersOpen || appliedFiltersCount > 0
                ? 'bg-red-700 hover:bg-red-800 text-white'
                : 'border-2 border-amber-300 text-stone-800 hover:bg-amber-50'
            }`}
          >
            <span>Filters</span>
            {appliedFiltersCount > 0 && (
              <span className="h-4 min-w-4 px-1 rounded-sm bg-white text-red-700 text-[10px] font-bold flex items-center justify-center">
                {appliedFiltersCount}
              </span>
            )}
          </Button>
        </div>
      </form>

      {/* Quick Smart Match Examples */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="font-semibold text-stone-500 uppercase tracking-wider mr-1">Try:</span>
        {EXAMPLE_PROMPTS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              onChange(example);
              onSubmitNaturalLanguage(example);
            }}
            className="px-2.5 py-0.5 rounded-full bg-amber-50/90 border border-amber-200 text-stone-700 hover:bg-amber-100 hover:border-amber-300 hover:text-red-800 transition-colors cursor-pointer truncate max-w-xs"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
};
