import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Priest } from '@/types/priest.types';
import { PriestCard } from '@/components/priest/PriestCard';
import { SearchEmptyState } from '@/components/priest/search/SearchEmptyState';
import { Button } from '@/components/ui/button';
import { SearchCopy } from '@/lib/searchCopy';

interface PriestResultsProps {
  copy: SearchCopy;
  priests: Priest[];
  isLoading: boolean;
  error: string | null;
  tempPincode?: string;
  tempLocation?: string;
  savedPincode?: string;
  hasActiveFilters?: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
}

export const PriestResults: React.FC<PriestResultsProps> = ({
  copy,
  priests,
  isLoading,
  error,
  tempPincode,
  tempLocation,
  savedPincode,
  hasActiveFilters = false,
  onRetry,
  onResetFilters,
}) => {
  if (error) {
    return (
      <div className="border border-red-200 bg-red-50/70 text-center py-12 px-4 rounded-xl space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h2 className="text-base font-bold font-serif text-stone-900">{copy.errorTitle}</h2>
        <p className="text-xs text-stone-600 max-w-md mx-auto">{error || copy.errorFallback}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="text-xs gap-1.5 border-red-300 bg-white hover:bg-red-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{copy.tryAgain}</span>
        </Button>
      </div>
    );
  }

  if (isLoading && priests.length === 0) {
    return (
      <div className="text-center py-16 text-xs text-stone-500 font-medium">
        {copy.loadingInitial}
      </div>
    );
  }

  if (!isLoading && priests.length === 0) {
    return (
      <SearchEmptyState
        copy={copy}
        tempPincode={tempPincode}
        tempLocation={tempLocation}
        savedPincode={savedPincode}
        onResetFilters={onResetFilters}
      />
    );
  }

  return (
    <div
      className={`flex flex-col gap-4 w-full relative transition-opacity duration-150 ${
        isLoading ? 'opacity-60 pointer-events-none' : ''
      }`}
    >
      {isLoading && (
        <div className="self-end bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-semibold px-2.5 py-1 rounded-md">
          {copy.updatingResults}
        </div>
      )}
      {priests.map((priest) => (
        <PriestCard
          key={priest.id}
          priest={priest}
          tempPincode={tempPincode}
          tempLocation={tempLocation}
          showMatchLabel={hasActiveFilters}
        />
      ))}
    </div>
  );
};
