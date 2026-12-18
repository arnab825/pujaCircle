import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { Address } from '@/types/address.types';
import { SearchCopy } from '@/lib/searchCopy';

interface ActiveSearchLocationProps {
  copy: SearchCopy;
  isUserRole: boolean;
  isLoadingAddresses: boolean;
  userAddresses: Address[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  tempPincode?: string;
  tempLocation?: string;
  onSetTempLocation: (value: string) => void;
  onClearTempLocation: () => void;
}

export const ActiveSearchLocation: React.FC<ActiveSearchLocationProps> = ({
  copy,
  isUserRole,
  isLoadingAddresses,
  userAddresses,
  selectedAddressId,
  onSelectAddress,
  tempPincode,
  tempLocation,
  onSetTempLocation,
  onClearTempLocation,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const activeAddress = userAddresses.find((a) => a.id === selectedAddressId) || userAddresses[0] || null;
  const activePin = activeAddress
    ? (activeAddress.pincode || activeAddress.pinCode || '').trim().replace(/\D/g, '')
    : '';
  const hasTempOverride = Boolean(tempPincode || tempLocation);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSetTempLocation(trimmed);
    setIsEditing(false);
  };

  if (hasTempOverride) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-emerald-50/70 border border-emerald-300 rounded-lg text-xs">
        <div className="flex items-start gap-2 text-stone-800 min-w-0">
          <MapPin className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                {copy.activeLocationLabel}{' '}
                <strong className="text-stone-950 font-bold">{tempPincode || tempLocation}</strong>
              </span>
              <span className="px-1.5 py-0.5 bg-emerald-200 text-emerald-950 rounded-sm text-[10px] font-bold">
                {copy.tempOverrideBadge}
              </span>
            </div>
            {activePin && (
              <p className="text-[11px] text-stone-600">{copy.savedAddressNote(activePin)}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
          {isEditing ? (
            <form onSubmit={handleApply} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={copy.locationPlaceholder}
                className="w-36 rounded border border-emerald-400 bg-white px-2 py-1 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
              >
                {copy.apply}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-2 py-1 rounded border border-stone-300 bg-white text-stone-600 cursor-pointer"
              >
                {copy.cancel}
              </button>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraft(tempPincode || tempLocation || '');
                  setIsEditing(true);
                }}
                className="text-emerald-800 hover:underline font-semibold cursor-pointer"
              >
                {copy.changeLocation}
              </button>
              <button
                type="button"
                onClick={onClearTempLocation}
                className="text-red-800 hover:underline font-semibold cursor-pointer"
              >
                {activeAddress ? copy.useSavedAddress : copy.clearLocation}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (activeAddress) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-[#FFFDF9] border border-amber-300 rounded-lg text-xs">
        <div className="flex items-center gap-2 text-stone-800 min-w-0">
          <MapPin className="h-4 w-4 text-red-800 shrink-0" />
          <span className="truncate">
            {copy.savedLocationLabel}{' '}
            <strong className="text-stone-950 font-bold font-mono">{activePin}</strong>
            {activeAddress.city
              ? ` (${activeAddress.locality || activeAddress.city}, ${activeAddress.state})`
              : ''}
            {activeAddress.isDefault && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] bg-amber-200 text-stone-800 font-bold uppercase">
                {copy.defaultBadge}
              </span>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {userAddresses.length > 1 && (
            <select
              value={selectedAddressId}
              onChange={(e) => onSelectAddress(e.target.value)}
              className="text-xs h-7 px-2 py-0.5 rounded border border-amber-300 bg-white font-medium text-stone-800 cursor-pointer"
            >
              {userAddresses.map((addr) => (
                <option key={addr.id} value={addr.id}>
                  {addr.locality || addr.city} ({addr.pincode || addr.pinCode})
                  {addr.isDefault ? ` [${copy.defaultBadge}]` : ''}
                </option>
              ))}
            </select>
          )}
          {isEditing ? (
            <form onSubmit={handleApply} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={copy.locationPlaceholder}
                className="w-36 rounded border border-amber-400 bg-white px-2 py-1 text-xs text-stone-800 focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-red-800 hover:bg-red-900 text-white font-semibold cursor-pointer"
              >
                {copy.apply}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-2 py-1 rounded border border-stone-300 bg-white text-stone-600 cursor-pointer"
              >
                {copy.cancel}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                setIsEditing(true);
              }}
              className="text-xs font-semibold text-red-800 hover:underline cursor-pointer"
            >
              {copy.searchAnotherArea}
            </button>
          )}
          <Link
            to="/user/addresses"
            className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline underline-offset-2"
          >
            {copy.manageAddresses}
          </Link>
        </div>
      </div>
    );
  }

  if (isUserRole && !isLoadingAddresses) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-700">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-stone-500 shrink-0" />
          <span>{copy.addLocationPrompt}</span>
        </div>
        <Link to="/user/addresses" className="font-semibold text-red-800 hover:underline shrink-0">
          {copy.addPujaLocation}
        </Link>
      </div>
    );
  }

  return null;
};
