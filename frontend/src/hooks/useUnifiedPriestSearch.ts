import { useEffect, useReducer, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { priestApi } from '@/api/priest.api';
import { addressApi } from '@/api/address.api';
import { Address } from '@/types/address.types';
import {
  Priest,
  PriestSearchMeta,
  ClarificationOption,
  UnderstoodPreferenceItem,
} from '@/types/priest.types';
import { useAuthStore } from '@/store/auth.store';
import { getUserFriendlyErrorMessage } from '@/lib/errorHandler';

export type SearchMode = 'simple' | 'ai';

export interface SearchState {
  searchMode: SearchMode;
  inputText: string;
  nlQuery?: string;
  catalogId: string;
  serviceName: string;
  language: string;
  minExperience: number;
  maxPrice?: number;
  date?: string;
  tempPincode?: string;
  tempLocation?: string;
  understoodPreferences: UnderstoodPreferenceItem[];
  hasSubmittedNL: boolean;
}

export type SearchAction =
  | { type: 'SET_MODE'; mode: SearchMode }
  | { type: 'SET_INPUT'; value: string }
  | { type: 'SUBMIT_SEARCH'; rawText: string }
  | { type: 'SYNC_META'; meta?: PriestSearchMeta }
  | { type: 'REMOVE_CHIP'; key: UnderstoodPreferenceItem['key'] }
  | { type: 'SET_CEREMONY'; serviceName: string; catalogId?: string }
  | { type: 'CLEAR_CEREMONY' }
  | { type: 'SET_LANGUAGE'; language: string }
  | { type: 'SET_MIN_EXP'; minExperience: number }
  | { type: 'SET_MAX_PRICE'; maxPrice?: number }
  | { type: 'SET_DATE'; date?: string }
  | { type: 'SET_TEMP_LOCATION'; value: string }
  | { type: 'CLEAR_TEMP_LOCATION' }
  | { type: 'APPLY_CLARIFICATION'; option: ClarificationOption }
  | { type: 'RESET_ALL' };

function searchReducer(state: SearchState, action: SearchAction): SearchState {
  switch (action.type) {
    case 'SET_MODE': {
      const preserved = state.inputText.trim();
      if (action.mode === 'simple') {
        return {
          ...state,
          searchMode: 'simple',
          nlQuery: undefined,
          understoodPreferences: [],
          hasSubmittedNL: false,
        };
      }
      return {
        ...state,
        searchMode: 'ai',
        nlQuery: preserved || undefined,
      };
    }

    case 'SET_INPUT':
      return {
        ...state,
        inputText: action.value,
        ...(action.value === ''
          ? { nlQuery: undefined, understoodPreferences: [], hasSubmittedNL: false }
          : state.searchMode === 'ai'
            ? { nlQuery: action.value }
            : { nlQuery: undefined }),
      };

    case 'SUBMIT_SEARCH': {
      if (state.searchMode === 'simple') {
        return {
          ...state,
          inputText: action.rawText,
          nlQuery: undefined,
          hasSubmittedNL: false,
        };
      }
      return {
        ...state,
        inputText: action.rawText,
        nlQuery: action.rawText,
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
    }

    case 'SYNC_META': {
      const prefs = (action.meta?.understoodPreferences || []).filter(
        (p) => p.key !== 'availability' && p.key !== 'homeAddress'
      );
      const isExplicitLoc = action.meta?.locationSource === 'explicit_search';
      const activeLoc = action.meta?.activeLocation;
      return {
        ...state,
        understoodPreferences: prefs,
        ...(isExplicitLoc && activeLoc
          ? {
              tempPincode: activeLoc.pincode || undefined,
              tempLocation:
                !activeLoc.pincode ? activeLoc.area || activeLoc.city || undefined : undefined,
            }
          : {}),
      };
    }

    case 'REMOVE_CHIP': {
      const remaining = state.understoodPreferences.filter((p) => p.key !== action.key);
      const next: SearchState = {
        ...state,
        nlQuery: undefined,
        understoodPreferences: remaining,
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

      for (const p of remaining) {
        if (p.key === 'language') next.language = String(p.value);
        if (p.key === 'ceremony') next.serviceName = String(p.value);
        if (p.key === 'pincode') next.tempPincode = String(p.value);
        if (p.key === 'location') next.tempLocation = String(p.value);
        if (p.key === 'maxPrice') next.maxPrice = Number(p.value);
        if (p.key === 'minExperience') next.minExperience = Number(p.value);
        if (p.key === 'date') next.date = String(p.value);
      }
      return next;
    }

    case 'SET_CEREMONY':
      return { ...state, serviceName: action.serviceName, catalogId: action.catalogId ?? '' };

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
      const trimmed = action.value.trim();
      const isPin = /^\d{6}$/.test(trimmed);
      const withoutLoc = state.understoodPreferences.filter(
        (p) => p.key !== 'pincode' && p.key !== 'location'
      );
      return {
        ...state,
        tempPincode: isPin ? trimmed : undefined,
        tempLocation: isPin ? undefined : trimmed || undefined,
        understoodPreferences: trimmed
          ? [
              ...withoutLoc,
              isPin
                ? { key: 'pincode', label: 'Pincode', value: trimmed }
                : { key: 'location', label: 'Location', value: trimmed },
            ]
          : withoutLoc,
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

    case 'APPLY_CLARIFICATION': {
      if (action.option.field === 'location') {
        const isPin = /^\d{6}$/.test(action.option.value);
        return {
          ...state,
          nlQuery: undefined,
          tempPincode: isPin ? action.option.value : undefined,
          tempLocation: isPin ? undefined : action.option.value,
        };
      }
      if (action.option.field === 'priestLanguage') {
        return {
          ...state,
          nlQuery: undefined,
          language: action.option.value,
        };
      }
      return state;
    }

    case 'RESET_ALL':
      return {
        searchMode: state.searchMode,
        inputText: '',
        nlQuery: undefined,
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

export function useUnifiedPriestSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();

  const [state, dispatch] = useReducer(searchReducer, undefined, () => {
    const initialQ = searchParams.get('q');
    const initialSearch = searchParams.get('searchQuery') || '';
    return {
      searchMode: initialQ ? ('ai' as SearchMode) : ('simple' as SearchMode),
      inputText: initialQ || initialSearch,
      nlQuery: initialQ || undefined,
      catalogId: searchParams.get('catalogId') || '',
      serviceName: searchParams.get('service') || '',
      language: searchParams.get('language') || 'All',
      minExperience: Number(searchParams.get('minExperience') || 0),
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      date: searchParams.get('date') || undefined,
      tempPincode: searchParams.get('pincode') || undefined,
      tempLocation: searchParams.get('location') || undefined,
      understoodPreferences: [],
      hasSubmittedNL: Boolean(initialQ),
    };
  });

  const [priests, setPriests] = useState<Priest[]>([]);
  const [searchMeta, setSearchMeta] = useState<PriestSearchMeta | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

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
    (state.date ? 1 : 0) +
    (state.tempPincode || state.tempLocation ? 1 : 0);

  const hasActiveFilters = Boolean(state.inputText) || appliedFiltersCount > 0;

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
        const isAiMode = state.searchMode === 'ai';
        const useSavedFallback = !(isAiMode && state.nlQuery) && !state.tempPincode && !state.tempLocation;
        const result = await priestApi.searchPriests(
          {
            q: isAiMode && state.nlQuery ? state.nlQuery : undefined,
            searchQuery: !isAiMode && state.inputText ? state.inputText : undefined,
            pincode: state.tempPincode || (useSavedFallback ? effectiveSavedPin : undefined),
            locality: useSavedFallback ? effectiveSavedLocality : undefined,
            serviceArea: state.tempLocation || undefined,
            selectedAddressId:
              !state.tempPincode && !state.tempLocation ? selectedAddressId || undefined : undefined,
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
          setPriests(result.priests || []);
          setSearchMeta(result.meta);
          if (isAiMode && state.nlQuery) {
            dispatch({ type: 'SYNC_META', meta: result.meta });
          }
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
      if (state.searchMode === 'ai' && state.nlQuery) nextParams.q = state.nlQuery;
      else if (state.searchMode === 'simple' && state.inputText) nextParams.searchQuery = state.inputText;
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
    state.searchMode,
    state.inputText,
    state.nlQuery,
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

  return {
    state,
    dispatch,
    priests,
    searchMeta,
    isLoading,
    error,
    userAddresses,
    selectedAddressId,
    setSelectedAddressId,
    isLoadingAddresses,
    effectiveSavedPin,
    hasActiveFilters,
    submitSearch: (rawText: string) => dispatch({ type: 'SUBMIT_SEARCH', rawText }),
    retry: () => setRetryToken((t) => t + 1),
    isUserRole: user?.role === 'USER',
  };
}
