import React from 'react';
import { AlertTriangle, RotateCcw, Sparkles } from 'lucide-react';
import { Priest } from '@/types/priest.types';
import { PriestCard } from '@/components/priest/PriestCard';
import { SearchEmptyState } from '@/components/priest/search/SearchEmptyState';
import { Button } from '@/components/ui/button';

interface PriestResultsProps {
  priests: Priest[];
  isLoading: boolean;
  error: string | null;
  tempPincode?: string;
  tempLocation?: string;
  savedPincode?: string;
  onRetry: () => void;
  onResetFilters: () => void;
}

export const PriestResults: React.FC<PriestResultsProps> = ({
  priests,
  isLoading,
  error,
  tempPincode,
  tempLocation,
  savedPincode,
  onRetry,
  onResetFilters,
}) => {
  if (error) {
    return (
      <div className="border-2 border-red-200 bg-red-50/60 text-center py-12 px-4 rounded-xl space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-base font-bold font-serif text-stone-900">
          Unable to Load Priests
        </h2>
        <p className="text-xs text-stone-600 max-w-md mx-auto">{error}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="text-xs gap-1.5 border-2 border-red-300 bg-white hover:bg-red-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Try Again</span>
        </Button>
      </div>
    );
  }

  if (isLoading && priests.length === 0) {
    return (
      <div className="text-center py-16 text-xs text-stone-500 font-medium">
        Connecting to Vedic scholar directory...
      </div>
    );
  }

  if (!isLoading && priests.length === 0) {
    return (
      <SearchEmptyState
        tempPincode={tempPincode}
        tempLocation={tempLocation}
        savedPincode={savedPincode}
        onResetFilters={onResetFilters}
      />
    );
  }

  return (
    <div
      className={`flex flex-col gap-4 w-full relative transition-opacity duration-200 ${
        isLoading ? 'opacity-60 pointer-events-none' : ''
      }`}
    >
      {isLoading && (
        <div className="absolute top-2 right-2 bg-amber-100/90 text-amber-900 border border-amber-300 text-[11px] font-semibold px-2.5 py-1 rounded-md shadow-xs z-10 flex items-center gap-1.5 animate-pulse">
          <Sparkles className="w-3 h-3 text-amber-700" />
          <span>Updating scholars...</span>
        </div>
      )}
      {priests.map((priest) => (
        <PriestCard key={priest.id} priest={priest} />
      ))}
    </div>
  );
};
