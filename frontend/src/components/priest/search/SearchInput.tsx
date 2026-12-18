import React from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { SearchCopy } from '@/lib/searchCopy';
import { SearchMode } from '@/hooks/useUnifiedPriestSearch';

interface SearchInputProps {
  inputRef?: React.RefObject<HTMLInputElement | null>;
  searchMode: SearchMode;
  onChangeMode: (mode: SearchMode) => void;
  value: string;
  copy: SearchCopy;
  onChange: (value: string) => void;
  onSubmitSearch: (query: string) => void;
  onClear: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  inputRef,
  searchMode,
  onChangeMode,
  value,
  copy,
  onChange,
  onSubmitSearch,
  onClear,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSubmitSearch(value.trim());
  };

  const isSimple = searchMode === 'simple';
  const placeholder = isSimple ? copy.simplePlaceholder : copy.aiPlaceholder;

  return (
    <div className="space-y-3.5">
      {/* 1. Two Side-by-Side Search Mode Tabs */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
        role="tablist"
        aria-label="Search Mode"
      >
        <button
          type="button"
          role="tab"
          aria-selected={isSimple}
          onClick={() => onChangeMode('simple')}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left transition-all cursor-pointer border ${
            isSimple
              ? 'bg-gradient-to-r from-red-900 to-red-800 text-white border-red-900 shadow-sm'
              : 'bg-white text-stone-800 border-amber-200 hover:bg-amber-50/70'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                isSimple ? 'bg-white/20 text-white' : 'bg-amber-50 text-red-800 border border-amber-200'
              }`}
            >
              <Search className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold leading-tight truncate">
                {copy.simpleTabTitle}
              </div>
              <div
                className={`text-[11px] truncate mt-0.5 ${
                  isSimple ? 'text-white/90' : 'text-stone-500'
                }`}
              >
                {copy.simpleTabSubtitle}
              </div>
            </div>
          </div>
          {isSimple && (
            <span className="px-2 py-0.5 rounded bg-white/25 text-white text-[10px] font-bold tracking-wider uppercase shrink-0">
              ACTIVE
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={!isSimple}
          onClick={() => onChangeMode('ai')}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left transition-all cursor-pointer border ${
            !isSimple
              ? 'bg-gradient-to-r from-red-900 to-red-800 text-white border-red-900 shadow-sm'
              : 'bg-white text-stone-800 border-amber-200 hover:bg-amber-50/70'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                !isSimple ? 'bg-white/20 text-white' : 'bg-amber-50 text-red-800 border border-amber-200'
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold leading-tight truncate">
                {copy.aiTabTitle}
              </div>
              <div
                className={`text-[11px] truncate mt-0.5 ${
                  !isSimple ? 'text-white/90' : 'text-stone-500'
                }`}
              >
                {copy.aiTabSubtitle}
              </div>
            </div>
          </div>
          {!isSimple && (
            <span className="px-2 py-0.5 rounded bg-white/25 text-white text-[10px] font-bold tracking-wider uppercase shrink-0">
              ACTIVE
            </span>
          )}
        </button>
      </div>

      {/* 2. Search Input + Filters + Search Button */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-stone-500" />
          <Input
            ref={inputRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="pl-10 pr-9 text-sm h-11 rounded-lg border-amber-300 bg-white focus-visible:ring-2 focus-visible:ring-red-800"
            aria-label={placeholder}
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
            className="h-11 px-6 text-xs sm:text-sm font-semibold bg-red-800 hover:bg-red-900 text-white rounded-lg cursor-pointer"
          >
            {copy.findButton}
          </Button>
        </div>
      </form>

      {/* AI Mode Example Queries */}
      {!isSimple && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-stone-500 mr-0.5">{copy.tryExamples}</span>
          {copy.examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                onChange(example);
                onSubmitSearch(example);
              }}
              className="px-2 py-0.5 rounded bg-[#FFFDF9] border border-amber-200/90 text-stone-700 hover:bg-amber-50 hover:border-amber-400 hover:text-red-900 transition-colors cursor-pointer text-left"
            >
              {example}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
