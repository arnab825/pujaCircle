import React from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SearchEmptyStateProps {
  tempPincode?: string;
  tempLocation?: string;
  savedPincode?: string;
  onResetFilters: () => void;
}

export const SearchEmptyState: React.FC<SearchEmptyStateProps> = ({
  tempPincode,
  tempLocation,
  savedPincode,
  onResetFilters,
}) => {
  const activeLoc = tempPincode || tempLocation || savedPincode;
  const heading = tempPincode
    ? `No Purohits Found for PIN ${tempPincode}`
    : tempLocation
      ? `No Purohits Found Near ${tempLocation}`
      : savedPincode
        ? `No Purohits Currently Serving PIN ${savedPincode}`
        : 'No Priests Found';

  const description = activeLoc
    ? `No verified Acharyas matched all your active criteria in ${activeLoc}. Try clearing some filters or searching another nearby area.`
    : 'No verified priests matched your search criteria. Try selecting another ceremony or resetting your filters.';

  return (
    <div className="border-2 border-amber-300 bg-white text-center py-14 px-4 shadow-xs rounded-xl">
      <div className="max-w-md mx-auto space-y-3">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-md bg-amber-100 text-red-700 border-2 border-amber-300">
          <Search className="h-6 w-6" />
        </div>
        <h2 className="text-base font-bold font-serif text-stone-900">{heading}</h2>
        <p className="text-xs text-stone-600 leading-relaxed">{description}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {savedPincode && !tempPincode && !tempLocation && (
            <Link to="/user/addresses">
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 border-2 border-amber-300 rounded-md cursor-pointer bg-white text-stone-800"
              >
                <MapPin className="h-3.5 w-3.5 text-red-700" />
                <span>Manage Puja Locations</span>
              </Button>
            </Link>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="text-xs gap-1.5 border-2 border-amber-300 rounded-md cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
