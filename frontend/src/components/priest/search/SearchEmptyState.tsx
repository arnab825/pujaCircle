import React from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchCopy } from '@/lib/searchCopy';

interface SearchEmptyStateProps {
  copy: SearchCopy;
  tempPincode?: string;
  tempLocation?: string;
  savedPincode?: string;
  onResetFilters: () => void;
}

export const SearchEmptyState: React.FC<SearchEmptyStateProps> = ({
  copy,
  tempPincode,
  tempLocation,
  savedPincode,
  onResetFilters,
}) => {
  const activeLoc = tempPincode || tempLocation || savedPincode;
  const heading = activeLoc ? copy.emptyTitleLocation(activeLoc) : copy.emptyTitleDefault;
  const description = activeLoc ? copy.emptyDescLocation(activeLoc) : copy.emptyDescDefault;

  return (
    <div className="border border-amber-300 bg-white text-center py-12 px-4 shadow-xs rounded-xl">
      <div className="max-w-md mx-auto space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100 text-red-800 border border-amber-300">
          <Search className="h-5 w-5" />
        </div>
        <h2 className="text-base font-bold font-serif text-stone-900">{heading}</h2>
        <p className="text-xs text-stone-600 leading-relaxed">{description}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {savedPincode && !tempPincode && !tempLocation && (
            <Link to="/user/addresses">
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 border-amber-300 rounded-md cursor-pointer bg-white text-stone-800"
              >
                <MapPin className="h-3.5 w-3.5 text-red-800" />
                <span>{copy.manageAddresses}</span>
              </Button>
            </Link>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="text-xs gap-1.5 border-amber-300 rounded-md cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{copy.resetSearch}</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
