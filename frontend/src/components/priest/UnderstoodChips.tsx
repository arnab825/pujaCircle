import React from 'react';
import { X } from 'lucide-react';
import { ParsedPreference } from '@/lib/parsePreferences';

interface UnderstoodChipsProps {
  preferences: ParsedPreference[];
  onRemove: (key: ParsedPreference['key']) => void;
}

export const UnderstoodChips: React.FC<UnderstoodChipsProps> = ({
  preferences,
  onRemove,
}) => {
  if (preferences.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Detected preferences">
      <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
        Understood:
      </span>
      {preferences.map((pref) => {
        const displayValue =
          pref.key === 'maxPrice' ? `₹${Number(pref.value).toLocaleString('en-IN')}` : String(pref.value);

        return (
          <span
            key={pref.key}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-xs font-medium text-stone-800"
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
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        );
      })}
    </div>
  );
};
