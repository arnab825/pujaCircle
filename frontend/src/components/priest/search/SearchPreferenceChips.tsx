import React from 'react';
import { X } from 'lucide-react';
import { ParsedPreference } from '@/lib/parsePreferences';

interface SearchPreferenceChipsProps {
  preferences: ParsedPreference[];
  hasSubmittedNL: boolean;
  onRemove: (key: ParsedPreference['key']) => void;
}

export const SearchPreferenceChips: React.FC<SearchPreferenceChipsProps> = ({
  preferences,
  hasSubmittedNL,
  onRemove,
}) => {
  if (preferences.length === 0) {
    if (!hasSubmittedNL) return null;
    return (
      <div className="rounded-lg bg-amber-50/80 border border-amber-200 px-3.5 py-2 text-xs text-stone-600">
        <span className="font-semibold text-amber-900">Smart Match:</span>{' '}
        Searching using semantic &amp; keyword matching for your description.
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Understood preferences">
      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
        Understood:
      </span>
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 text-xs font-medium text-stone-800"
          >
            <span>
              <strong className="text-amber-900">{pref.label}:</strong> {displayValue}
            </span>
            <button
              type="button"
              onClick={() => onRemove(pref.key)}
              aria-label={`Remove ${pref.label}: ${displayValue}`}
              className="p-0.5 rounded-full text-stone-500 hover:text-red-700 hover:bg-amber-200/60 transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        );
      })}
    </div>
  );
};
