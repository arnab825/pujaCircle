import React from 'react';
import { SEARCH_COPY } from '@/lib/searchCopy';
import { useUnifiedPriestSearch } from '@/hooks/useUnifiedPriestSearch';
import { SearchInput } from '@/components/priest/search/SearchInput';
import { SearchPreferenceChips } from '@/components/priest/search/SearchPreferenceChips';
import { ActiveSearchLocation } from '@/components/priest/search/ActiveSearchLocation';
import { SearchFilters } from '@/components/priest/search/SearchFilters';
import { PriestResults } from '@/components/priest/search/PriestResults';

export const UnifiedPriestSearch: React.FC = () => {
  const {
    uiLang,
    setUiLang,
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
    effectiveUnderstood,
    submitNaturalLanguage,
    retry,
    isUserRole,
  } = useUnifiedPriestSearch();

  const copy = SEARCH_COPY[uiLang];

  return (
    <div className="space-y-5">
      {/* Clean Bilingual Header + Language Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold font-serif text-stone-900">
            {copy.heading}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl leading-relaxed">
            {copy.subtitle}
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-lg border border-amber-300 bg-white p-0.5 self-start sm:self-end shrink-0"
          role="group"
          aria-label="Interface language"
        >
          <button
            type="button"
            onClick={() => setUiLang('en')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              uiLang === 'en' ? 'bg-red-800 text-white' : 'text-stone-700 hover:bg-amber-50'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setUiLang('bn')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              uiLang === 'bn' ? 'bg-red-800 text-white' : 'text-stone-700 hover:bg-amber-50'
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>

      {/* Unified Search Card */}
      <div className="bg-white border border-amber-300 rounded-xl shadow-xs p-4 sm:p-5 space-y-4">
        <SearchInput
          value={state.inputText}
          copy={copy}
          onChange={(value) => dispatch({ type: 'SET_INPUT', value })}
          onSubmitNaturalLanguage={submitNaturalLanguage}
          onClear={() => dispatch({ type: 'SET_INPUT', value: '' })}
          isFiltersOpen={isFiltersOpen}
          appliedFiltersCount={appliedFiltersCount}
          onToggleFilters={() => setIsFiltersOpen((prev) => !prev)}
        />

        <SearchPreferenceChips
          copy={copy}
          preferences={effectiveUnderstood}
          hasSubmittedNL={state.hasSubmittedNL}
          needsClarification={searchMeta?.needsClarification}
          clarificationPrompt={searchMeta?.clarificationPrompt}
          clarificationOptions={searchMeta?.clarificationOptions}
          onRemove={(key) => dispatch({ type: 'REMOVE_CHIP', key })}
          onSelectClarification={(option) =>
            dispatch({ type: 'APPLY_CLARIFICATION', option })
          }
        />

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
          totalResults={priests.length}
          hasActiveFilters={hasActiveFilters}
          onSelectCeremonyTag={(tag) => dispatch({ type: 'SET_CEREMONY', serviceName: tag })}
          onClearCeremony={() => dispatch({ type: 'CLEAR_CEREMONY' })}
          onSelectLanguage={(language) => dispatch({ type: 'SET_LANGUAGE', language })}
          onChangeLocation={(value) => dispatch({ type: 'SET_TEMP_LOCATION', value })}
          onSelectMinExp={(minExperience) => dispatch({ type: 'SET_MIN_EXP', minExperience })}
          onChangeMaxPrice={(maxPrice) => dispatch({ type: 'SET_MAX_PRICE', maxPrice })}
          onChangeDate={(date) => dispatch({ type: 'SET_DATE', date })}
          onResetFilters={() => dispatch({ type: 'RESET_ALL' })}
        />
      </div>

      <PriestResults
        copy={copy}
        priests={priests}
        isLoading={isLoading}
        error={error}
        tempPincode={state.tempPincode}
        tempLocation={state.tempLocation}
        savedPincode={effectiveSavedPin}
        onRetry={retry}
        onResetFilters={() => dispatch({ type: 'RESET_ALL' })}
      />
    </div>
  );
};
