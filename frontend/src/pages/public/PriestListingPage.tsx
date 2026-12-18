import React from 'react';
import { UnifiedPriestSearch } from '@/components/priest/search/UnifiedPriestSearch';

export const PriestListingPage: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
      <UnifiedPriestSearch />
    </div>
  );
};

export default PriestListingPage;
