import React, { useRef } from 'react';
import { CheckCircle2, Flame, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { SEARCH_COPY_EN } from '@/lib/searchCopy';
import { useUnifiedPriestSearch } from '@/hooks/useUnifiedPriestSearch';
import { SearchInput } from '@/components/priest/search/SearchInput';
import { SearchPreferenceChips } from '@/components/priest/search/SearchPreferenceChips';
import { ActiveSearchLocation } from '@/components/priest/search/ActiveSearchLocation';
import { SearchFilters } from '@/components/priest/search/SearchFilters';
import { PriestResults } from '@/components/priest/search/PriestResults';

export const UnifiedPriestSearch: React.FC = () => {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const {
    state,
    dispatch,
    priests,
    searchMeta,
    isLoading,
    error,
    isFiltersOpen,
    setIsFiltersOpen,
    userAddresses,
    selectedAddressId,
    setSelectedAddressId,
    isLoadingAddresses,
    effectiveSavedPin,
    appliedFiltersCount,
    hasActiveFilters,
    submitSearch,
    retry,
    isUserRole,
  } = useUnifiedPriestSearch();

  const copy = SEARCH_COPY_EN;

  const handleFocusSearch = () => {
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => searchInputRef.current?.focus(), 200);
  };

  return (
    <div className="space-y-5">
      {/* Compact Hero Section */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-stone-900 tracking-tight">
              {copy.heading}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              {copy.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={handleFocusSearch}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-red-800 hover:bg-red-900 text-white border border-amber-400/70 text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-center shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{copy.heroCta}</span>
          </button>
        </div>

        {/* Three Small Trust Indicators */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-stone-700 font-medium">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-red-800" />
            <span>{copy.trustLineage}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            <span>{copy.trustVidhi}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
            <span>{copy.trustZeroAdvance}</span>
          </span>
        </div>
      </div>

      {/* Main Search Card */}
      <div className="bg-white border border-amber-300 rounded-xl shadow-xs p-4 sm:p-5 space-y-3.5">
        <SearchInput
          inputRef={searchInputRef}
          searchMode={state.searchMode}
          onChangeMode={(mode) => dispatch({ type: 'SET_MODE', mode })}
          value={state.inputText}
          copy={copy}
          onChange={(value) => dispatch({ type: 'SET_INPUT', value })}
          onSubmitSearch={submitSearch}
          onClear={() => dispatch({ type: 'SET_INPUT', value: '' })}
          isFiltersOpen={isFiltersOpen}
          appliedFiltersCount={appliedFiltersCount}
          onToggleFilters={() => setIsFiltersOpen((prev) => !prev)}
        />

        {state.searchMode === 'ai' && (
          <SearchPreferenceChips
            copy={copy}
            preferences={state.understoodPreferences}
            hasSubmittedNL={state.hasSubmittedNL}
            needsClarification={searchMeta?.needsClarification}
            clarificationPrompt={searchMeta?.clarificationPrompt}
            clarificationOptions={searchMeta?.clarificationOptions}
            onRemove={(key) => dispatch({ type: 'REMOVE_CHIP', key })}
            onSelectClarification={(option) =>
              dispatch({ type: 'APPLY_CLARIFICATION', option })
            }
          />
        )}

        <ActiveSearchLocation
          copy={copy}
          isUserRole={isUserRole}
          isLoadingAddresses={isLoadingAddresses}
          userAddresses={userAddresses}
          selectedAddressId={selectedAddressId}
          onSelectAddress={setSelectedAddressId}
          tempPincode={state.tempPincode}
          tempLocation={state.tempLocation}
          onSetTempLocation={(value) => dispatch({ type: 'SET_TEMP_LOCATION', value })}
          onClearTempLocation={() => dispatch({ type: 'CLEAR_TEMP_LOCATION' })}
        />

        <SearchFilters
          copy={copy}
          isOpen={isFiltersOpen}
          activeServiceName={state.serviceName}
          activeLanguage={state.language}
          activeLocationValue={state.tempPincode || state.tempLocation || ''}
          activeMinExp={state.minExperience}
          activeMaxPrice={state.maxPrice}
          activeDate={state.date}
          onSelectCeremonyTag={(tag) => dispatch({ type: 'SET_CEREMONY', serviceName: tag })}
          onClearCeremony={() => dispatch({ type: 'CLEAR_CEREMONY' })}
          onSelectLanguage={(language) => dispatch({ type: 'SET_LANGUAGE', language })}
          onChangeLocation={(value) => dispatch({ type: 'SET_TEMP_LOCATION', value })}
          onSelectMinExp={(minExperience) => dispatch({ type: 'SET_MIN_EXP', minExperience })}
          onChangeMaxPrice={(maxPrice) => dispatch({ type: 'SET_MAX_PRICE', maxPrice })}
          onChangeDate={(date) => dispatch({ type: 'SET_DATE', date })}
        />
      </div>

      {/* Result Count Bar Above Result Cards */}
      <div className="flex items-center justify-between text-xs px-0.5">
        <span className="text-stone-700 font-semibold">
          {priests.length} {priests.length === 1 ? copy.resultsSingular : copy.resultsPlural}
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => dispatch({ type: 'RESET_ALL' })}
            className="inline-flex items-center gap-1 text-red-800 hover:underline font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{copy.resetSearch}</span>
          </button>
        )}
      </div>

      <PriestResults
        copy={copy}
        priests={priests}
        isLoading={isLoading}
        error={error}
        tempPincode={state.tempPincode}
        tempLocation={state.tempLocation}
        savedPincode={effectiveSavedPin}
        hasActiveFilters={state.searchMode === 'ai' && hasActiveFilters}
        onRetry={retry}
        onResetFilters={() => dispatch({ type: 'RESET_ALL' })}
      />
    </div>
  );
};
