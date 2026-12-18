import React from 'react';
import { Sparkles, ShieldCheck, Flame } from 'lucide-react';
import { UnifiedPriestSearch } from '@/components/priest/search/UnifiedPriestSearch';

export const PriestListingPage: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto px-2.5 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6">
      {/* Header Banner */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-sm bg-amber-100 border border-amber-300 text-stone-900 text-xs font-bold">
          <Sparkles className="h-3.5 w-3.5 text-amber-700" />
          <span>Vedic Purohit Directory • Gurukul Acharyas</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold font-serif text-stone-900">
          Find an Accredited Priest for Your Puja
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 max-w-3xl leading-relaxed">
          Discover verified Gurukul scholars and Acharyas across all Vedic traditions. Transparent dakshina with direct cash payment after puja completion.
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-red-100 text-red-900 font-semibold">
            <ShieldCheck className="h-3.5 w-3.5 text-red-700" /> 100% Lineage Verified
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-amber-100 text-amber-900 font-semibold">
            <Flame className="h-3.5 w-3.5 text-amber-700" /> Complete Vidhi &amp; Samagri List
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-emerald-100 text-emerald-900 font-semibold">
            ✓ Zero Online Advance
          </span>
        </div>
      </div>

      <UnifiedPriestSearch />
    </div>
  );
};

export default PriestListingPage;
