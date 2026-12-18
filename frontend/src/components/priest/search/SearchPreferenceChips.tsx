import React from 'react';
import { HelpCircle, X } from 'lucide-react';
import { ClarificationOption, UnderstoodPreferenceItem } from '@/types/priest.types';
import { SearchCopy } from '@/lib/searchCopy';

interface SearchPreferenceChipsProps {
  copy: SearchCopy;
  preferences: UnderstoodPreferenceItem[];
  hasSubmittedNL: boolean;
  needsClarification?: boolean;
  clarificationPrompt?: string;
  clarificationOptions?: ClarificationOption[];
  onRemove: (key: UnderstoodPreferenceItem['key']) => void;
  onSelectClarification: (option: ClarificationOption) => void;
}

export const SearchPreferenceChips: React.FC<SearchPreferenceChipsProps> = ({
  copy,
  preferences,
  hasSubmittedNL,
  needsClarification,
  clarificationPrompt,
  clarificationOptions,
  onRemove,
  onSelectClarification,
}) => {
  if (needsClarification && clarificationPrompt) {
    return (
      <div className="rounded-lg bg-amber-50 border border-amber-300 p-3 space-y-2 text-xs">
        <div className="flex items-center gap-2 text-amber-950 font-semibold">
          <HelpCircle className="w-4 h-4 text-red-700 shrink-0" />
          <span>
            {copy.clarificationTitle} {clarificationPrompt}
          </span>
        </div>
        {clarificationOptions && clarificationOptions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {clarificationOptions.map((opt) => (
              <button
                key={`${opt.field}-${opt.value}`}
                type="button"
                onClick={() => onSelectClarification(opt)}
                className="px-3 py-1 rounded-md bg-white border border-amber-400 text-stone-800 font-semibold hover:bg-red-800 hover:text-white hover:border-red-800 transition-colors cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (preferences.length === 0) {
    if (!hasSubmittedNL) return null;
    return (
      <div className="rounded-lg bg-amber-50/70 border border-amber-200 px-3.5 py-2 text-xs text-stone-700">
        {copy.smartMatchFallback}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={copy.understoodLabel}>
      <span className="text-xs font-semibold text-stone-500">{copy.understoodLabel}</span>
      {preferences.map((pref) => {
        const displayValue =
          pref.key === 'maxPrice'
            ? `₹${Number(pref.value).toLocaleString('en-IN')}`
            : pref.key === 'minExperience'
              ? `${pref.value}+ yrs`
              : String(pref.value);

        return (
          <span
            key={pref.key}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-300 text-xs font-medium text-stone-800"
          >
            <span>
              <strong className="text-red-900">{pref.label}:</strong> {displayValue}
            </span>
            <button
              type="button"
              onClick={() => onRemove(pref.key)}
              aria-label={`${copy.clear} ${pref.label}: ${displayValue}`}
              className="p-0.5 rounded-sm text-stone-500 hover:text-red-800 hover:bg-amber-200/60 transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        );
      })}
    </div>
  );
};
