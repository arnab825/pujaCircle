import React, { useEffect, useReducer, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { priestApi } from '@/api/priest.api';
import { addressApi } from '@/api/address.api';
import { Address } from '@/types/address.types';
import { Priest } from '@/types/priest.types';
import { useAuthStore } from '@/store/auth.store';
import { parsePreferences, extractSemanticQuery, ParsedPreference } from '@/lib/parsePreferences';
import { getUserFriendlyErrorMessage } from '@/lib/errorHandler';
import { SearchInput } from '@/components/priest/search/SearchInput';
import { SearchPreferenceChips } from '@/components/priest/search/SearchPreferenceChips';
import { ActiveSearchLocation } from '@/components/priest/search/ActiveSearchLocation';
import { SearchFilters } from '@/components/priest/search/SearchFilters';
import { PriestResults } from '@/components/priest/search/PriestResults';

interface SearchState {
  inputText: string;
  nlQuery?: string;
  semanticQuery?: string;
  catalogId: string;
  serviceName: string;
  language: string;
  minExperience: number;
  maxPrice?: number;
  date?: string;
  tempPincode?: string;
  tempLocation?: string;
  understoodPreferences: ParsedPreference[];
  hasSubmittedNL: boolean;
}

type SearchAction =
  | { type: 'SET_INPUT'; value: string }
  | { type: 'SUBMIT_NL'; rawText: string; detected: ParsedPreference[]; semanticQuery?: string }
  | { type: 'REMOVE_CHIP'; key: ParsedPreference['key'] }
  | { type: 'SET_CEREMONY'; serviceName: string; catalogId?: string }
  | { type: 'CLEAR_CEREMONY' }
  | { type: 'SET_LANGUAGE'; language: string }
  | { type: 'SET_MIN_EXP'; minExperience: number }
  | { type: 'SET_MAX_PRICE'; maxPrice?: number }
  | { type: 'SET_DATE'; date?: string }
  | { type: 'SET_TEMP_LOCATION'; value: string }
  | { type: 'CLEAR_TEMP_LOCATION' }
  | { type: 'RESET_ALL' };

function searchReducer(state: SearchState, action: SearchAction): SearchState {
  switch (action.type) {
    case 'SET_INPUT':
      return {
        ...state,
        inputText: action.value,
        // Clear NL-derived state if user clears input
        ...(action.value === '' ? { nlQuery: undefined, semanticQuery: undefined } : {}),
      };

    case 'SUBMIT_NL': {
      // Reset prior NL-extracted filters cleanly before applying new ones
      const next: SearchState = {
        ...state,
        inputText: action.rawText,
        nlQuery: action.rawText,
        semanticQuery: action.semanticQuery,
        understoodPreferences: action.detected,
        hasSubmittedNL: true,
        language: 'All',
        serviceName: '',
        catalogId: '',
        tempPincode: undefined,
        tempLocation: undefined,
        maxPrice: undefined,
        minExperience: 0,
        date: undefined,
      };
      for (const pref of action.detected) {
        if (pref.key === 'language') next.language = String(pref.value);
        if (pref.key === 'ceremony') next.serviceName = String(pref.value);
        if (pref.key === 'pincode') next.tempPincode = String(pref.value);
        if (pref.key === 'location') next.tempLocation = String(pref.value);
        if (pref.key === 'maxPrice') next.maxPrice = Number(pref.value);
        if (pref.key === 'minExperience') next.minExperience = Number(pref.value);
        if (pref.key === 'date') next.date = String(pref.value);
      }
      return next;
    }

    case 'REMOVE_CHIP': {
      const next: SearchState = {
        ...state,
        understoodPreferences: state.understoodPreferences.filter((p) => p.key !== action.key),
      };
      if (action.key === 'language') next.language = 'All';
      if (action.key === 'ceremony') {
        next.catalogId = '';
        next.serviceName = '';
      }
      if (action.key === 'pincode') next.tempPincode = undefined;
      if (action.key === 'location') next.tempLocation = undefined;
      if (action.key === 'maxPrice') next.maxPrice = undefined;
      if (action.key === 'minExperience') next.minExperience = 0;
      if (action.key === 'date') next.date = undefined;
      return next;
    }

    case 'SET_CEREMONY':
      return {
        ...state,
        serviceName: action.serviceName,
        catalogId: action.catalogId ?? '',
      };

    case 'CLEAR_CEREMONY':
      return {
        ...state,
        serviceName: '',
        catalogId: '',
        understoodPreferences: state.understoodPreferences.filter((p) => p.key !== 'ceremony'),
      };

    case 'SET_LANGUAGE':
      return { ...state, language: action.language };

    case 'SET_MIN_EXP':
      return { ...state, minExperience: action.minExperience };

    case 'SET_MAX_PRICE':
      return { ...state, maxPrice: action.maxPrice };

    case 'SET_DATE':
      return { ...state, date: action.date };

    case 'SET_TEMP_LOCATION': {
      const isPin = /^\d{6}$/.test(action.value);
      const withoutLoc = state.understoodPreferences.filter(
        (p) => p.key !== 'pincode' && p.key !== 'location'
      );
      return {
        ...state,
        tempPincode: isPin ? action.value : undefined,
        tempLocation: isPin ? undefined : action.value,
        understoodPreferences: [
          ...withoutLoc,
          isPin
            ? { key: 'pincode', label: 'Pincode', value: action.value }
            : { key: 'location', label: 'Location', value: action.value },
        ],
      };
    }

    case 'CLEAR_TEMP_LOCATION':
      return {
        ...state,
        tempPincode: undefined,
        tempLocation: undefined,
        understoodPreferences: state.understoodPreferences.filter(
          (p) => p.key !== 'pincode' && p.key !== 'location'
        ),
      };

    case 'RESET_ALL':
      return {
        inputText: '',
        nlQuery: undefined,
        semanticQuery: undefined,
        catalogId: '',
        serviceName: '',
        language: 'All',
        minExperience: 0,
        maxPrice: undefined,
        date: undefined,
        tempPincode: undefined,
        tempLocation: undefined,
        understoodPreferences: [],
        hasSubmittedNL: false,
      };
  }
}

export const UnifiedPriestSearch: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();

  const [state, dispatch] = useReducer(searchReducer, undefined, () => ({
    inputText: searchParams.get('searchQuery') || searchParams.get('q') || '',
    nlQuery: searchParams.get('q') || undefined,
    semanticQuery: undefined,
    catalogId: searchParams.get('catalogId') || '',
    serviceName: searchParams.get('service') || '',
    language: searchParams.get('language') || 'All',
    minExperience: Number(searchParams.get('minExperience') || 0),
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    date: searchParams.get('date') || undefined,
    tempPincode: searchParams.get('pincode') || undefined,
    tempLocation: searchParams.get('location') || undefined,
    understoodPreferences: [],
    hasSubmittedNL: false,
  }));

  const [priests, setPriests] = useState<Priest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const [userAddresses, setUserAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      if (!user?.id || user.role !== 'USER') return;
      setIsLoadingAddresses(true);
      try {
        const addrs = await addressApi.getAddresses(user.id);
        if (!active) return;
        setUserAddresses(addrs || []);
        if (addrs && addrs.length > 0) {
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          setSelectedAddressId(def.id);
        }
      } finally {
        if (active) setIsLoadingAddresses(false);
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, [user?.id, user?.role]);

  const activeAddress = userAddresses.find((a) => a.id === selectedAddressId) || userAddresses[0] || null;
  const savedPin = activeAddress
    ? (activeAddress.pincode || activeAddress.pinCode || '').trim().replace(/\D/g, '')
    : '';
  const effectiveSavedPin = savedPin.length === 6 ? savedPin : undefined;
  const effectiveSavedLocality = activeAddress
    ? (activeAddress.locality || activeAddress.villageTown || activeAddress.street || '').trim() || undefined
    : undefined;

  const appliedFiltersCount =
    (state.language !== 'All' ? 1 : 0) +
    (state.minExperience > 0 ? 1 : 0) +
    (state.catalogId || state.serviceName ? 1 : 0) +
    (state.maxPrice ? 1 : 0) +
    (state.date ? 1 : 0);

  const hasActiveFilters =
    Boolean(state.inputText) ||
    appliedFiltersCount > 0 ||
    Boolean(state.tempPincode) ||
    Boolean(state.tempLocation);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setError(null);

      try {
        const data = await priestApi.getPriests(
          {
            q: state.nlQuery || undefined,
            searchQuery: !state.nlQuery && state.inputText ? state.inputText : undefined,
            semanticQuery: state.semanticQuery || undefined,
            pincode: state.tempPincode || (state.tempLocation ? undefined : effectiveSavedPin),
            locality: state.tempLocation ? undefined : effectiveSavedLocality,
            serviceArea: state.tempLocation || undefined,
            selectedAddressId: !state.tempPincode && !state.tempLocation ? selectedAddressId || undefined : undefined,
            catalogId: state.catalogId || undefined,
            serviceName: state.serviceName || undefined,
            language: state.language !== 'All' ? state.language : undefined,
            minExperience: state.minExperience > 0 ? state.minExperience : undefined,
            maxPrice: state.maxPrice,
            date: state.date,
          },
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setPriests(data || []);
        }
      } catch (err: any) {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED' && err?.name !== 'AbortError') {
          setError(getUserFriendlyErrorMessage(err, 'Could not fetch priests. Please try again.'));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }

      const nextParams: Record<string, string> = {};
      if (state.nlQuery) nextParams.q = state.nlQuery;
      else if (state.inputText) nextParams.searchQuery = state.inputText;
      if (state.catalogId) nextParams.catalogId = state.catalogId;
      if (state.serviceName) nextParams.service = state.serviceName;
      if (state.language !== 'All') nextParams.language = state.language;
      if (state.minExperience > 0) nextParams.minExperience = String(state.minExperience);
      if (state.maxPrice) nextParams.maxPrice = String(state.maxPrice);
      if (state.date) nextParams.date = state.date;
      if (state.tempPincode) nextParams.pincode = state.tempPincode;
      if (state.tempLocation) nextParams.location = state.tempLocation;
      setSearchParams(nextParams, { replace: true });
    }, 250);

    return () => {
      clearTimeout(timer);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [
    state.inputText,
    state.nlQuery,
    state.semanticQuery,
    state.catalogId,
    state.serviceName,
    state.language,
    state.minExperience,
    state.maxPrice,
    state.date,
    state.tempPincode,
    state.tempLocation,
    effectiveSavedPin,
    effectiveSavedLocality,
    selectedAddressId,
    retryToken,
    setSearchParams,
  ]);

  const handleSubmitNL = (rawText: string) => {
    const detected = parsePreferences(rawText);
    const semantic = extractSemanticQuery(rawText);
    dispatch({
      type: 'SUBMIT_NL',
      rawText,
      detected,
      semanticQuery: semantic || undefined,
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="bg-white border-2 border-amber-300 rounded-lg shadow-xs overflow-hidden p-4 sm:p-5 space-y-4">
        <SearchInput
          value={state.inputText}
          onChange={(value) => dispatch({ type: 'SET_INPUT', value })}
          onSubmitNaturalLanguage={handleSubmitNL}
          onClear={() => dispatch({ type: 'SET_INPUT', value: '' })}
          isFiltersOpen={isFiltersOpen}
          appliedFiltersCount={appliedFiltersCount}
          onToggleFilters={() => setIsFiltersOpen((prev) => !prev)}
        />

        <SearchPreferenceChips
          preferences={state.understoodPreferences}
          hasSubmittedNL={state.hasSubmittedNL}
          onRemove={(key) => dispatch({ type: 'REMOVE_CHIP', key })}
        />

        <ActiveSearchLocation
          isUserRole={user?.role === 'USER'}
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
          isOpen={isFiltersOpen}
          activeServiceName={state.serviceName}
          activeLanguage={state.language}
          activeMinExp={state.minExperience}
          activeMaxPrice={state.maxPrice}
          activeDate={state.date}
          totalResults={priests.length}
          hasActiveFilters={hasActiveFilters}
          onSelectCeremonyTag={(tag) => dispatch({ type: 'SET_CEREMONY', serviceName: tag })}
          onClearCeremony={() => dispatch({ type: 'CLEAR_CEREMONY' })}
          onSelectLanguage={(language) => dispatch({ type: 'SET_LANGUAGE', language })}
          onSelectMinExp={(minExperience) => dispatch({ type: 'SET_MIN_EXP', minExperience })}
          onChangeMaxPrice={(maxPrice) => dispatch({ type: 'SET_MAX_PRICE', maxPrice })}
          onChangeDate={(date) => dispatch({ type: 'SET_DATE', date })}
          onResetFilters={() => dispatch({ type: 'RESET_ALL' })}
        />
      </div>

      <PriestResults
        priests={priests}
        isLoading={isLoading}
        error={error}
        tempPincode={state.tempPincode}
        tempLocation={state.tempLocation}
        savedPincode={effectiveSavedPin}
        onRetry={() => setRetryToken((t) => t + 1)}
        onResetFilters={() => dispatch({ type: 'RESET_ALL' })}
      />
    </div>
  );
};
